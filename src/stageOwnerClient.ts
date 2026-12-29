// Standalone staging client uses only same-origin authenticated owner API.
// No direct browser Firestore write or legacy fallback.
import type {User} from 'firebase/auth'
import type {ProjectRecord} from './projectStorage'
import {preparePrivateProject,restorePrivateProject} from './privateProjectManifest'
import {checkedStageBundle,STAGE_PROJECT} from './stageOwnerProtocol'
type Auth=()=>User|null
export function createStageOwnerClient(current:Auth,request:typeof fetch=fetch){
 const still=(user:User)=>{if(current()?.uid!==user.uid||!user.emailVerified)throw Error('Verified private account changed. Reopen the workspace.')}
 async function call(user:User,path:string,body?:unknown){
  still(user);const token=await user.getIdToken();still(user)
  const response=await request('/api/stage-owner/'+path,{method:body===undefined?'GET':'POST',cache:'no-store',credentials:'same-origin',redirect:'error',headers:{Authorization:'Bearer '+token,...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})})
  still(user)
  if(!response.ok){if(response.status===409)throw Error('Private project changed on another session or readback was not confirmed. Reload and review; your local edited draft is preserved.');throw Error('Private stage storage unavailable or account not authorized. No save confirmation.')}
  const result=await response.json();still(user)
  if(!result||result.state!=='readback-verified'||result.productionAuthorized!==false)throw Error('Exact private storage readback unavailable.')
  return result
 }
 return {
  async list(user:User):Promise<ProjectRecord[]>{
   const result=await call(user,'projects');if(!Array.isArray(result.projects)||result.projects.length>20)throw Error('Invalid private stage project list.')
   const records:ProjectRecord[]=[];const ids=new Set<string>()
   for(const entry of result.projects){if(!entry||typeof entry.id!=='string'||!STAGE_PROJECT.test(entry.id)||ids.has(entry.id))throw Error('Invalid private stage project ID.');ids.add(entry.id);const bundle=await checkedStageBundle(entry.bundle),snaps=new Map(bundle.snapshots.map(s=>[s.digest,s]));records.push(await restorePrivateProject(entry.id,bundle.manifest,bundle.revision,async digest=>{const s=snaps.get(digest);if(!s)throw Error('Private stage snapshot missing.');return s},new Date().toISOString()));still(user)}
   return records
  },
  async save(user:User,project:ProjectRecord){
   if(!STAGE_PROJECT.test(project.id))throw Error('Invalid private stage project ID.')
   still(user);const bundle=await preparePrivateProject(project);still(user)
   const result=await call(user,'projects/'+project.id,{expectedRevision:project.cloudRevision??null,bundle})
   if(result.projectId!==project.id||result.revision!==bundle.revision)throw Error('Exact private revision readback did not match this save.')
   return {revision:bundle.revision,compressedCount:0,savedBytes:0}
  },
  async profile(user:User,activeProjectId?:string){
   await call(user,'profile',{displayName:(user.displayName||'Builder User').slice(0,100),photoURL:(user.photoURL||'').slice(0,500),activeProjectId:activeProjectId??''})
  }
 }
}
