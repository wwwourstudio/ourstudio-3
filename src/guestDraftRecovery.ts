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
