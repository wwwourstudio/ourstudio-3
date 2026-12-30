import type {ProjectRecord} from './projectStorage'
import {draftContent,type DraftSavePointer,type OutboxEntry,type openOwnerDrafts} from './ownerDrafts'
import {preparePrivateProject} from './privateProjectManifest'
type Store=Awaited<ReturnType<typeof openOwnerDrafts>>
export type DraftReplayOutcome={projectId:string;state:'confirmed'|'conflict'|'deferred'|'overflow'|'superseded';revision?:string;content?:string}
const hash=/^[a-f0-9]{64}$/
function pointer(entry:OutboxEntry):DraftSavePointer|null{
 const p=entry.payload as DraftSavePointer
 return entry.kind==='save'&&entry.id==='save:'+entry.projectId&&p?.schema==='ourstudio.pending-draft.v1'&&hash.test(p.contentDigest)&&(p.baseRevision===null||typeof p.baseRevision==='string'&&hash.test(p.baseRevision))?p:null
}
/** Automatic retry is limited to an exact owner-local queued draft. Fetch a
 * fresh owner list before admission; CAS is still required at the remote writer.
 * Never rebase a stale local revision, resurrect a removed remote draft, or send
 * a cloud-oversized payload. */
export async function replayOwnerDraftOutbox(store:Store,loadRemote:()=>Promise<ProjectRecord[]>,save:(project:ProjectRecord)=>Promise<{revision:string}>,current:()=>boolean):Promise<DraftReplayOutcome[]>{
 if(!current())return []
 const drafts=await store.load(true),entries=await store.readOutbox(),pending=entries.filter(e=>pointer(e))
 if(!pending.length||!current())return []
 let remote:ProjectRecord[]
 try{remote=await loadRemote()}catch{return pending.map(e=>({projectId:e.projectId,state:'deferred'}))}
 if(!current())return []
 const remotes=new Map(remote.map(p=>[p.id,p])),outcomes:DraftReplayOutcome[]=[]
 for(const e of pending){
  if(!current())break
  const p=pointer(e)!,draft=drafts.find(d=>d.project.id===e.projectId),other=remotes.get(e.projectId)
  if(!draft||!draft.pending||draft.recoveredFromPrior||draft.contentDigest!==p.contentDigest||(draft.project.cloudRevision??null)!==p.baseRevision){outcomes.push({projectId:e.projectId,state:'conflict'});continue}
  const project=draft.project,content=draftContent(project)
  if(other&&hash.test(other.cloudRevision??'')&&draftContent(other)===content){
   try{const ack=await store.acknowledge(project.id,p.contentDigest,other.cloudRevision!);if(current())outcomes.push({projectId:project.id,state:ack?'confirmed':'superseded',revision:other.cloudRevision,content})}catch{if(current())outcomes.push({projectId:project.id,state:'conflict'})}
   continue
  }
  if((other?.cloudRevision??null)!==p.baseRevision||(!other&&p.baseRevision!==null)||(other&&!other.cloudRevision)){outcomes.push({projectId:project.id,state:'conflict'});continue}
  let expected:string
  try{expected=(await preparePrivateProject(project)).revision}catch{outcomes.push({projectId:project.id,state:'overflow'});continue}
  if(!current())break
  try{
   const result=await save(project)
   if(!current())break
   if(result.revision!==expected){outcomes.push({projectId:project.id,state:'conflict'});continue}
   const ack=await store.acknowledge(project.id,p.contentDigest,result.revision)
   if(current())outcomes.push({projectId:project.id,state:ack?'confirmed':'superseded',revision:result.revision,content})
  }catch{if(current())outcomes.push({projectId:project.id,state:'deferred'})}
 }
 return outcomes
}
