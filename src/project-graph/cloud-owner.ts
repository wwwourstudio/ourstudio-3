import {doc,getDocFromServer} from 'firebase/firestore'
import type {User} from 'firebase/auth'
import {auth,db,firebaseTarget} from '../firebase'
import {sha256} from '../releaseProtocol'
import {checkedStageManifest,STAGE_PROJECT,STAGE_HASH} from '../stageOwnerProtocol'
import {validProjectGraphId,admitProjectGraphAccess,type ProjectGraphProof} from './identity'
import {openProjectGraphStore} from './store'

/** Read-only admission for a verified existing cloud project. No Firebase write,
 * token export or system/legacy Matrix migration. Unsynced local projects and
 * review-server projects require a separately qualified owner-vault adapter. */
export async function openVerifiedCloudProjectGraph(user:User,projectId:string,currentProjectId:()=>string|null){
 const target=firebaseTarget
 if(!validProjectGraphId(projectId)||!db||target.mode==='staging'&&target.draftStorage!=='firebase-owner-direct')throw Error('Exact owner project authority is unavailable in this storage mode.')
 const namespace=target.mode==='staging'?'stageDrafts':'projects',schema=target.mode==='staging'?'stage-owner-draft-v1':'private-project-v2'
 if(target.mode==='staging'&&!STAGE_PROJECT.test(projectId))throw Error('Invalid owner draft project ID.')
 const providerNamespace=JSON.stringify([target.config.projectId,target.config.firestoreDatabaseId,target.mode,target.mode==='staging'?target.draftStorage:'legacy'])
 const current=()=>auth.currentUser===user&&user.emailVerified&&!user.isAnonymous&&currentProjectId()===projectId&&(target.mode!=='staging'||user.providerData.some(p=>p.providerId==='google.com'))
 async function readProof():Promise<ProjectGraphProof|null>{
  if(!current())return null
  const snapshot=await getDocFromServer(doc(db,namespace,projectId))
  if(!current()||!snapshot.exists()||snapshot.id!==projectId)return null
  const value=snapshot.data()
  if(value.ownerId!==user.uid||value.schema!==schema||typeof value.revision!=='string'||!STAGE_HASH.test(value.revision))return null
  // A verified manifest defines the exact current saved version, without reading its content or performing a provider write.
  let siteVersion:ProjectGraphProof['siteVersion']
  try{const manifest=checkedStageManifest(value.manifest);if(await sha256(value.manifest)===value.revision)siteVersion={index:manifest.current,digest:manifest.versionRefs[manifest.current]}}catch{/* preserve graph-only access; executable site candidate remains unavailable */}
  if(!current())return null
  return {ownerUid:user.uid,providerNamespace,projectId,revision:value.revision,...(siteVersion?{siteVersion}:{})}
 }
 const access=await admitProjectGraphAccess({current,readProof},projectId)
 return openProjectGraphStore(access)
}
