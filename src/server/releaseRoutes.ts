import express from 'express'
import {createHostedReleaseController,type HostedReleaseAuthority,type HostedReadback} from './hostedRelease.ts'
import { RELEASE_UNAVAILABLE } from '../releaseProtocol.ts'
import { ReleaseError, readReleaseRequest, releaseExactRevision, validReleaseSlug, type ReleaseAuthority } from './releaseGate.ts'

/** Default runtime intentionally has no deployment/identity/hosting adapter. */
export function createReleaseRouter(authority?: ReleaseAuthority,hosted?:HostedReleaseAuthority,readback?:HostedReadback) {
  const releaseAuthority=hosted??authority
  const live=hosted?createHostedReleaseController(hosted,readback):null
  const router=express.Router()
  router.use((_req,res,next)=>{res.set('Cache-Control','no-store');next()})
  router.get('/status',(_req,res)=>res.status(live?200:503).json(live?{status:'available',mode:'hosted'}:authority?{status:'staging-only',error:'Only staging preview is connected; real Hosting is unavailable.'}:{status:'unavailable',error:RELEASE_UNAVAILABLE}))
  if (!releaseAuthority) {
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
    const verified=await releaseAuthority!.authenticate(auth.slice(7))
    if(!verified?.verified) throw new ReleaseError(401,'Verified owner sign-in required.')
    return verified.uid
  }
  router.get('/public/:slug',async(req,res)=>{
    try {
      if(!validReleaseSlug(req.params.slug)) throw new ReleaseError(404,'Public release not found.')
      const found=await releaseAuthority.readPublic(req.params.slug)
      if(!found) throw new ReleaseError(404,'Public release not found.')
      // Project, owner, receipts and private author state stay off this public surface.
      res.json({slug:found.slug,title:found.title,versionLabel:found.versionLabel,html:found.html,artifactDigest:found.artifactDigest})
    }catch(error){fail(res,error)}
  })
  router.get('/owned',async(req,res)=>{
    try {
      await uid(req)
      res.json(live?await live.list((req.get('authorization')??'').slice(7)):[])
    }catch(error){fail(res,error)}
  })
  const token=(req:express.Request)=>(req.get('authorization')??'').slice(7)
  const requireOwner=async(req:express.Request,res:express.Response,next:express.NextFunction)=>{
    try{res.locals.owner=await uid(req);next()}catch(error){fail(res,error)}
  }
  router.post('/stage',requireOwner,express.json({limit:'4kb'}),async(req,res)=>{
    try{if(!live)throw new ReleaseError(503,RELEASE_UNAVAILABLE);res.json(await live.review(token(req),req.body))}catch(error){fail(res,error)}
  })
  router.post('/publish',requireOwner,express.json({limit:'4kb'}),async(req,res)=>{
    try{
      if(!live)throw new ReleaseError(503,RELEASE_UNAVAILABLE)
      const x=req.body
      if(!x||typeof x!=='object'||Object.keys(x).length!==1||typeof x.runId!=='string')throw new ReleaseError(400,'Confirm an exact staged release run.')
      const outcome=await live.activate(token(req),x.runId)
      res.status(outcome.status==='confirmed'?200:409).json(outcome)
    }catch(error){fail(res,error)}
  })
  router.get('/hosted/:runId',requireOwner,async(req,res)=>{
    try{if(!live)throw new ReleaseError(503,RELEASE_UNAVAILABLE);res.json(await live.readback(token(req),req.params.runId))}catch(error){fail(res,error)}
  })
  // Explicit staging preview only. Existing Firestore projection does not
  // create Hosting releases, provider domains or independently verified HTTPS.
  router.post('/stage-preview',requireOwner,express.json({limit:'4kb'}),async(req,res)=>{
    try{
      if(!authority||live)throw new ReleaseError(503,'Staging preview authority unavailable.')
      const request=readReleaseRequest(req.body)
      const result=await releaseExactRevision(authority,res.locals.owner,request)
      res.json({status:'staged-preview',releaseId:result.releaseId,slug:result.public.slug,revisionDigest:result.revisionDigest,artifactDigest:result.public.artifactDigest,provenanceDigest:result.provenanceDigest})
    }catch(error){fail(res,error)}
  })
  router.delete('/owned/:slug',requireOwner,(_req,res)=>{
    // Do not delete a local pointer and pretend provider Hosting stopped.
    fail(res,new ReleaseError(503,'Hosted removal requires an independently qualified provider operation.'))
  })
  router.delete('/staged/owned/:slug',requireOwner,async(req,res)=>{
    try{
      if(!authority||live||!validReleaseSlug(req.params.slug)||!await authority.remove(res.locals.owner,req.params.slug))throw new ReleaseError(404,'Owned staged preview not found.')
      res.json({status:'removed-preview'})
    }catch(error){fail(res,error)}
  })
  return router
}
