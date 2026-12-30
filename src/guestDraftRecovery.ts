import { GUEST_ACTIVE_KEY, GUEST_STORAGE_KEY, exportProjectBackup, importProjectBackup, isEmptyPlanningProject, type ProjectRecord } from './projectStorage'
import { canonicalJson, sha256 } from './releaseProtocol'
import { preparePrivateProject } from './privateProjectManifest'

/** Read only the current device draft, never mixed legacy account caches. No writes. */
export function currentDeviceDraft(storage:Pick<Storage,'getItem'>, preferredId?:string|null):ProjectRecord|null {
 try{
  const raw=storage.getItem(GUEST_STORAGE_KEY),id=preferredId??storage.getItem(GUEST_ACTIVE_KEY)
  if(!raw||!id)return null
  const list=JSON.parse(raw) as unknown
  if(!Array.isArray(list))return null
  const exact=list.filter(p=>p&&typeof p==='object'&&p.id===id)
  if(exact.length!==1)return null
  const p=exact[0] as ProjectRecord
  if(!Array.isArray(p.versions)||!p.versions.length||!Array.isArray(p.messages)||!Number.isSafeInteger(p.current)||p.current<0||p.current>=p.versions.length||isEmptyPlanningProject(p))return null
  return p
 }catch{return null}
}
export async function prepareGuestRecovery(source:ProjectRecord,ownerScope:string):Promise<{project:ProjectRecord;revision:string}> {
 if(!ownerScope||!source.id||source.cloudRevision||isEmptyPlanningProject(source))throw Error('This device draft cannot be transferred.')
 // Reuse the existing explicit private-import validator. A fresh ID binds the
 // exact guest content and destination owner; retries converge (never overwrite).
 const {updatedAt,cloudRevision,...content}=source
 const id='proj-recovered-'+await sha256(canonicalJson({ownerScope,content}))
 const imported=importProjectBackup(exportProjectBackup(source),ownerScope)
 const project:ProjectRecord={...imported,id,homePlanning:source.homePlanning,
  versions:imported.versions.map(v=>({...v,...(v.capabilityBindings?{capabilityBindings:{...v.capabilityBindings,projectId:id}}:{})}))}
 const {revision}=await preparePrivateProject(project)
 return {project,revision}
}
/** Never replace an existing owner record. A completed exact import may be reopened. */
export function recoveryDisposition(existing:ProjectRecord|undefined,revision:string):'create'|'open'|'conflict' {
 if(!existing)return 'create'
 return existing.cloudRevision===revision?'open':'conflict'
}

/** A copy must not push the direct staging list past its existing reload bounds. */
export async function assertGuestRecoveryCapacity(remote:ProjectRecord[],candidate:ProjectRecord) {
 if(remote.length>=20)throw Error('The staging site limit is reached. Your original device draft remains intact.')
 let bytes=0
 for(const project of [...remote,candidate]){
  const bundle=await preparePrivateProject(project)
  bytes+=new TextEncoder().encode(JSON.stringify(bundle)).length
  if(bytes>16_000_000)throw Error('The staging workspace limit is reached. Your original device draft remains intact.')
 }
}

// Only the explicit guest sign-in action may issue this owner-bound handoff.
// Keep source bytes untouched and bind the exact content, not just the site ID.
export type GuestHandoff = {owner:string;sourceId:string;digest:string}
const PENDING='ourstudio.guest.handoff.v1'
const claimKey=(id:string)=>'ourstudio.guest.claim.v1:'+id
const sourceDigest=({updatedAt,cloudRevision,...content}:ProjectRecord)=>sha256(canonicalJson(content))
function readClaim(local:Storage,id:string):{owner:string;digest:string}|null {
 const raw=local.getItem(claimKey(id));if(!raw)return null
 try{const data=JSON.parse(raw);if(typeof data.owner==='string'&&/^[a-f0-9]{64}$/.test(data.digest))return data}catch{}
 throw Error('The prior guest draft assignment could not be verified.')
}
export async function bindGuestHandoff(source:ProjectRecord,owner:string,local:Storage,session:Storage):Promise<GuestHandoff>{
 if(!owner||source.cloudRevision||isEmptyPlanningProject(source))throw Error('No transferable guest draft.')
 const digest=await sourceDigest(source)
 const bind=async()=>{
  const latest=currentDeviceDraft(local,source.id)
  if(!latest||await sourceDigest(latest)!==digest)throw Error('Device draft changed during sign-in.')
  const claim=readClaim(local,source.id)
  if(claim&&claim.owner!==owner)throw Error('This device draft was previously assigned to another account.')
  if(claim&&claim.digest!==digest)throw Error('An earlier account copy exists. Review your changed guest draft separately.')
  local.setItem(claimKey(source.id),JSON.stringify({owner,digest}))
  const handoff={owner,sourceId:source.id,digest}
  session.setItem(PENDING,JSON.stringify(handoff))
  return handoff
 }
 // All same-origin browser tabs must serialize the original device assignment.
 // On older browsers without the required primitive do not guess ownership.
 if(typeof window!=='undefined'){
  if(!navigator.locks)throw Error('Exclusive device draft assignment is not available.')
  return navigator.locks.request(claimKey(source.id),{mode:'exclusive'},bind)
 }
 return bind() // deterministic non-browser unit fixture
}
export function readGuestHandoff(session:Storage,owner:string):GuestHandoff|null{
 try{const h=JSON.parse(session.getItem(PENDING)||'null')
 return h&&h.owner===owner&&typeof h.sourceId==='string'&&/^[a-f0-9]{64}$/.test(h.digest)?h:null}catch{return null}
}
export async function handoffSource(h:GuestHandoff,local:Storage):Promise<ProjectRecord|null>{
 const claim=readClaim(local,h.sourceId)
 if(claim?.owner!==h.owner||claim.digest!==h.digest)return null
 const source=currentDeviceDraft(local,h.sourceId)
 return source&&await sourceDigest(source)===h.digest?source:null
}
export function finishGuestHandoff(h:GuestHandoff,session:Storage){
 const pending=readGuestHandoff(session,h.owner)
 if(pending?.sourceId===h.sourceId&&pending.digest===h.digest)session.removeItem(PENDING)
}
