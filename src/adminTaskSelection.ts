import type {QueueView} from './server/adminWorkQueue'
/** Select only the exact newly observed task. Ambiguity never chooses a sibling. */
export function addedAdminTask(before:QueueView,after:QueueView,label:string){
 const ids=new Set(before.nodes.map(n=>n.id)),matches=after.nodes.filter(n=>!ids.has(n.id)&&n.label===label.trim())
 if(matches.length!==1)return null
 const node=matches[0],by=new Map(after.nodes.map(n=>[n.id,n]))
 const seen=new Set<string>()
 function find(id:string,trail:string[]):string[]|null{if(seen.has(id))return null;seen.add(id);const n=by.get(id);if(!n)return null;const path=[...trail,id];if(id===node.id)return path;for(const child of n.children){const found=find(child,path);if(found)return found}return null}
 const path=find(after.root,[]);if(!path)return null
 const counted=new Set<string>();function leaves(id:string):number{if(counted.has(id))return 0;counted.add(id);const n=by.get(id);if(!n)return 0;return n.children.length?n.children.reduce((sum,c)=>sum+leaves(c),0):n.status==='planned'?1:0}
 return {node,path,plannedLeaves:node.children.reduce((sum,c)=>sum+leaves(c),0)}
}


// Keep original queue order. Only exact receipt-backed completion skips a task;
// an earlier unsupported or unfinished task must not silently select a sibling.
type FirstTaskReceipt=import('./privateAdminTaskPlanner').TaskInputReceipt
type OriginalTaskOutcome=import('./ownerGraphAuditContract').TaskInput
type OriginalTaskNode=QueueView['nodes'][number]
export type NextOriginalTaskSelection={kind:'ready';task:OriginalTaskNode;outcome:'static-source-label'|'static-source-style';first:FirstTaskReceipt|null}|{kind:'blocked';task:OriginalTaskNode;reason:string}|{kind:'done'}
export async function selectNextOriginalTask(queue:QueueView,ports:{
 current:()=>boolean;readFirst:(taskId:string)=>Promise<FirstTaskReceipt|null>;readCompleted:(taskId:string,kind:OriginalTaskOutcome['requestedOutcome'])=>Promise<string[]>
 auditComplete:(taskId:string)=>Promise<boolean>;resolve:(taskId:string,leafId:string)=>OriginalTaskOutcome;exactSourceTopology:(taskId:string)=>boolean
}):Promise<NextOriginalTaskSelection>{
 if(queue.schema!=='ourstudio.admin-work-queue.v1'||new Set(queue.nodes.map(n=>n.id)).size!==queue.nodes.length||!queue.nodes.some(n=>n.id===queue.root))throw Error('Exact original private task queue unavailable.')
 const check=()=>{if(!ports.current())throw Error('Owner or task scope changed.')}
 for(const task of queue.nodes){
  check();if(!/^task-[a-f0-9-]{36}$/.test(task.id)||task.historical!==null)continue
  if(await ports.auditComplete(task.id)){check();continue}check()
  const first=await ports.readFirst(task.id);check();let resolved:OriginalTaskOutcome
  try{resolved=ports.resolve(task.id,task.id+'.1')}catch{return {kind:'blocked',task,reason:'No qualified typed source recipe for the next original task. Clarify its exact source target and requested change.'}}
  if(first&&(first.result.taskId!==task.id||first.result.leafId!==task.id+'.1'||JSON.stringify(first.result)!==JSON.stringify(resolved)))return {kind:'blocked',task,reason:'Original task input receipt changed; no candidate requested.'}
  // Conversation-only records are not source tasks; never change their historical status.
  if(resolved.requestedOutcome==='conversation-greeting')continue
  if(resolved.requestedOutcome==='graph-plan')return {kind:'blocked',task,reason:'Plan-only original task; exact plan evidence is required, not a source candidate.'}
  if(first){const done=await ports.readCompleted(task.id,resolved.requestedOutcome);check();if([2,3,4].every(n=>done.includes(task.id+'.'+n)))continue}
  if(!ports.exactSourceTopology(task.id))return {kind:'blocked',task,reason:'Original source-task prerequisite topology is not qualified. No worker assigned.'}
  return {kind:'ready',task,outcome:resolved.requestedOutcome,first}
 }
 return {kind:'done'}
}

import type {MatrixDraft} from './matrixGraphDraft'
import type {ReusableGraphOperation,ReusableGraphReceipt} from './graphExecutionAdmission'
export const ORIGINAL_TASK_IDENTITY='ourstudio.original-task-identity.v1'
export const ORIGINAL_TASK_INPUT_READBACK='ourstudio.original-task-input-readback.v1'
const originalIdentityResult='ourstudio.original-task-identity-result.v1',originalInputResult='ourstudio.original-task-input-readback-result.v1',identityVerifier='ourstudio.original-task-identity-verifier.v1'
const originalIdentityLabel='Original continuation v1 - Resolve next owner task identity',originalInputLabel='Original continuation v1 - Verify original input receipt'
type IdentityInput={schema:typeof ORIGINAL_TASK_IDENTITY;leaf:string;revision:number;graphDigest:string}
type ReadbackInput={schema:typeof ORIGINAL_TASK_INPUT_READBACK;leaf:string;identityLeaf:string;identityReceipt:string}
type PriorOriginal={receipt:ReusableGraphReceipt;input:unknown;output:unknown}
type OriginalSelectionPorts=Parameters<typeof selectNextOriginalTask>[1]
type OriginalObservationPorts={owner:string;draft:MatrixDraft;ownerScope:string;graphDigest:string;current:()=>boolean;readDraft:()=>Promise<MatrixDraft>;readQueue:()=>Promise<QueueView>;selection:(queue:QueueView)=>OriginalSelectionPorts;verifyInput:(queue:QueueView,receipt:FirstTaskReceipt)=>boolean;readPrior:(leaf:string,digest:string)=>Promise<PriorOriginal|null>}
const originalHex=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const originalKeys=(x:unknown,keys:string):boolean=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===keys
/** Read-only observations. No source assignment, input worker, compile or provider action. */
export function originalTaskObservationOperations(ctx:OriginalObservationPorts):ReusableGraphOperation[]{
 const identityInput=(v:unknown):v is IdentityInput=>{
  if(!originalKeys(v,'graphDigest,leaf,revision,schema'))return false;const x=v as IdentityInput,row=ctx.draft.records.find(r=>r.id===x.leaf)
  return x.schema===ORIGINAL_TASK_IDENTITY&&x.revision===ctx.draft.revision&&x.graphDigest===ctx.graphDigest&&row?.label===originalIdentityLabel&&row.checks.includes('operation:'+ORIGINAL_TASK_IDENTITY)&&!row.requires.length&&!ctx.draft.records.some(r=>r.parent===row.id)
 }
 const readbackInput=(v:unknown):v is ReadbackInput=>{
  if(!originalKeys(v,'identityLeaf,identityReceipt,leaf,schema'))return false;const x=v as ReadbackInput,row=ctx.draft.records.find(r=>r.id===x.leaf),prior=ctx.draft.records.find(r=>r.id===x.identityLeaf)
  return x.schema===ORIGINAL_TASK_INPUT_READBACK&&originalHex(x.identityReceipt)&&row?.label===originalInputLabel&&row.checks.includes('operation:'+ORIGINAL_TASK_INPUT_READBACK)&&row.requires.length===1&&row.requires[0]===x.identityLeaf&&prior?.label===originalIdentityLabel&&prior.checks.includes('operation:'+ORIGINAL_TASK_IDENTITY)&&!ctx.draft.records.some(r=>r.parent===row.id)
 }
 const check=(s:AbortSignal)=>{if(!ctx.current()||s.aborted)throw Error('Original task observation scope changed.')}
 const hash=async(x:unknown)=>(await import('./releaseProtocol')).sha256(JSON.stringify(x))
 async function fresh(s:AbortSignal,leaves:string[]){check(s);const g=await import('./matrixGraphDraft'),d=await ctx.readDraft();check(s);if(!ctx.owner||ctx.ownerScope!==await (await import('./releaseProtocol')).sha256(ctx.owner)||!originalHex(ctx.graphDigest)||d.revision!==ctx.draft.revision||await hash(d)!==ctx.graphDigest||!g.validateMatrixDraft(d)||leaves.some(l=>g.matrixScope(l,d)!=='protected'))throw Error('Exact current protected Matrix scope required.');check(s)}
 async function observeIdentity(value:unknown,s:AbortSignal,historicalTask?:string){
  if(!identityInput(value))throw Error('Exact original task identity observation leaf required.');await fresh(s,[value.leaf]);const queue=await ctx.readQueue();check(s)
  const ports=ctx.selection(queue)
  // Execution always selects the first unfinished task. Verification may replay
  // a previously retained exact task after its independently verified completion;
  // never use historical replay to pick a new execution target.
  if(historicalTask){const first=await ports.readFirst(historicalTask);check(s);if(!first||first.result.taskId!==historicalTask||!ctx.verifyInput(queue,first)||!ports.exactSourceTopology(historicalTask))throw Error('Historical original task evidence unavailable.')
   const completed=await ports.readCompleted(historicalTask,first.result.requestedOutcome);check(s);if(![2,3,4].every(n=>completed.includes(historicalTask+'.'+n)))throw Error('Historical original task is not independently complete.')
  }
  const selected=await selectNextOriginalTask(queue,historicalTask?{...ports,readCompleted:async(id,outcome)=>id===historicalTask?[]:ports.readCompleted(id,outcome)}:ports);check(s)
  if(historicalTask&&(selected.kind!=='ready'||selected.task.id!==historicalTask))throw Error('Historical original queue order changed.')
  if(selected.kind!=='ready')throw Error(selected.kind==='done'?'No unfinished qualified original source task.':selected.reason)
  const queueDigest=await hash(queue);if(await hash(await ctx.readQueue())!==queueDigest)throw Error('Original task queue changed while selecting.');await fresh(s,[value.leaf])
  return {schema:originalIdentityResult,leaf:value.leaf,ownerScope:ctx.ownerScope,revision:value.revision,graphDigest:value.graphDigest,queueDigest,taskId:selected.task.id,taskLeaf:selected.task.id+'.1',graphSeed:queue.seedDigest,outcome:selected.outcome,taskInputReceipt:selected.first?.receiptDigest??null,sourceChanged:false,workerStarted:false,compileAuthorized:false,publishAuthorized:false}
 }
 async function replayIdentity(value:unknown,out:unknown,s:AbortSignal){
  try{const current=await observeIdentity(value,s);if(JSON.stringify(current)===JSON.stringify(out))return current}catch{}
  const task=out&&typeof out==='object'?(out as {taskId?:unknown}).taskId:undefined
  if(typeof task!=='string'||!/^task-[a-f0-9-]{36}$/.test(task))throw Error('Exact original task identity mismatch.')
  const replay=await observeIdentity(value,s,task);if(JSON.stringify(replay)!==JSON.stringify(out))throw Error('Historical original task identity mismatch.');return replay
 }
 async function observeInput(value:unknown,s:AbortSignal){
  if(!readbackInput(value))throw Error('Exact original identity prerequisite required.');await fresh(s,[value.leaf,value.identityLeaf]);const prior=await ctx.readPrior(value.identityLeaf,value.identityReceipt);check(s)
  if(!prior)throw Error('Verified original identity prerequisite unavailable.');const {receipt,input,output}=prior,{receiptDigest,...body}=receipt
  if(receipt.schema!=='ourstudio.reusable-graph-execution.v1'||receiptDigest!==value.identityReceipt||receiptDigest!==await hash(body)||receipt.ownerScope!==ctx.ownerScope||receipt.leaf!==value.identityLeaf||receipt.operationId!==ORIGINAL_TASK_IDENTITY||receipt.verifierId!==identityVerifier||receipt.revision!==ctx.draft.revision||receipt.graphDigest!==ctx.graphDigest||receipt.prerequisites.length||receipt.inputDigest!==await hash(input)||receipt.outputDigest!==await hash(output)||!identityInput(input)||input.leaf!==value.identityLeaf)throw Error('Original identity receipt mismatch.')
  const independent=await replayIdentity(input,output,s)
  const queue=await ctx.readQueue();check(s);if(await hash(queue)!==independent.queueDigest)throw Error('Original task queue changed.');const selected=ctx.selection(queue),saved=await selected.readFirst(independent.taskId);check(s)
  if(!saved||!independent.taskInputReceipt||saved.receiptDigest!==independent.taskInputReceipt||saved.result.taskId!==independent.taskId||saved.result.leafId!==independent.taskLeaf||saved.result.requestedOutcome!==independent.outcome||saved.result.graphSeed!==independent.graphSeed||!selected.exactSourceTopology(independent.taskId)||!ctx.verifyInput(queue,saved))throw Error('Exact existing original input receipt unavailable; read-only operation cannot dispatch an input worker.')
  const {receiptDigest:inputDigest,...inputBody}=saved,expectedScope=await hash(['ourstudio','task-input-v1',ctx.owner]);if(saved.scope!==expectedScope||saved.neoId===saved.verifierId||!originalHex(inputDigest)||inputDigest!==await hash(inputBody))throw Error('Original input receipt integrity mismatch.')
  if(await hash(await ctx.readQueue())!==independent.queueDigest)throw Error('Original task queue changed before receipt readback.');await fresh(s,[value.leaf,value.identityLeaf])
  return {schema:originalInputResult,leaf:value.leaf,ownerScope:ctx.ownerScope,revision:ctx.draft.revision,graphDigest:ctx.graphDigest,identityLeaf:value.identityLeaf,identityReceipt:value.identityReceipt,queueDigest:independent.queueDigest,taskId:independent.taskId,taskLeaf:independent.taskLeaf,graphSeed:independent.graphSeed,outcome:independent.outcome,inputReceipt:inputDigest,typedInput:saved.result,sourceChanged:false,workerStarted:false,compileAuthorized:false,publishAuthorized:false}
 }
 const verify=(run:(v:unknown,s:AbortSignal)=>Promise<unknown>)=>async(v:unknown,out:unknown,s:AbortSignal)=>{try{return JSON.stringify(await run(v,s))===JSON.stringify(out)}catch{return false}}
 return [{id:ORIGINAL_TASK_IDENTITY,inputSchema:ORIGINAL_TASK_IDENTITY,outputSchema:originalIdentityResult,verifierId:identityVerifier,validateInput:identityInput,execute:(v,s)=>observeIdentity(v,s),verify:async(v,out,s)=>{try{await replayIdentity(v,out,s);return true}catch{return false}}},{id:ORIGINAL_TASK_INPUT_READBACK,inputSchema:ORIGINAL_TASK_INPUT_READBACK,outputSchema:originalInputResult,verifierId:'ourstudio.original-task-input-readback-verifier.v1',validateInput:readbackInput,execute:observeInput,verify:verify(observeInput)}]
}
export async function ownerOriginalTaskObservationOperations(args:{user:import('firebase/auth').User;draft:MatrixDraft;ownerScope:string;graphDigest:string;current:()=>boolean;readDraft:()=>Promise<MatrixDraft>;readPrior:(leaf:string,digest:string)=>Promise<PriorOriginal|null>}){
 const {user}=args,[q,p,source,audit,store]=await Promise.all([import('./firebaseOwnerAdminGraph'),import('./privateAdminTaskPlanner'),import('./dojoGraphBoundSourceCompileChat'),import('./ownerGraphAuditContract'),import('./ownerGraphAuditStore')]),current=()=>args.current()&&user.emailVerified
 const readQueue=async()=>{if(!current()||!await q.checkOwnerAdminGraphAccess(user))throw Error('Verified owner task scope unavailable.');const queue=await q.readOwnerAdminGraph(user);if(!current())throw Error('Owner changed.');return queue}
 return originalTaskObservationOperations({...args,owner:user.uid,current,readQueue,selection:queue=>({current,readFirst:id=>p.readOwnerTaskInputReceipt(queue,user.uid,id,current,true),readCompleted:id=>source.readStaticTaskCompletedLeaves(user,queue,id,current),auditComplete:async id=>audit.registeredAuditTask(queue,id)&&Boolean(await store.readCompletedGraphAuditReceipt(queue,id,user.uid,current)),resolve:(id,leaf)=>p.resolveOwnerTaskInput(queue,id,leaf),exactSourceTopology:id=>source.exactStaticTaskTopology(queue,id)}),verifyInput:(queue,receipt)=>p.verifyOwnerTaskInput(queue,receipt.result)})
}


/** Original History task rollup observes already verified task-specific
 * evidence. It never starts Neo, recompiles, changes a task, or publishes. */
export function createHistoryTaskRollupObservation(context:{
 user:import('firebase/auth').User;draft:import('./matrixGraphDraft').MatrixDraft;ownerScope:string;graphDigest:string;current:()=>boolean
 readCurrent:()=>Promise<import('./matrixGraphDraft').MatrixDraft>
 readVerifiedPrior:(leaf:string,receiptDigest:string,signal:AbortSignal)=>Promise<{receipt:import('./graphExecutionAdmission').ReusableGraphReceipt;input:unknown;output:unknown}|null>
}):import('./graphExecutionAdmission').ReusableGraphOperation{
 const id='ourstudio.history-task-rollup.v1',outputSchema='ourstudio.history-task-rollup-result.v1',verifierId='ourstudio.history-task-rollup-verifier.v1',priorId='ourstudio.history-task-compile-candidate.v1',priorVerifier='ourstudio.history-task-compile-candidate-verifier.v1'
 const hex=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v),leaf=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_:-]{1,128}$/.test(v)
 type Input={schema:typeof id;leaf:string;prerequisiteLeaf:string;prerequisiteReceipt:string;taskId:string}
 const validateInput=(v:unknown):v is Input=>{
  if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).sort().join(',')!=='leaf,prerequisiteLeaf,prerequisiteReceipt,schema,taskId')return false
  const x=v as Input,r=context.draft.records.find(n=>n.id===x.leaf),p=context.draft.records.find(n=>n.id===x.prerequisiteLeaf)
  return x.schema===id&&leaf(x.leaf)&&leaf(x.prerequisiteLeaf)&&hex(x.prerequisiteReceipt)&&/^task-[a-f0-9-]{36}$/.test(x.taskId)&&r?.label==='Original continuation v1 - Reconcile and roll up original task'&&r.checks.includes('operation:'+id)&&r.requires.length===1&&r.requires[0]===x.prerequisiteLeaf&&p?.label==='Original continuation v1 - Compile exact task candidate'&&p.parent===r.parent&&p.checks.includes('operation:'+priorId)
 }
 async function observe(value:unknown,signal:AbortSignal){
  const {user}=context,current=()=>context.current()&&!signal.aborted&&user.emailVerified,check=()=>{if(!current())throw Error('History task owner scope changed.')}
  check();if(!validateInput(value)||!hex(context.ownerScope)||!hex(context.graphDigest))throw Error('Exact original task rollup prerequisite required.')
  const [g,p,q,task,source,archivePort,matrixPort,plans,bindingPort]=await Promise.all([import('./matrixGraphDraft'),import('./releaseProtocol'),import('./firebaseOwnerAdminGraph'),import('./privateAdminTaskPlanner'),import('./dojoGraphBoundSourceCompileChat'),import('./ownerDojoTranscript'),import('./matrixGraphDraftStore'),import('./dojoSourceLeafPlan'),import('./sourceLeafGraphOperationReceipt')]),h=(v:unknown)=>p.sha256(JSON.stringify(v))
  const pin=async()=>{check();const d=await context.readCurrent();check();if(d.revision!==context.draft.revision||await h(d)!==context.graphDigest||!g.validateMatrixDraft(d))throw Error('Current History continuation graph changed.');check();return d}
  const d=await pin();if(await p.sha256(user.uid)!==context.ownerScope||!await q.checkOwnerAdminGraphAccess(user)||g.matrixScope(value.leaf,d)!=='protected'||g.matrixScope(value.prerequisiteLeaf,d)!=='protected')throw Error('Current protected History task authority unavailable.')
  check();const prior=await context.readVerifiedPrior(value.prerequisiteLeaf,value.prerequisiteReceipt,signal);check()
  if(!prior)throw Error('Verified exact compiler predecessor unavailable.')
  const {receipt,input,output}=prior,{receiptDigest,...body}=receipt
  if(receipt.schema!=='ourstudio.reusable-graph-execution.v1'||receiptDigest!==value.prerequisiteReceipt||receiptDigest!==await h(body)||receipt.inputDigest!==await h(input)||receipt.outputDigest!==await h(output)||receipt.ownerScope!==context.ownerScope||receipt.revision!==d.revision||receipt.graphDigest!==context.graphDigest||receipt.leaf!==value.prerequisiteLeaf||receipt.operationId!==priorId||receipt.verifierId!==priorVerifier||!Array.isArray(receipt.prerequisites)||receipt.prerequisites.length!==1||!hex(receipt.prerequisites[0])||(input as {taskId?:unknown})?.taskId!==value.taskId||!output||typeof output!=='object')throw Error('Exact compiler predecessor receipt mismatch.')
  const expected=output as {schema:string;ownerScope:string;taskId:string;taskInputReceipt:string;candidateDigest:string;sourceRevision:string;sourceTree:string;matrixRevision:number;matrixDigest:string;bindingReceipt:string;workerReceiptDigest:string;compilerReceiptDigest:string;compilerOutputDigest:string;compilerStatus:string;compilerTotal:number;taskCompilerLinked:boolean;sourceChanged:boolean;compileAuthorized:boolean;publishAuthorized:boolean}
  if(expected.schema!=='ourstudio.history-task-compile-candidate-result.v1'||expected.ownerScope!==context.ownerScope||expected.taskId!==value.taskId||![expected.taskInputReceipt,expected.candidateDigest,expected.matrixDigest,expected.bindingReceipt,expected.workerReceiptDigest,expected.compilerReceiptDigest,expected.compilerOutputDigest].every(hex)||expected.compilerStatus!=='clean'||expected.compilerTotal!==0||expected.taskCompilerLinked!==true||expected.sourceChanged!==false||expected.compileAuthorized!==false||expected.publishAuthorized!==false)throw Error('Compiler predecessor does not establish exact clean candidate lineage.')
  const readQueue=async()=>{check();const queue=await q.readOwnerAdminGraph(user);check();if(!source.exactStaticTaskTopology(queue,value.taskId))throw Error('Original History task topology changed.');return queue}
  const readFirst=async(queue:QueueView)=>{const first=await task.readOwnerTaskInputReceipt(queue,user.uid,value.taskId,current,true);check();const request=first?.result.requestedOutcome==='static-source-label'?first.result.sourceLabel:undefined;if(!first||first.receiptDigest!==expected.taskInputReceipt||first.result.taskId!==value.taskId||first.result.leafId!==value.taskId+'.1'||first.result.requestedOutcome!=='static-source-label'||!request||'kind' in request||!await import('./dojoSourceLabelRequest').then(m=>m.validSourceLabelRequest(request)))throw Error('Exact fresh original History task input receipt unavailable.');return first}
  const queue=await readQueue(),first=await readFirst(queue),archive=await archivePort.openOwnerDojoTranscript(user.uid,current,true)
  try{
   const raw=await archive.loadStaticTaskEvidence(value.taskId);check()
   if(!await source.staticEvidenceValid(user.uid,queue,first,raw))throw Error('Original History task binding evidence unavailable.')
   const link=raw as {schema?:string;taskId:string;candidateDigest:string;bindingReceipt:string;compilerReceipt:string;receiptDigest:string;before:string;candidate:import('./dojoSourceLeafPlan').LeafCandidate}
   if(link.schema!=='ourstudio.static-task-evidence.v1'||link.taskId!==value.taskId||link.candidateDigest!==expected.candidateDigest||link.bindingReceipt!==expected.bindingReceipt||link.compilerReceipt!==expected.compilerReceiptDigest)throw Error('Original History task compiler link mismatch.')
   const saved=await archive.loadCandidateByDigest(expected.candidateDigest);check()
   const b=saved?.binding,r=saved?.receipt,c=saved?.candidate
   if(!saved||!b||!r||!c||JSON.stringify(c)!==JSON.stringify(link.candidate)||saved.before[c.edits[0].id]!==link.before||b.receiptDigest!==expected.bindingReceipt||b.worker.receipt.digest!==expected.workerReceiptDigest||b.matrixRevision!==expected.matrixRevision||b.matrixDigest!==expected.matrixDigest||c.revision!==expected.sourceRevision||c.tree!==expected.sourceTree||!await bindingPort.verifySourceLeafGraphBinding(user.uid,saved,b))throw Error('Exact original History Neo worker/candidate receipt unavailable.')
   const matrix=await matrixPort.openMatrixDraftStore(user.uid,current,true);try{const archived=await matrix.readRevision(b.matrixRevision);if(!archived||await h(archived)!==b.matrixDigest)throw Error('Archived candidate Matrix lineage unavailable.')}finally{matrix.close()}
   if(!plans.validLeafCompileReceipt(r)||r.status!=='clean'||r.productionBuild?.status==='failed'||r.total!==0||r.sourceChanged!==false||r.candidateDigest!==expected.candidateDigest||r.revision!==c.revision||r.tree!==c.tree||r.outputDigest!==expected.compilerOutputDigest||await h(r)!==expected.compilerReceiptDigest)throw Error('Exact archived clean compiler receipt unavailable.')
   check();await readFirst(await readQueue());const confirmed=await archive.loadStaticTaskEvidence(value.taskId),confirmedCandidate=await archive.loadCandidateByDigest(expected.candidateDigest);check();if(await h(confirmed)!==await h(raw)||await h(confirmedCandidate)!==await h(saved))throw Error('Original History task evidence changed during readback.');await pin()
   return {schema:outputSchema,ownerScope:context.ownerScope,taskId:value.taskId,taskInputReceipt:first.receiptDigest,candidateDigest:expected.candidateDigest,bindingReceipt:expected.bindingReceipt,workerReceiptDigest:expected.workerReceiptDigest,compilerReceiptDigest:expected.compilerReceiptDigest,compilerOutputDigest:expected.compilerOutputDigest,sourceRevision:c.revision,sourceTree:c.tree,matrixRevision:b.matrixRevision,matrixDigest:b.matrixDigest,verifiedLeaves:[1,2,3,4].map(n=>value.taskId+'.'+n),verified:4,total:4,status:'original-task-candidate-compiled',historicalCandidateOnly:true,sourceChanged:false,graphChanged:false,taskChanged:false,publishAuthorized:false}
  }finally{archive.close()}
 }
 return {id,inputSchema:id,outputSchema,verifierId,validateInput,execute:observe,verify:async(v,out,signal)=>{try{return JSON.stringify(await observe(v,signal))===JSON.stringify(out)}catch{return false}}}
}
