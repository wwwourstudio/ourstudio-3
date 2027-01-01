import type {User} from 'firebase/auth'
import {auth} from './firebase'
import {checkOwnerAdminGraphAccess} from './firebaseOwnerAdminGraph'
import {readExistingOwnerSourceCandidateHistory,recoveredSourcePublishRequest,type OwnerSourceCandidateReceipt} from './ownerSourceCandidateReceiptStore'
import {openOwnerDojoTranscript} from './ownerDojoTranscript'
import {openOwnerModuleCreationArchive} from './ownerModuleCreationArchive'
import {openMatrixDraftStore} from './matrixGraphDraftStore'
import {openBrowserSystemSourceStore} from './browserSystemSourceStore'
import {validSourceDiagnostics,type OwnerSourceDiagnostics} from './ownerSourceDiagnostics'
import {readOwnerSourceMain,checkOwnerSourcePublish} from './ownerSourceCiClient'
import type {OwnerSourcePublishRun} from './ownerSourcePublish'
export type HistoryDetail={label:string;value:string}
export type ProtectedHistoryRecord={id:string;title:string;status:string;details:HistoryDetail[];at?:number;elapsedMs?:number;link?:{label:string;url:string}}
export type ProtectedHistorySection={name:string;records:ProtectedHistoryRecord[];total:number;unreadable:number;unavailable?:boolean}
export type ProtectedHistory={sections:ProtectedHistorySection[]}
const detail=(label:string,value:string):HistoryDetail=>({label,value})
const section=(name:string,records:ProtectedHistoryRecord[],total=records.length,unreadable=0):ProtectedHistorySection=>({name,records,total,unreadable})
const unavailable=(name:string):ProtectedHistorySection=>({...section(name,[]),unavailable:true})
const compileStatus=(r:{status:'clean'|'diagnostics';total:number}|undefined)=>!r?'Awaiting compiler receipt':r.status==='clean'?'Exact candidate compiled · not published':r.total+' compiler errors · publication blocked'
const releaseState=(run:OwnerSourcePublishRun|null|undefined)=>run?.state==='main-verified'?'GitHub main verified · Hosting unverified':run?.state==='checks-failed'?'Publication checks failed':run?'Publication '+run.state.replace(/-/g,' ')+' · main unverified':run===null?'No publication receipt found':'Publication status not verified'
function candidateRecord(r:OwnerSourceCandidateReceipt,published:OwnerSourcePublishRun|null|undefined):ProtectedHistoryRecord{
 return {id:'verified:'+r.requestId,title:r.path,status:published?.state==='main-verified'?'GitHub main verified · Hosting unverified':'Candidate branch verified',at:Date.parse(r.observedAt),details:[detail('Recipe',r.recipe),detail('Base revision',r.base),detail('Candidate revision',r.commit),detail('Request digest',r.requestId),detail('Candidate receipt',r.receiptDigest),detail('Publication',releaseState(published)),...(published?[detail('Publication request',published.publishId)]:[])],link:published?.url?{label:'View publication run',url:published.url}:{label:'View candidate run',url:r.runUrl}}
}
/** Read only metadata from existing owner archives. No writes, compiler starts,
 * source content, transcript prose, owner secrets, or customer versions. */
export async function readProtectedHistory(user:User,diagnostics:OwnerSourceDiagnostics|null,current:()=>boolean,signal:AbortSignal):Promise<ProtectedHistory>{
 const check=()=>{if(signal.aborted||!current()||auth.currentUser!==user||!user.emailVerified)throw Error('Owner history session changed.')};check()
 if(!await checkOwnerAdminGraphAccess(user))throw Error('Verified Super Admin access unavailable.');check()
 const owned=()=>!signal.aborted&&current()&&auth.currentUser===user&&user.emailVerified
 const capture=async(name:string,reader:()=>Promise<ProtectedHistorySection>)=>{try{const result=await reader();check();return result}catch{check();return unavailable(name)}}
 const sections=await Promise.all([
  capture('Main and compiler observation',async()=>{
   let main:string|undefined;try{main=await readOwnerSourceMain(user,AbortSignal.any([signal,AbortSignal.timeout(4000)]))}catch{check()}
   const records:ProtectedHistoryRecord[]=[]
   if(main)records.push({id:'main:'+main,title:'GitHub main',status:'Exact current main readback',details:[detail('Revision',main),detail('Live hosting','Not verified by this readback')]})
   if(diagnostics&&validSourceDiagnostics(diagnostics))records.push({id:'diagnostics:'+diagnostics.outputDigest,title:'Observed source compiler check',status:diagnostics.status==='clean'?'TypeScript noEmit passed':diagnostics.total+' compiler errors',details:[detail('Observed revision',diagnostics.revision),detail('Tree',diagnostics.tree),detail('Files checked',String(diagnostics.files)),detail('Compiler receipt',diagnostics.outputDigest),detail('Scope',main===diagnostics.revision?'Current observed main':'A separate observed revision; current main match not confirmed')]})
   return {...section('Main and compiler observation',records),...(!main?{unavailable:true}:{})}
  }),
  capture('Verified source candidates and publication receipts',async()=>{
   const saved=await readExistingOwnerSourceCandidateHistory(user.uid,owned);check()
   const records=await Promise.all(saved.records.map(async(r,i)=>{let publication:OwnerSourcePublishRun|null|undefined
    if(i<5){try{const request=await recoveredSourcePublishRequest(user.uid,r);if(request){check();publication=await checkOwnerSourcePublish(user,request,AbortSignal.any([signal,AbortSignal.timeout(4000)]))}}catch{check()}}
    return candidateRecord(r,publication)
   }));return section('Verified source candidates and publication receipts',records,saved.total,saved.unreadable)
  }),
  capture('Compiled source leaf candidates',async()=>{const archive=await openOwnerDojoTranscript(user.uid,owned,true);try{const saved=await archive.history();return section('Compiled source leaf candidates',saved.records.map(r=>({id:'leaf:'+r.digest,title:r.paths.length===1?r.paths[0]:r.paths.length+' source files',status:compileStatus(r.receipt),...(r.at!==undefined?{at:r.at}:{}),...(r.elapsedMs!==undefined?{elapsedMs:r.elapsedMs}:{}),details:[detail('Base revision',r.revision),detail('Tree',r.tree),detail('Candidate digest',r.digest),detail('Exact leaves',String(r.leaves)),...(r.elapsedMs===undefined?[detail('Elapsed','No validated worker-to-compiler interval saved')]:[]),...(r.receipt?[detail('Compiler output receipt',r.receipt.outputDigest)]:[]),detail('Publication','Candidate only; no main change established')]})),saved.total,saved.unreadable)}finally{archive.close()}}),
  capture('Generated module candidates',async()=>{const archive=await openOwnerModuleCreationArchive(user.uid,owned,true);try{const saved=await archive.history();return section('Generated module candidates',saved.records.map(r=>({id:'module:'+r.digest,title:r.path,status:compileStatus(r.receipt),details:[detail('Base revision',r.revision),detail('Tree',r.tree),detail('Candidate digest',r.digest),detail('Importer',r.importer),detail('Observed worker receipts',String(r.workers)),...(r.synthesisDigest?[detail('Synthesis receipt',r.synthesisDigest)]:[]),...(r.receipt?[detail('Compiler output receipt',r.receipt.outputDigest)]:[]),detail('Publication','Candidate only; no main change established')]})),saved.total,saved.unreadable)}finally{archive.close()}}),
  capture('Static source candidate checkpoint',async()=>{const archive=await openBrowserSystemSourceStore(user.uid,owned,true);try{const saved=await archive.load();return section('Static source candidate checkpoint',saved?[{id:'static:'+saved.id,title:saved.path,status:'Verified candidate · not compiled',details:[detail('Base revision',saved.revision),detail('Tree',saved.tree),detail('Candidate digest',saved.candidateSha256),detail('Request identity',saved.id),detail('Worker',saved.workerId)]}]:[])}finally{archive.close()}}),
  capture('Saved Matrix graph revisions',async()=>{const archive=await openMatrixDraftStore(user.uid,owned,true);try{const saved=await archive.history();return section('Saved Matrix graph revisions',saved.records.map(r=>({id:'matrix:'+r.revision+':'+r.digest,title:'Matrix graph revision '+r.revision,status:'Saved graph record snapshot · not a source release',details:[detail('Graph digest',r.digest),detail('Planned records',String(r.records)),detail('Overrides',String(r.overrides))]})),saved.total,saved.unreadable)}finally{archive.close()}}),
 ]);check();return {sections}
}
