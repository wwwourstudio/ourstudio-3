import {localMotionSha,type LocalMotionRevision} from './localMotionReceipt'
export type LocalPairSession={ownerId:string;token:string;expiresAt:number;scope:{projectId:string;version:number;siteDigest:string}}
const KEY='ourstudio.owner-local.pair.v1'
const same=(a:LocalPairSession['scope'],b:LocalPairSession['scope'])=>a.projectId===b.projectId&&a.version===b.version&&a.siteDigest===b.siteDigest
export async function currentOwnerLocalSession(revision:LocalMotionRevision):Promise<LocalPairSession|null>{
 try{
  const scope={projectId:revision.projectId,version:revision.version,siteDigest:await localMotionSha(revision.serializedSite)}
  const v=JSON.parse(sessionStorage.getItem(KEY)??'null') as LocalPairSession|null
  if(!v||!same(v.scope,scope)||! /^[a-f0-9]{64}$/.test(v.token)||! /^local-[a-f0-9]{32}$/.test(v.ownerId)||!Number.isSafeInteger(v.expiresAt)||v.expiresAt<=Date.now()){sessionStorage.removeItem(KEY);return null}
  return v
 }catch{return null}
}
export async function pairOwnerLocalRevision(revision:LocalMotionRevision,code?:string):Promise<LocalPairSession>{
 const cached=await currentOwnerLocalSession(revision);if(cached)return cached
 if(!code||! /^[a-f0-9]{64}$/.test(code))throw Error('Enter the fresh local pairing code.')
 const scope={projectId:revision.projectId,version:revision.version,siteDigest:await localMotionSha(revision.serializedSite)}
 const r=await fetch('/api/owner-local-dojo/pair',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','Authorization':'Bearer '+code},body:JSON.stringify(scope)})
 if(!r.ok)throw Error('Local pairing or current revision could not be verified.')
 const x=await r.json()
 if(x.productionAuthorized!==false||x.ownerId!=='local-'+(await localMotionSha(code)).slice(0,32)||! /^[a-f0-9]{64}$/.test(x.token)||!Number.isSafeInteger(x.expiresAt)||x.expiresAt<=Date.now()||x.expiresAt>Date.now()+15*60_000+5000||!same(x.scope,scope))throw Error('Unexpected local pairing scope.')
 const session={ownerId:x.ownerId,token:x.token,expiresAt:x.expiresAt,scope}
 sessionStorage.setItem(KEY,JSON.stringify(session));return session
}
export async function ownerLocalSessionToken(revision:LocalMotionRevision,code?:string){return (await pairOwnerLocalRevision(revision,code)).token}
export function clearOwnerLocalSession(){try{sessionStorage.removeItem(KEY)}catch{}}
