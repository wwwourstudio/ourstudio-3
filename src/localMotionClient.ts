import {pairOwnerLocalRevision,currentOwnerLocalSession,clearOwnerLocalSession} from './localMotionSession'
export {ownerLocalSessionToken,currentOwnerLocalSession} from './localMotionSession'
import {CAPABILITIES,MOTION} from '../kits/axiom-site-dojo-scoped-companion-v1/capability-catalog.mjs'
import {localMotionSha,verifyLocalMotionReceipt,type LocalMotionRevision} from './localMotionReceipt'
export const isOwnerLocalMotionOrigin=()=>window.location.hostname==='127.0.0.1'&&window.location.protocol==='http:'
export async function discoverOwnerLocalMotion():Promise<string[]>{
 if(!isOwnerLocalMotionOrigin())return []
 try{
  const r=await fetch('/api/owner-local-dojo/status',{cache:'no-store'})
  const x=r.ok?await r.json():null
  return x?.available===true&&x?.scope==='owner-local-operator-only'&&x?.productionAuthorized===false&&Array.isArray(x.capabilities)?CAPABILITIES.filter(c=>x.capabilities.some((a:any)=>a.id===c.id)).map(c=>c.id):[]
 }catch{return []}
}
export async function executeOwnerLocalMotion(revision:LocalMotionRevision,code:string){
 if(!isOwnerLocalMotionOrigin())throw Error('Explicit local pairing required.')
 const session=await pairOwnerLocalRevision(revision,code)
 const siteDigest=await localMotionSha(revision.serializedSite)
 const r=await fetch('/api/owner-local-dojo/motion',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.token},body:JSON.stringify({projectId:revision.projectId,version:revision.version,siteDigest,capability:revision.capability??MOTION})})
 if(!r.ok){if(r.status===403)clearOwnerLocalSession();throw Error('Local pairing or current revision could not be verified.')}
 return verifyLocalMotionReceipt(await r.json(),revision,session.ownerId)
}

import type {LocalCapabilityBrief} from './localCapabilityPlan'
export async function executeOwnerLocalPlan(revision:LocalMotionRevision,constraints:LocalCapabilityBrief,code:string){
 if(!isOwnerLocalMotionOrigin())throw Error('Explicit local pairing required.')
 const session=await pairOwnerLocalRevision(revision,code)
 const siteDigest=await localMotionSha(revision.serializedSite)
 const r=await fetch('/api/owner-local-dojo/plan',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.token},body:JSON.stringify({projectId:revision.projectId,version:revision.version,siteDigest,constraints})})
 if(!r.ok)throw Error('The local graph has unresolved constraints or pairing could not be verified.')
 const x=await r.json()
 const selected=CAPABILITIES.filter(c=>constraints.requested.includes(c.id))
 if(x.scope!=='owner-local-operator-only'||x.productionAuthorized!==false||x.plan?.status!=='ready'||!Array.isArray(x.results)||x.results.length!==selected.length||!Array.isArray(x.plan.nodes)||x.plan.nodes.length!==selected.length)throw Error('The local plan did not match the requested graph.')
 for(let i=0;i<selected.length;i++){
  const c=selected[i],node=x.plan.nodes[i]
  if(node?.id!==c.node||node.capability!==c.id||JSON.stringify(node.deps)!==JSON.stringify(['project:revision']))throw Error('Unexpected local graph node.')
  await verifyLocalMotionReceipt(x.results[i],{...revision,capability:c.id},session.ownerId)
 }
 return selected.map(c=>c.id)
}

export async function verifyOwnerLocalSession(revision:LocalMotionRevision){
 const session=await currentOwnerLocalSession(revision);if(!session)return false
 try{const r=await fetch('/api/owner-local-dojo/session',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.token},body:JSON.stringify(session.scope)});const x=r.ok?await r.json():null;if(x?.ready===true&&x.ownerId===session.ownerId&&x.productionAuthorized===false)return true}catch{}
 clearOwnerLocalSession();return false
}
