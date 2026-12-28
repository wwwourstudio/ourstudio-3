import express from 'express'
import { canonicalJson, sha256 } from '../releaseProtocol.ts'

/** Only server-side configuration may contain credential references. The injected
 * implementation must verify the owner token and use a user-scoped GitHub App
 * token, not a broad installation token or an OAuth sign-in credential. */
export type GithubMetadataGrant = {
  ownerId:string; projectId:string; installationId:number; githubUserId:number;
  credentialRef:string; allowedRepositoryIds:number[]; grantVersion:string; expiresAt:number;
  permissions:{metadata:'read'}; revoked:boolean
}
export type GithubRepoMetadata = {
  id:number; installationId:number; fullName:string; defaultBranch:string; private:boolean;
}
export type GithubRepoSelection = { ownerId:string; projectId:string; installationId:number; repositoryId:number; grantVersion:string; attestation:string; selectedAt:number }
export interface GithubMetadataAuthority {
  authenticate(ownerToken:string):Promise<{uid:string;verified:boolean}|null>
  /** Only return active grants associated with this owner and private project. */
  grants(ownerId:string,projectId:string):Promise<GithubMetadataGrant[]>
  /** Query current repositories visible to BOTH authorized GitHub user and app installation.
   * Complete pagination; provider revocation/access errors are never success. No source reads. */
  listRepositories(grant:GithubMetadataGrant):Promise<GithubRepoMetadata[]>
  /** CAS checks same active grant, owner and project. Credentials stay server-only. */
  selectAtomically(grant:GithubMetadataGrant,selection:GithubRepoSelection):Promise<boolean>
}
const id=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x)
const numeric=(x:unknown):x is number=>Number.isSafeInteger(x)&&Number(x)>0
const repoName=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/.test(x)
function permitted(grant:GithubMetadataGrant,uid:string,projectId:string) {
  return grant.ownerId===uid&&grant.projectId===projectId&&numeric(grant.installationId)&&numeric(grant.githubUserId)&&
    !grant.revoked&&Number.isSafeInteger(grant.expiresAt)&&grant.expiresAt>Date.now()&&id(grant.grantVersion)&&id(grant.credentialRef)&&
    grant.permissions?.metadata==='read'&&Object.keys(grant.permissions).length===1&&Array.isArray(grant.allowedRepositoryIds)&&grant.allowedRepositoryIds.every(numeric)
}
function sameGrant(a:GithubMetadataGrant,b:GithubMetadataGrant){return canonicalJson(a)===canonicalJson(b)}
function publicRow(r:GithubRepoMetadata):GithubRepoMetadata{return {id:r.id,installationId:r.installationId,fullName:r.fullName,defaultBranch:r.defaultBranch,private:r.private}}
export function createGithubRepositoryRouter(authority?:GithubMetadataAuthority) {
  const router=express.Router()
  router.use((_req,res,next)=>{res.set('Cache-Control','no-store');next()})
  router.get('/status',(_req,res)=>res.status(authority?200:503).json({status:authority?'available':'unavailable',scope:'metadata:read'}))
  if(!authority){router.use((_req,res)=>res.status(503).json({error:'GitHub repository authorization is not configured.',status:'unavailable'}));return router}
  class Denied extends Error {readonly status:number;constructor(status:number,message:string){super(message);this.status=status}}
  const fail=(res:express.Response,error:unknown)=>res.status(error instanceof Denied?error.status:503).json({error:error instanceof Denied?error.message:'GitHub repository metadata could not be verified.'})
  async function owner(req:express.Request){
    const token=req.get('authorization')??''
    if(!token.startsWith('Bearer '))throw new Denied(401,'Verified sign-in required.')
    const identity=await authority!.authenticate(token.slice(7))
    if(!identity?.verified||!identity.uid)throw new Denied(401,'Verified sign-in required.')
    return identity.uid
  }
  async function grants(uid:string,projectId:string){return (await authority!.grants(uid,projectId)).filter(g=>permitted(g,uid,projectId))}
  async function rows(grant:GithubMetadataGrant){
    const items=await authority!.listRepositories(grant)
    const current=await grants(grant.ownerId,grant.projectId)
    if(!current.some(g=>sameGrant(grant,g)))throw new Denied(409,'Repository authorization changed. Reconnect before proceeding.')
    return items.filter(r=>numeric(r.id)&&r.installationId===grant.installationId&&grant.allowedRepositoryIds.includes(r.id)&&
      repoName(r.fullName)&&typeof r.defaultBranch==='string'&&r.defaultBranch.length>0&&r.defaultBranch.length<=256&&typeof r.private==='boolean').map(publicRow)
  }
  router.get('/repos/:projectId',async(req,res)=>{
    try{
      const uid=await owner(req),projectId=req.params.projectId
      if(!id(projectId))throw new Denied(400,'Invalid project identity.')
      const scoped=await grants(uid,projectId)
      if(!scoped.length)throw new Denied(403,'No active repository authorization for this project.')
      if(new Set(scoped.map(g=>g.installationId)).size!==scoped.length)throw new Denied(409,'Repository authorization is ambiguous.')
      const items=(await Promise.all(scoped.map(rows))).flat()
      const unique=[...new Map(items.map(r=>[r.installationId+':'+r.id,r])).values()]
      res.json({scope:'metadata:read',repositories:unique})
    }catch(err){fail(res,err)}
  })
  router.post('/select',async(req,res,next)=>{try{res.locals.uid=await owner(req);next()}catch(err){fail(res,err)}},express.json({limit:'2kb'}),async(req,res)=>{
    try {
      const x=req.body
      if(!x||typeof x!=='object'||Object.keys(x).sort().join(',')!=='installationId,projectId,repositoryId'||
        !id(x.projectId)||!numeric(x.installationId)||!numeric(x.repositoryId))throw new Denied(400,'Select a repository by its installation and repository IDs.')
      const scoped=(await grants(res.locals.uid,x.projectId)).filter(g=>g.installationId===x.installationId&&g.allowedRepositoryIds.includes(x.repositoryId))
      if(scoped.length!==1)throw new Denied(403,'Repository authorization is not active.')
      const grant=scoped[0], matches=(await rows(grant)).filter(r=>r.id===x.repositoryId)
      if(matches.length!==1)throw new Denied(403,'Repository access could not be verified.')
      const identity={ownerId:grant.ownerId,projectId:grant.projectId,installationId:grant.installationId,repositoryId:x.repositoryId,grantVersion:grant.grantVersion}
      const selectedAt=Date.now()
      const selection={...identity,selectedAt,attestation:await sha256(canonicalJson({...identity,selectedAt,scope:'metadata:read'}))}
      if(!await authority.selectAtomically(grant,selection))throw new Denied(409,'Repository authorization changed. Reconnect before proceeding.')
      res.json({status:'selected',scope:'metadata:read',repository:matches[0],attestation:selection.attestation})
    }catch(err){fail(res,err)}
  })
  return router
}
