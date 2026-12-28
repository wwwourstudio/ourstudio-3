import express from 'express'
import { RELEASE_UNAVAILABLE } from '../releaseProtocol.ts'
import { ReleaseError, readReleaseRequest, releaseExactRevision, validReleaseSlug, type ReleaseAuthority } from './releaseGate.ts'

/** Default runtime intentionally has no deployment/identity/hosting adapter. */
export function createReleaseRouter(authority?: ReleaseAuthority) {
  const router=express.Router()
  router.use((_req,res,next)=>{res.set('Cache-Control','no-store');next()})
  router.get('/status',(_req,res)=>res.status(authority?200:503).json(authority?{status:'available'}:{status:'unavailable',error:RELEASE_UNAVAILABLE}))
  if (!authority) {
    router.use((_req,res)=>{res.status(503).json({error:RELEASE_UNAVAILABLE,status:'unavailable'})})
    return router
  }
  function fail(res: express.Response, error: unknown) {
    const status=error instanceof ReleaseError ? error.status : 503
    res.status(status).json({error:error instanceof ReleaseError ? error.message : 'Release authority could not complete the operation.'})
  }
  async function uid(req: express.Request) {
    const auth=req.get('authorization') ?? ''
    if(!auth.startsWith('Bearer ')) throw new ReleaseError(401,'Sign in to release a site.')
    const verified=await authority!.authenticate(auth.slice(7))
    if(!verified?.verified) throw new ReleaseError(401,'Verified owner sign-in required.')
    return verified.uid
  }
  router.get('/public/:slug',async(req,res)=>{
    try {
      if(!validReleaseSlug(req.params.slug)) throw new ReleaseError(404,'Public release not found.')
      const found=await authority.readPublic(req.params.slug)
      if(!found) throw new ReleaseError(404,'Public release not found.')
      // Project, owner, receipts and private author state stay off this public surface.
      res.json({slug:found.slug,title:found.title,versionLabel:found.versionLabel,html:found.html,artifactDigest:found.artifactDigest})
    }catch(error){fail(res,error)}
  })
  router.get('/owned',async(req,res)=>{
    try {
      const list=await authority.list(await uid(req))
      res.json(list.map(row=>({slug:row.slug,title:row.title,versionLabel:row.versionLabel,updatedAtLabel:row.updatedAtLabel})))
    }catch(error){fail(res,error)}
  })
  router.post('/publish',async(req,res,next)=>{
    // Authenticate before parsing author-provided request bodies.
    try {res.locals.owner=await uid(req); next()}catch(error){fail(res,error)}
  },express.json({limit:'4kb'}),async(req,res)=>{
    try {
      const request=readReleaseRequest(req.body)
      const result=await releaseExactRevision(authority,res.locals.owner,request)
      res.json({status:'confirmed',releaseId:result.releaseId,slug:result.public.slug,revisionDigest:result.revisionDigest,artifactDigest:result.public.artifactDigest,provenanceDigest:result.provenanceDigest})
    }catch(error){fail(res,error)}
  })
  router.delete('/owned/:slug',async(req,res)=>{
    try {
      const owner=await uid(req)
      if(!validReleaseSlug(req.params.slug)||!await authority.remove(owner,req.params.slug)) throw new ReleaseError(404,'Owned release not found.')
      res.json({status:'removed'})
    }catch(error){fail(res,error)}
  })
  return router
}
