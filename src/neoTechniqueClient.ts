import {withLocalMatrixLease} from './localMatrixPolicy'
import {runDisposableNeoWorker} from './neoWorkerPool'
import {verifyTutorialReference,type TutorialReferenceReceipt} from './neoTutorialReference'
import {sha256} from './releaseProtocol'
import {demoSkillRequest} from './neoSkillRegistry'
import {loadSkillStudyQueue,saveSkillStudyQueue,startSkillJob,completeSkillJob,addSkillReference,retainTutorialReference,tutorialStudyGraph} from './neoSkillStudyQueue'
import {runDojoSkillGraph,discoverDojoSkill} from './neoSkillClient'
import {composeNeoTechnique,renderNeoTechnique,validNeoTechnique} from './neoTechnique'
import {assets,documentFor,type Site} from './builderData'
import {buildDependencyMap} from './dependencyMap'
export const techniqueScope=(owner:string|null,project:string)=>sha256(JSON.stringify([owner?'private:'+owner:'guest',project]))
export function parseTutorialSkillCommand(text:string){
 const m=/^(?:study|learn|add|research) (?:this )?(?:tutorial|skill|reference)(?: from)?\s+(https:\/\/\S+)$/i.exec(text.trim())
 if(m)return {kind:'reference' as const,url:m[1]}
 if(/^(?:add|apply|use) (?:the )?(?:verified )?(?:ghost[ -]trails?(?: technique)?|hero trace)(?: to (?:the )?hero)?[.!]?$/i.test(text.trim()))return {kind:'apply' as const}
 return null
}
export async function intakeTutorialReference(scope:string,raw:string,signal?:AbortSignal){
 const url=new URL(raw)
 if(url.protocol!=='https:'||url.username||url.password||url.port||url.search||url.hash)throw Error('Enter a public HTTPS reference without credentials.')
 let q=await loadSkillStudyQueue(scope,localStorage)
 let jobId:string
 if(url.hostname==='github.com'&&url.pathname.split('/').filter(Boolean).length===2){
  const note=await discoverDojoSkill(url.pathname.replace(/^\/|\/$/g,''),signal);q=await addSkillReference(q,note);jobId='repo:'+note.repository.toLowerCase()+'@'+note.commit
 }else if(url.hostname==='tympanus.net'&&url.pathname.startsWith('/codrops/')){
  const note=await withLocalMatrixLease(async()=>{
   const requestId=crypto.randomUUID()
   const n=await runDisposableNeoWorker<TutorialReferenceReceipt>({createWorker:()=>new Worker(new URL('./neoTutorialReference.worker.ts',import.meta.url),{type:'module',name:'Neo tutorial reference identity'}),requestId,payload:{requestId,url:url.href},deadlineMs:5000,signal,errorMessage:'Tutorial reference identity unavailable.',extractResult:x=>x.result as TutorialReferenceReceipt|undefined})
   if(!await verifyTutorialReference(url.href,n))throw Error('Tutorial reference receipt mismatch.')
   return n
  })
  q=await retainTutorialReference(q,note);jobId=q.jobs.find(j=>j.reference===note.url)!.id
 }else throw Error('Unsupported reference. Use a Codrops tutorial link or a public GitHub repository.')
 if(signal?.aborted)throw Error('Reference intake stopped.')
 saveSkillStudyQueue(q,localStorage)
 const job=q.jobs.find(j=>j.id===jobId)!
 return {job,graph:tutorialStudyGraph(job),sourceRead:false,rightsVerified:false,fullTutorialVerified:false}
}
export async function applyVerifiedHeroTrace(site:Site,pageId:string,scope:string,signal?:AbortSignal){
 let q=await loadSkillStudyQueue(scope,localStorage)
 let job=q.jobs.find(j=>j.primitiveId==='ghost-trails')!
 if(job.state==='queued-numeric'){
  q=startSkillJob(q,job.id);saveSkillStudyQueue(q,localStorage)
  try{
   const run=await runDojoSkillGraph([demoSkillRequest('ghost-trails')],scope,signal)
   const outcome=run.outcomes[0];q=await completeSkillJob(q,job.id,outcome.status==='fulfilled'?outcome.value:null);saveSkillStudyQueue(q,localStorage)
  }catch(e){q=await completeSkillJob(q,job.id,null);saveSkillStudyQueue(q,localStorage);throw e}
  job=q.jobs.find(j=>j.id===job.id)!
 }
 if(signal?.aborted||job.state!=='numeric-verified'||!job.receipt||job.result===undefined)throw Error('Original ghost-trails numeric leaf unavailable; no unverified technique reused.')
 const candidate=await composeNeoTechnique(site,pageId,job.receipt,job.result)
 if(!validNeoTechnique(candidate.neoTechnique))throw Error('Technique receipt failed.')
 const previous=buildDependencyMap(site),next=buildDependencyMap(candidate)
 if(next.errorCount>previous.errorCount||next.warningCount>previous.warningCount||next.nodeMap['leaf-neo-hero-trace']?.issues.length!==0)throw Error('Technique graph compile gate failed.')
 const locallyRendered=documentFor({...candidate,activePageId:pageId},assets)
 const beforeRendered=documentFor({...site,activePageId:pageId},assets)
 const expected=renderNeoTechnique(candidate,pageId)
 if(!expected||!locallyRendered.includes(expected)||locallyRendered.split(expected).length!==2)throw Error('Technique renderer gate failed.')
 // Ensure the sole markup change is the original isolated technique. Style
 // declarations are static in both versions. Existing prior trace may be replaced.
 const old=renderNeoTechnique(site,pageId)
 if(locallyRendered.replace(expected,'')!==(old?beforeRendered.replace(old,''):beforeRendered))throw Error('Unrelated renderer changed.')
 return {site:candidate,jobId:job.logicalInstanceId,receipt:job.receipt,graph:candidate.neoTechnique.graph,rendererVerified:true as const}
}

export function requestedHeroTraceInBrief(text:string){return /\b(?:with|using|include|add)\s+(?:the\s+)?(?:verified\s+)?(?:ghost[ -]trails?|hero trace)\b/i.test(text)&&!/\b(?:no|without|exclude)\s+(?:ghost[ -]trails?|hero trace)\b/i.test(text)}
