import {verifyTutorialReference,type TutorialReferenceReceipt} from './neoTutorialReference'
/** A private site-scoped durable logical queue. Existing references are indexed,
 * not executed. A new reference gets its own stable job; no claim of a completed
 * reconstruction until such a separate gate is implemented and passed. */
import {skillCatalog,BROWSER_SKILL_IDS,SOURCE_PINS,retainSkillReceipt,type SkillReceipt,type BrowserSkillId} from './neoSkillRegistry'
import {verifySkillResult} from './neoSkillVerifier'
import {verifyDiscoveryNote,type SkillDiscoveryNote} from './neoSkillDiscovery'
import {sha256} from './releaseProtocol'
export type StudyState='reference-only'|'queued-numeric'|'running-numeric'|'numeric-verified'|'failed-numeric'
export type SkillStudyJob={id:string;logicalInstanceId:string;title:string;reference:string;primitiveId:BrowserSkillId|null;state:StudyState;attempt:number;receipt?:SkillReceipt;result?:unknown;note?:SkillDiscoveryNote;referenceReceipt?:TutorialReferenceReceipt}
export type SkillStudyQueue={schema:'ourstudio.neo.study-queue.v1';scopeDigest:string;jobs:SkillStudyJob[];fullTutorialsVerified:0}
type StorageSurface=Pick<Storage,'getItem'|'setItem'>
const hash=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const key=(scope:string)=>'ourstudio.neo.study-queue.v1:'+scope
export async function createSkillStudyQueue(scopeDigest:string):Promise<SkillStudyQueue>{
 if(!hash(scopeDigest))throw Error('Site scope required.')
 return {schema:'ourstudio.neo.study-queue.v1',scopeDigest,fullTutorialsVerified:0,jobs:await Promise.all(skillCatalog.map(async r=>({id:r.id,logicalInstanceId:await sha256(scopeDigest+':study:'+r.id),title:r.title,reference:r.reference,primitiveId:r.availability==='browser-numeric'?r.id as BrowserSkillId:null,state:r.availability==='browser-numeric'?'queued-numeric' as const:'reference-only' as const,attempt:0})))}
}
export async function addSkillReference(queue:SkillStudyQueue,note:SkillDiscoveryNote):Promise<SkillStudyQueue>{
 if(!verifyDiscoveryNote(note.repository,note))throw Error('Invalid reference discovery.')
 const id='repo:'+note.repository.toLowerCase()+'@'+note.commit
 if(queue.jobs.some(j=>j.id===id))return queue
 return {...queue,jobs:[...queue.jobs,{id,logicalInstanceId:await sha256(queue.scopeDigest+':study:'+id),title:note.repository,reference:note.commitUrl,primitiveId:null,state:'reference-only',attempt:0,note}]}
}
/** User-provided archived link identities, not article bodies/code. Preserve duplicate
 * tutorial links with distinct card IDs. Imports never become executable automatically. */
export type ReferenceCard={cardId:string;title:string;tutorialUrl:string}
function validReferenceCard(x:unknown):x is ReferenceCard{
 try{const c=x as ReferenceCard;const u=new URL(c.tutorialUrl);return !!c&&Object.keys(c).sort().join(',')==='cardId,title,tutorialUrl'&&/^[a-zA-Z0-9_.-]{1,128}$/.test(c.cardId)&&typeof c.title==='string'&&c.title.length>0&&c.title.length<=180&&!/[<>\x00-\x1f]/.test(c.title)&&c.tutorialUrl.length<=500&&u.protocol==='https:'&&u.hostname==='tympanus.net'&&!u.username&&!u.password&&!u.port&&u.pathname.startsWith('/codrops/')&&!u.search&&!u.hash}catch{return false}
}
export async function importSkillReferences(queue:SkillStudyQueue,input:unknown):Promise<SkillStudyQueue>{
 if(!Array.isArray(input)||input.length>1500||!input.every(validReferenceCard)||new Set(input.map(c=>c.cardId)).size!==input.length)throw Error('A metadata-only array of distinct tutorial card IDs, titles and Codrops links is required.')
 const ids=new Set(queue.jobs.map(j=>j.id))
 const rows:SkillStudyJob[]=[]
 for(const card of input){const id='card:'+card.cardId;if(ids.has(id)){const old=queue.jobs.find(j=>j.id===id)!;if(old.reference!==card.tutorialUrl||old.title!==card.title)throw Error('Existing reference identity changed; retain the original revision.');continue}ids.add(id);rows.push({id,logicalInstanceId:await sha256(queue.scopeDigest+':study:'+id),title:card.title,reference:card.tutorialUrl,primitiveId:null,state:'reference-only',attempt:0})}
 if(queue.jobs.length+rows.length>1517)throw Error("Local reference capacity exceeded.")
 return {...queue,jobs:[...queue.jobs,...rows]}
}
export async function retainTutorialReference(queue:SkillStudyQueue,note:TutorialReferenceReceipt){
 if(!await verifyTutorialReference(note.url,note))throw Error('Tutorial reference receipt invalid.')
 const existing=queue.jobs.find(j=>j.reference===note.url)
 if(existing)return {...queue,jobs:queue.jobs.map(j=>j.id===existing.id?{...j,referenceReceipt:note}:j)}
 const q=await importSkillReferences(queue,[{cardId:note.cardId,title:note.title,tutorialUrl:note.url}])
 return {...q,jobs:q.jobs.map(j=>j.id==='card:'+note.cardId?{...j,referenceReceipt:note}:j)}
}
export function startSkillJob(queue:SkillStudyQueue,id:string):SkillStudyQueue{
 const j=queue.jobs.find(x=>x.id===id)
 if(!j||j.state!=='queued-numeric'||!j.primitiveId)throw Error('Only a queued original primitive may be assigned.')
 return {...queue,jobs:queue.jobs.map(x=>x.id===id?{...x,state:'running-numeric',attempt:x.attempt+1}:x)}
}
export async function completeSkillJob(queue:SkillStudyQueue,id:string,outcome:{result:unknown;receipt:SkillReceipt}|null):Promise<SkillStudyQueue>{
 const j=queue.jobs.find(x=>x.id===id)
 if(!j||j.state!=='running-numeric'||!j.primitiveId)throw Error('No active original primitive.')
 const r=outcome?.receipt
 const valid=!!r&&r.scopeDigest===queue.scopeDigest&&r.request.id===j.primitiveId&&r.sourcePin===SOURCE_PINS[j.primitiveId]&&verifySkillResult(r.request,outcome!.result)&&JSON.stringify(await retainSkillReceipt(queue.scopeDigest,r.instanceId,r.request,outcome!.result))===JSON.stringify(r)
 return {...queue,jobs:queue.jobs.map(x=>x.id===id?{...x,state:valid?'numeric-verified':'failed-numeric',...(valid?{receipt:r,result:outcome!.result}:{})}:x)}
}
export function saveSkillStudyQueue(queue:SkillStudyQueue,storage:StorageSurface){
 if(!hash(queue.scopeDigest)||queue.fullTutorialsVerified!==0)throw Error('Invalid queue scope.')
 const serialized=JSON.stringify(queue);if(serialized.length>3_000_000)throw Error("The local queue exceeds its storage budget.")
 storage.setItem(key(queue.scopeDigest),serialized)
}
/** Restore and independently reverify numeric receipts from raw local results.
 * Interrupted work is held failed, never silently replayed or counted complete. */
export async function loadSkillStudyQueue(scope:string,storage:StorageSurface):Promise<SkillStudyQueue>{
 const initial=await createSkillStudyQueue(scope)
 const value=storage.getItem(key(scope));if(!value)return initial
 const stored=JSON.parse(value) as SkillStudyQueue
 if(stored.schema!==initial.schema||stored.scopeDigest!==scope||stored.fullTutorialsVerified!==0||!Array.isArray(stored.jobs)||stored.jobs.length<initial.jobs.length||stored.jobs.length>1517)throw Error('Stored study queue invalid.')
 const next=[...initial.jobs]
 for(const [i,j] of stored.jobs.entries()){
  if(!j||j.logicalInstanceId!==await sha256(scope+':study:'+j.id)||stored.jobs.findIndex(v=>v.id===j.id)!==i)throw Error('Stored job identity invalid.')
  if(i<initial.jobs.length){
   const origin=initial.jobs[i];if(origin.id!==j.id||origin.reference!==j.reference||origin.title!==j.title||origin.primitiveId!==j.primitiveId||!Number.isSafeInteger(j.attempt)||j.attempt<0||!['reference-only','queued-numeric','running-numeric','numeric-verified','failed-numeric'].includes(j.state))throw Error('Stored catalog mismatch.')
   if(origin.primitiveId){
    next[i]={...origin,attempt:j.attempt,state:j.state==='queued-numeric'?'queued-numeric':'failed-numeric'}
    if(j.state==='numeric-verified'&&j.receipt&&j.result!==undefined){
     try{
      const r=j.receipt
      if(r.scopeDigest===scope&&r.request.id===origin.primitiveId&&verifySkillResult(r.request,j.result)&&JSON.stringify(await retainSkillReceipt(scope,r.instanceId,r.request,j.result))===JSON.stringify(r))
       next[i]={...origin,attempt:j.attempt,state:'numeric-verified',receipt:r,result:j.result}
     }catch{}
    }
   }
   if(j.referenceReceipt&&await verifyTutorialReference(j.reference,j.referenceReceipt))next[i]={...next[i],referenceReceipt:j.referenceReceipt}
  }else if(j.note&&verifyDiscoveryNote(j.note.repository,j.note)&&j.id==='repo:'+j.note.repository.toLowerCase()+'@'+j.note.commit&&j.reference===j.note.commitUrl&&j.title===j.note.repository){
   next.push({id:j.id,logicalInstanceId:j.logicalInstanceId,title:j.title,reference:j.reference,primitiveId:null,state:'reference-only',attempt:0,note:j.note})
  }else if(j.id?.startsWith('card:')&&validReferenceCard({cardId:j.id.slice(5),title:j.title,tutorialUrl:j.reference})){
   next.push({id:j.id,logicalInstanceId:j.logicalInstanceId,title:j.title,reference:j.reference,primitiveId:null,state:'reference-only',attempt:0,...(j.referenceReceipt&&await verifyTutorialReference(j.reference,j.referenceReceipt)?{referenceReceipt:j.referenceReceipt}:{})})
  }else throw Error('Stored public reference invalid.')
 }
 return {...initial,jobs:next}
}

/** Tutorial-level reconstruction gate is distinct from a passing reusable primitive. */
export function tutorialStudyGraph(job:SkillStudyJob){
 const stages=['reference','rights','reconstruct','compile','browser','retain'] as const
 return stages.map((stage,i)=>({id:job.logicalInstanceId+':'+stage,deps:i?[job.logicalInstanceId+':'+stages[i-1]]:[],state:i===0?'recorded' as const:'pending' as const}))
}
