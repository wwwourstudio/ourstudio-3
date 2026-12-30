import {localMotionSha,verifyLocalMotionReceipt,type LocalMotionRevision} from './localMotionReceipt'
export const isOwnerLocalMotionOrigin=()=>window.location.hostname==='127.0.0.1'&&window.location.protocol==='http:'
export async function discoverOwnerLocalMotion():Promise<boolean>{
 if(!isOwnerLocalMotionOrigin())return false
 try{
  const r=await fetch('/api/owner-local-dojo/status',{cache:'no-store'})
  const x=r.ok?await r.json():null
  return x?.available===true&&x?.scope==='owner-local-operator-only'&&x?.productionAuthorized===false
 }catch{return false}
}
export async function executeOwnerLocalMotion(revision:LocalMotionRevision,code:string){
 if(!isOwnerLocalMotionOrigin()||! /^[a-f0-9]{64}$/.test(code))throw Error('Explicit local pairing required.')
 const siteDigest=await localMotionSha(revision.serializedSite)
 const r=await fetch('/api/owner-local-dojo/motion',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','Authorization':'Bearer '+code},body:JSON.stringify({projectId:revision.projectId,version:revision.version,siteDigest})})
 if(!r.ok)throw Error('Local pairing or current revision could not be verified.')
 return verifyLocalMotionReceipt(await r.json(),revision)
}
