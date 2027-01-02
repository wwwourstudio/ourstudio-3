import type {User} from 'firebase/auth'
import type {ReusableGraphOperation,ReusableGraphReceipt} from './graphExecutionAdmission'
import type {Site} from './builderData'
import {canonicalJson,sha256} from './releaseProtocol'
import {matrixDraftRows,matrixScope,validateMatrixDraft,type MatrixDraft} from './matrixGraphDraft'
import type {SourceLeafEvent} from './runDojoSourceLeafPlan'
import type {StoredLeafCandidate} from './ownerDojoTranscript'
import {SOURCE_LEAF_OPERATION,SOURCE_LEAF_OPERATION_TARGET} from './sourceLeafOperationDescriptor'
import {digestSource,gitSourceBlob} from './browserSystemSource'
import {validSourceStyleReceipt,type SourceStyleQuery} from './sourceStyleSynthesis'
import type {SourceModuleGraph} from './sourceModuleGraph'
import type {SourceFile} from './protectedSystemProject'
const sha=(s:string)=>digestSource('SHA-256',new TextEncoder().encode(s))
export async function bindSourceStyle(q:SourceStyleQuery,raw:unknown,file:SourceFile,graph:SourceModuleGraph,owner:string){
 if(!validSourceStyleReceipt(raw,q)||raw.ownerScope!==await sha(owner)||file.path!==q.path||file.revision!==q.revision||file.tree!==q.tree||graph.revision!==q.revision||graph.tree!==q.tree||file.blob!==raw.blob||await gitSourceBlob(file.text)!==raw.blob||await sha(file.text)!==raw.sourceSha256)return null
 const marker=q.attribute+'="'+q.value+'"',before='className="'+raw.before+'"',after='className="'+raw.after+'"',opening=file.text.slice(raw.openingStart,raw.openingEnd)
 if(file.text.split(marker).length!==2||!opening.includes(marker)||!opening.startsWith('<')||!opening.endsWith('>')||opening.split(before).length!==2||file.text.slice(raw.classStart,raw.classEnd)!==before)return null
 const source=graph.files.find(f=>f.path===q.path&&f.blob===file.blob),ranges=source?.regions?.filter(r=>r.start<=raw.classStart&&r.end>=raw.classEnd)
 if(ranges?.length!==1)return null
 const r=ranges[0],part=file.text.slice(r.start,r.end);if(await sha(part)!==r.sha256)return null
 const code=part.slice(0,raw.classStart-r.start)+after+part.slice(raw.classEnd-r.start)
 if(await sha(file.text.slice(0,r.start)+code+file.text.slice(r.end))!==raw.candidateSha256)return null
 return {id:'source-region:'+q.path+':'+r.start,code,before:raw.before,after:raw.after}
}
/** Historical typed style evidence is independently rebound to exact original
 * source bytes, not trusted because a task was once marked complete. */
export type StaticStyleTaskEvidence={
 schema:'ourstudio.static-style-task-evidence.v1';taskId:string;ownerScope:string;inputReceipt:string;request:import('./sourceStyleSynthesis').SourceStyleIntent;locator:import('./sourceStyleSynthesis').SourceStyleReceipt;file:SourceFile;before:string;candidate:import('./dojoSourceLeafPlan').LeafCandidate;candidateDigest:string;bindingReceipt:string|null;compilerReceipt:string|null;receiptDigest:string
}
export async function makeStaticStyleTaskEvidence(owner:string,taskId:string,inputReceipt:string,request:import('./sourceStyleSynthesis').SourceStyleIntent,raw:unknown,file:SourceFile,graph:SourceModuleGraph):Promise<StaticStyleTaskEvidence>{
 const q={...request,revision:graph.revision,tree:graph.tree},edit=await bindSourceStyle(q,raw,file,graph,owner),plans=await import('./dojoSourceLeafPlan')
 if(!edit||!validSourceStyleReceipt(raw,q))throw Error('Exact typed static style token could not be verified.')
 const candidate=plans.bindOwnerLeafPlan(graph,[{id:edit.id,code:edit.code}],await sha(owner));if(!candidate||candidate.edits.length!==1)throw Error('Exact style candidate unavailable.')
 const e=candidate.edits[0],body={schema:'ourstudio.static-style-task-evidence.v1' as const,taskId,ownerScope:await sha(owner),inputReceipt,request,locator:raw,file,before:file.text.slice(e.start,e.end),candidate,candidateDigest:await sha(plans.leafCandidateIdentity(candidate)),bindingReceipt:null,compilerReceipt:null}
 const evidence={...body,receiptDigest:await sha(JSON.stringify(body))}
 if(new TextEncoder().encode(JSON.stringify(evidence)).byteLength>47000)throw Error('Exact style source exceeds the encrypted task evidence budget. No worker assigned.')
 return evidence
}
export async function staticStyleTaskEvidenceValid(owner:string,first:import('./privateAdminTaskPlanner').TaskInputReceipt,raw:unknown):Promise<boolean>{
 try{
  const r=raw as StaticStyleTaskEvidence,hex=(s:unknown)=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s),plans=await import('./dojoSourceLeafPlan')
  if(!r||Object.keys(r).sort().join(',')!=='before,bindingReceipt,candidate,candidateDigest,compilerReceipt,file,inputReceipt,locator,ownerScope,receiptDigest,request,schema,taskId'||r.schema!=='ourstudio.static-style-task-evidence.v1'||first.result.requestedOutcome!=='static-source-style'||r.taskId!==first.result.taskId||r.inputReceipt!==first.receiptDigest||r.ownerScope!==await sha(owner)||JSON.stringify(r.request)!==JSON.stringify(first.result.sourceStyle)||r.bindingReceipt!==null&&!hex(r.bindingReceipt)||r.compilerReceipt!==null&&(!r.bindingReceipt||!hex(r.compilerReceipt))||!plans.validLeafCandidate(r.candidate)||r.candidate.schema!=='ourstudio.source-leaf-candidate.v1'||r.candidate.edits.length!==1||r.candidateDigest!==await sha(plans.leafCandidateIdentity(r.candidate)))return false
  const c=r.candidate,e=c.edits[0],file=r.file,q={...r.request,revision:c.revision,tree:c.tree}
  if(!file||file.schema!=='ourstudio.protected-source-file.v1'||e.path!==q.path||file.path!==e.path||file.blob!==e.blob||e.end>file.text.length||r.before!==file.text.slice(e.start,e.end)||!e.id.startsWith('source-region:')||await sha(r.before)!==e.beforeSha256)return false
  // This is only the archived exact range for a historical verification, not a
  // current graph or new execution authorization.
  const range={schema:'ourstudio.source-module-graph.v1' as const,revision:c.revision,tree:c.tree,files:[{path:e.path,blob:e.blob,sourceLength:file.text.length,regions:[{start:e.start,end:e.end,kind:'Archived exact region',sha256:e.beforeSha256}],externalImports:[],imports:[],unresolved:[],functions:[],syntax:'parsed' as const}],edgeCount:0,functionCount:0,regionCount:1,complete:false}
  const rebound=await bindSourceStyle(q,r.locator,file,range,owner)
  if(!rebound||rebound.id!==e.id||rebound.code!==e.replacement)return false
  const {receiptDigest,...body}=r;return receiptDigest===await sha(JSON.stringify(body))
 }catch{return false}
}


export const HISTORY_DISPATCH='ourstudio.history-task-dispatch-candidate.v1'
export const HISTORY_COMPILE='ourstudio.history-task-compile-candidate.v1'
const RECIPE='ourstudio.original-task-source-recipe.v1'
const RECIPE_RESULT='ourstudio.original-task-source-recipe-result.v1'
const DISPATCH_RESULT='ourstudio.history-task-dispatch-candidate-result.v1'
const COMPILE_RESULT='ourstudio.history-task-compile-candidate-result.v1'
const RECIPE_LABEL='Original continuation v1 - Bind qualified source recipe'
const DISPATCH_LABEL='Original continuation v1 - Dispatch isolated Neo candidate'
const COMPILE_LABEL='Original continuation v1 - Compile exact task candidate'
const hex=(v:unknown,n=64):v is string=>typeof v==='string'&&v.length===n&&/^[a-f0-9]+$/.test(v)
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const leaf=(v:unknown):v is string=>typeof v==='string'&&/^matrix-draft-[a-f0-9-]{36}$/.test(v)
const same=(a:unknown,b:unknown)=>canonicalJson(a)===canonicalJson(b)
export type HistoryTaskEffectInput={schema:typeof HISTORY_DISPATCH|typeof HISTORY_COMPILE;leaf:string;priorLeaf:string;priorReceipt:string;taskId:string;candidateDigest:string;sourceRevision:string;sourceTree:string;matrixRevision:number;matrixDigest:string;explicit:true}
export type HistoryTaskEffectContext={sourceSite:Site;graph:SourceModuleGraph;onLeafEvent?:(event:SourceLeafEvent)=>void;onLeafCandidate?:(record:StoredLeafCandidate)=>void;readTrustedBaselineDiagnostic?:(signal:AbortSignal)=>Promise<import('./ownerSourceDiagnostics').OwnerSourceDiagnostics>}
type VerifiedPrior={receipt:ReusableGraphReceipt;input:unknown;output:unknown}
type Evidence={ownerScope:string;taskId:string;taskInputReceipt:string;candidateDigest:string;sourceRevision:string;sourceTree:string;matrixRevision:number;matrixDigest:string;bindingReceipt:string;workerReceiptDigest:string;sourceLeaf:string;sourceBlob:string;beforeSha256:string;compilerReceiptDigest?:string;compilerOutputDigest?:string;compilerStatus?:'clean';compilerTotal?:0;taskCompilerLinked?:true}
type HistoryEffectPorts={ownerScope:string;draft:MatrixDraft;graphDigest:string;current:()=>boolean;readDraft:()=>Promise<MatrixDraft>;readPrior:(leaf:string,digest:string,taskId:string)=>Promise<VerifiedPrior|null>;readEvidence:(input:HistoryTaskEffectInput,taskInputReceipt:string,requireCompile:boolean,signal:AbortSignal)=>Promise<Evidence>;dispatch?:(input:HistoryTaskEffectInput,taskInputReceipt:string,signal:AbortSignal,locatorDigest:string)=>Promise<void>;compile?:(input:HistoryTaskEffectInput,signal:AbortSignal)=>Promise<void>}
export const isHistoryTaskEffectOperation=(id:string)=>id===HISTORY_DISPATCH||id===HISTORY_COMPILE
function validInput(v:unknown,operation:string):v is HistoryTaskEffectInput{
 return obj(v)&&Object.keys(v).sort().join(',')==='candidateDigest,explicit,leaf,matrixDigest,matrixRevision,priorLeaf,priorReceipt,schema,sourceRevision,sourceTree,taskId'&&v.schema===operation&&v.explicit===true&&leaf(v.leaf)&&leaf(v.priorLeaf)&&v.leaf!==v.priorLeaf&&hex(v.priorReceipt)&&typeof v.taskId==='string'&&/^task-[a-f0-9-]{36}$/.test(v.taskId)&&hex(v.candidateDigest)&&hex(v.sourceRevision,40)&&hex(v.sourceTree,40)&&Number.isSafeInteger(v.matrixRevision)&&Number(v.matrixRevision)>=0&&hex(v.matrixDigest)
}
export const validHistoryDispatch=(v:unknown):v is HistoryTaskEffectInput=>validInput(v,HISTORY_DISPATCH)
export const validHistoryCompile=(v:unknown):v is HistoryTaskEffectInput=>validInput(v,HISTORY_COMPILE)
const checkHistoryEffect=(p:HistoryEffectPorts,s:AbortSignal)=>{if(!p.current()||s.aborted)throw Error('Exact owner effect scope changed.')}
async function pinHistoryEffect(p:HistoryEffectPorts,v:HistoryTaskEffectInput,s:AbortSignal){
 checkHistoryEffect(p,s);if(v.matrixRevision!==p.draft.revision||v.matrixDigest!==p.graphDigest||await sha256(JSON.stringify(await p.readDraft()))!==p.graphDigest)throw Error('Exact reviewed Matrix revision changed.');checkHistoryEffect(p,s)
}
async function historyPrior(p:HistoryEffectPorts,v:HistoryTaskEffectInput,s:AbortSignal){
 await pinHistoryEffect(p,v,s);if(!validateMatrixDraft(p.draft)||matrixScope(v.leaf,p.draft)!=='protected'||matrixScope(v.priorLeaf,p.draft)!=='protected')throw Error('Exact protected continuation scope required.')
 const rows=matrixDraftRows(p.draft),record=p.draft.records.find(r=>r.id===v.leaf),pre=p.draft.records.find(r=>r.id===v.priorLeaf),current=rows.find(r=>r[0]===v.leaf),expected=v.schema===HISTORY_DISPATCH?RECIPE:HISTORY_DISPATCH
 const declared=(r:typeof record,id:string)=>r?.checks.filter(x=>x.startsWith('operation:')).join(',')==='operation:'+id
 if(!current||current[3].length||current[4]||!record||record.requires.length!==1||record.requires[0]!==v.priorLeaf||record.label!==(v.schema===HISTORY_DISPATCH?DISPATCH_LABEL:COMPILE_LABEL)||pre?.label!==(v.schema===HISTORY_DISPATCH?RECIPE_LABEL:DISPATCH_LABEL)||record.parent!==pre.parent||!declared(record,v.schema)||!declared(pre,expected))throw Error('Exact original continuation prerequisite is unavailable.')
 const item=await p.readPrior(v.priorLeaf,v.priorReceipt,v.taskId);await pinHistoryEffect(p,v,s)
 if(!item||item.receipt.leaf!==v.priorLeaf||item.receipt.operationId!==expected||item.receipt.receiptDigest!==v.priorReceipt||item.receipt.ownerScope!==p.ownerScope||item.receipt.revision!==v.matrixRevision||item.receipt.graphDigest!==v.matrixDigest||!obj(item.output))throw Error('Exact independently verified predecessor receipt unavailable.')
 const o=item.output,taskInputReceipt=v.schema===HISTORY_DISPATCH?o.inputReceipt:o.taskInputReceipt,revision=v.schema===HISTORY_DISPATCH?o.revision:o.matrixRevision,graphDigest=v.schema===HISTORY_DISPATCH?o.graphDigest:o.matrixDigest
 if(o.schema!==(v.schema===HISTORY_DISPATCH?RECIPE_RESULT:DISPATCH_RESULT)||o.ownerScope!==p.ownerScope||o.taskId!==v.taskId||o.candidateDigest!==v.candidateDigest||o.sourceRevision!==v.sourceRevision||o.sourceTree!==v.sourceTree||revision!==v.matrixRevision||graphDigest!==v.matrixDigest||!hex(taskInputReceipt)||typeof o.sourceLeaf!=='string'||!hex(o.sourceBlob,40)||!hex(o.beforeSha256)||o.sourceChanged!==false||o.publishAuthorized!==false)throw Error('Predecessor does not prove the exact reviewed task candidate.')
 if(v.schema===HISTORY_DISPATCH&&(o.recipeLeaf!==SOURCE_LEAF_OPERATION_TARGET||o.recipeOperation!==SOURCE_LEAF_OPERATION||o.workerStarted!==false||!hex(o.locatorDigest)))throw Error('Qualified exact source recipe historyEvidence unavailable.')
 if(v.schema===HISTORY_COMPILE&&(!hex(o.bindingReceipt)||!hex(o.workerReceiptDigest)||o.status!=='candidate-verified-not-compiled'))throw Error('Verified exact dispatched worker receipt unavailable.')
 return {o,taskInputReceipt}
}
async function historyEvidence(p:HistoryEffectPorts,v:HistoryTaskEffectInput,s:AbortSignal,proof:Awaited<ReturnType<typeof historyPrior>>,compile:boolean){
 const e=await p.readEvidence(v,proof.taskInputReceipt,compile,s);await pinHistoryEffect(p,v,s)
 if(e.ownerScope!==p.ownerScope||e.taskId!==v.taskId||e.taskInputReceipt!==proof.taskInputReceipt||e.candidateDigest!==v.candidateDigest||e.sourceRevision!==v.sourceRevision||e.sourceTree!==v.sourceTree||e.matrixRevision!==v.matrixRevision||e.matrixDigest!==v.matrixDigest||e.sourceLeaf!==proof.o.sourceLeaf||e.sourceBlob!==proof.o.sourceBlob||e.beforeSha256!==proof.o.beforeSha256||!hex(e.bindingReceipt)||!hex(e.workerReceiptDigest))throw Error('Exact archived source worker historyEvidence differs.')
 if(v.schema===HISTORY_COMPILE&&(e.bindingReceipt!==proof.o.bindingReceipt||e.workerReceiptDigest!==proof.o.workerReceiptDigest))throw Error('Archived worker receipt changed since review.')
 if(compile&&(!hex(e.compilerReceiptDigest)||!hex(e.compilerOutputDigest)||e.compilerStatus!=='clean'||e.compilerTotal!==0||e.taskCompilerLinked!==true))throw Error('Exact clean task compiler receipt unavailable.')
 const {compilerReceiptDigest,compilerOutputDigest,compilerStatus,compilerTotal,taskCompilerLinked,...base}=e
 return compile?{schema:COMPILE_RESULT,...base,compilerReceiptDigest,compilerOutputDigest,compilerStatus,compilerTotal,taskCompilerLinked,sourceChanged:false,compileAuthorized:false,publishAuthorized:false}:{schema:DISPATCH_RESULT,...base,status:'candidate-verified-not-compiled',sourceChanged:false,compileAuthorized:false,publishAuthorized:false}
}
/** Explicit reviewed effects only. Independent verifier uses archive and
 * predecessor readback; neither verification nor generic Fix can dispatch. */
export function historyTaskEffectOperations(p:HistoryEffectPorts):ReusableGraphOperation[]{
 return [HISTORY_DISPATCH,HISTORY_COMPILE].map(operation=>{
  const isCompile=operation===HISTORY_COMPILE,validate=(v:unknown):v is HistoryTaskEffectInput=>validInput(v,operation)
  return {id:operation,inputSchema:operation,outputSchema:isCompile?COMPILE_RESULT:DISPATCH_RESULT,verifierId:isCompile?'ourstudio.history-task-compile-candidate-verifier.v1':'ourstudio.history-task-dispatch-candidate-verifier.v1',validateInput:validate,
   execute:async(v,s)=>{if(!validate(v))throw Error('Explicit exact reviewed task effect required.');const proof=await historyPrior(p,v,s)
    if(isCompile){await historyEvidence(p,v,s,proof,false);if(!p.compile)throw Error('Audited explicit compiler context unavailable.');await p.compile(v,s)}
    else{if(!p.dispatch)throw Error('Audited explicit Neo source context unavailable.');await p.dispatch(v,proof.taskInputReceipt,s,String(proof.o.locatorDigest))}
    return historyEvidence(p,v,s,proof,isCompile)},
   verify:async(v,out,s)=>{if(!validate(v))return false;const proof=await historyPrior(p,v,s);return same(await historyEvidence(p,v,s,proof,isCompile),out)}
  }
 })
}

/** Protected runtime adapter. Context is supplied by current Super Admin chat
 * only for explicit run; archive verification needs no worker/compile context. */
export function ownerHistoryTaskEffectOperations(args:{user:User;draft:MatrixDraft;graphDigest:string;ownerScope:string;current:()=>boolean;readDraft:()=>Promise<MatrixDraft>;readPrior:HistoryEffectPorts['readPrior'];effects?:HistoryTaskEffectContext}){
 const {user,draft,graphDigest,ownerScope,current,readDraft,readPrior,effects}=args,alive=()=>current()&&user.emailVerified
 const readEvidence:HistoryEffectPorts['readEvidence']=async(v,inputReceipt,requireCompile,signal)=>{
  const checkHistoryEffect=()=>{if(!alive()||signal.aborted)throw Error('Exact protected effect scope changed.')};checkHistoryEffect()
  const [q,p,task,archiveModule,graphStore,worker,contract]=await Promise.all([import('./firebaseOwnerAdminGraph'),import('./privateAdminTaskPlanner'),import('./dojoGraphBoundSourceCompileChat'),import('./ownerDojoTranscript'),import('./matrixGraphDraftStore'),import('./sourceLeafGraphOperationReceipt'),import('./dojoSourceLeafPlan')])
  if(!await q.checkOwnerAdminGraphAccess(user))throw Error('Protected owner scope unavailable.');checkHistoryEffect()
  const queue=await q.readOwnerAdminGraph(user),first=await p.readOwnerTaskInputReceipt(queue,user.uid,v.taskId,alive,true);checkHistoryEffect()
  if(!first||first.receiptDigest!==inputReceipt||first.result.requestedOutcome!=='static-source-label'||!task.exactStaticTaskTopology(queue,v.taskId)||!p.verifyOwnerTaskInput(queue,first.result))throw Error('Exact original task input receipt unavailable.')
  const archive=await archiveModule.openOwnerDojoTranscript(user.uid,alive,true)
  try{
   const raw=await archive.loadStaticTaskEvidence(v.taskId),record=await archive.loadCandidateByDigest(v.candidateDigest),b=record?.binding
   if(!await task.staticEvidenceValid(user.uid,queue,first,raw)||!obj(raw)||!record||!b||record.assemblyBinding||record.repairBinding||record.candidateRepairLink||raw.taskId!==v.taskId||raw.inputReceipt!==inputReceipt||raw.candidateDigest!==v.candidateDigest||raw.bindingReceipt!==b.receiptDigest||!same(raw.candidate,record.candidate)||record.candidate.edits.length!==1||record.before[record.candidate.edits[0].id]!==raw.before||b.candidateDigest!==v.candidateDigest||b.ownerScope!==ownerScope||b.matrixRevision!==v.matrixRevision||b.matrixDigest!==v.matrixDigest||b.sourceRevision!==v.sourceRevision||b.sourceTree!==v.sourceTree||!await worker.verifySourceLeafGraphBinding(user.uid,record,b))throw Error('Exact task-linked independently verified worker historyEvidence unavailable.')
   const matrix=await graphStore.openMatrixDraftStore(user.uid,alive,true);try{const pinned=await matrix.readRevision(b.matrixRevision);if(!pinned||await sha256(JSON.stringify(pinned))!==b.matrixDigest)throw Error('Exact worker Matrix revision unavailable.')}finally{matrix.close()}
   checkHistoryEffect();const e=record.candidate.edits[0],base={ownerScope,taskId:v.taskId,taskInputReceipt:inputReceipt,candidateDigest:v.candidateDigest,sourceRevision:v.sourceRevision,sourceTree:v.sourceTree,matrixRevision:v.matrixRevision,matrixDigest:v.matrixDigest,bindingReceipt:b.receiptDigest,workerReceiptDigest:b.worker.receipt.digest,sourceLeaf:e.id,sourceBlob:e.blob,beforeSha256:e.beforeSha256}
   if(!requireCompile)return base
   const receipt=record.receipt
   if(!contract.validLeafCompileReceipt(receipt)||receipt.status!=='clean'||receipt.total!==0||receipt.productionBuild?.status==='failed'||receipt.candidateDigest!==v.candidateDigest||receipt.revision!==v.sourceRevision||receipt.tree!==v.sourceTree||raw.compilerReceipt!==await sha256(JSON.stringify(receipt)))throw Error('Exact clean task-specific compiler receipt unavailable.')
   checkHistoryEffect();return {...base,compilerReceiptDigest:raw.compilerReceipt,compilerOutputDigest:receipt.outputDigest,compilerStatus:'clean',compilerTotal:0,taskCompilerLinked:true}
  }finally{archive.close()}
 }
 const exactContext=(v:HistoryTaskEffectInput)=>{if(!effects||effects.graph.revision!==v.sourceRevision||effects.graph.tree!==v.sourceTree||!alive())throw Error('Audited explicit source context unavailable.');return effects}
 return historyTaskEffectOperations({ownerScope,draft,graphDigest,current:alive,readDraft,readPrior,readEvidence,
  ...(effects?{dispatch:async(v,taskInputReceipt,signal,locatorDigest)=>{
   const ctx=exactContext(v),task=await import('./dojoGraphBoundSourceCompileChat'),prepared=await task.prepareOriginalStaticLabelTask({user,taskId:v.taskId,site:ctx.sourceSite,graph:ctx.graph,matrixRevision:v.matrixRevision,expectedMatrixDigest:v.matrixDigest,expectedOutcome:'static-source-label',expectedInputReceipt:taskInputReceipt,expectedCandidateDigest:v.candidateDigest,expectedLocatorDigest:locatorDigest,current:alive,signal,onEvent:ctx.onLeafEvent,onCandidate:ctx.onLeafCandidate})
   if(prepared.candidateDigest!==v.candidateDigest)throw Error('Exact prepared candidate receipt differs.')
  },compile:async(v,signal)=>{
   const ctx=exactContext(v),task=await import('./dojoGraphBoundSourceCompileChat'),compiled=await task.executeGraphBoundSourceCompileChat(v.candidateDigest,user,ctx.sourceSite,ctx.graph,alive,signal,ctx.onLeafCandidate,v.taskId)
   if(compiled.receipt?.status!=='clean'||compiled.receipt.productionBuild?.status==='failed')throw Error('Exact candidate compiler is blocked; diagnostics retained. No task completion admitted.')
  }}:{})})
}
