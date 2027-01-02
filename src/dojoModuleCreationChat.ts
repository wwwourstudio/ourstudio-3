import type {GraphOperationChatOptions} from './dojoGraphOperationChat'
import type {User} from 'firebase/auth'
import type {SourceModuleGraph} from './sourceModuleGraph'
import {parseModuleOrGraphOperationCommand} from './sourceModuleCreation'
import {runNeoComponentModel} from './runNeoComponentModel'
import {runDojoModuleCreation} from './runDojoModuleCreation'
import {openOwnerModuleCreationArchive} from './ownerModuleCreationArchive'
import {qualifyOwnerModuleCreation} from './ownerSourceCiClient'
export async function executeModuleCreationChat(command:NonNullable<ReturnType<typeof parseModuleOrGraphOperationCommand>>,user:User,graph:SourceModuleGraph|null,current:()=>boolean,signal:AbortSignal,report:(message:string,speaker?:string)=>void,candidateReady=true,options:GraphOperationChatOptions={}){
const automatic=command.kind==='graph-operation-run'&&command.input!==null&&typeof command.input==='object'&&Object.keys(command.input).sort().join(',')==='schema,target'&&(command.input as {schema?:unknown}).schema==='ourstudio.auto-repair.v1'&&(command.input as {target?:unknown}).target===command.leaf;
if(String(command.kind)==='graph-operation-check')return import('./dojoGraphOperationChat').then(m=>m.executeGraphOperationChat(command as import('./graphOperationCatalog').GraphOperationRequest,user,graph,current,signal,report,options));
if(command.kind==='graph-operation-run'&&(/^matrix-draft-[a-f0-9-]{36}$/.test(command.leaf)||automatic)||command.kind==='graph-operation-check'){
const c=await import('./graphOperationCatalog') as unknown as {authoredGraphOperation?:(u:User,target:string,input:unknown,current:()=>boolean,signal:AbortSignal,mode?:'run'|'check',historyEffects?:import('./sourceStyleBinding').HistoryTaskEffectContext,readCurrentClarificationReview?:import('./sourceLeafReview').SourceClarificationReviewReader)=>Promise<{receipt:{receiptDigest:string;graphDigest:string;revision:number;operationId:string};output:unknown;input?:unknown}|null>}
if(c.authoredGraphOperation){const a=await import('./firebaseOwnerAdminGraph');if(!current()||signal.aborted||!user.emailVerified||!await a.checkOwnerAdminGraphAccess(user)||!current())throw Error('Super Admin scope unavailable.')
const target=command.kind==='graph-operation-run'?command.leaf:command.target,s=await import('./matrixGraphDraftStore'),store=await s.openMatrixDraftStore(user.uid,current,true);try{const draft=await store.read(),gate=await import('./graphExecutionAdmission'),admission=gate.admitGraphExecutionClosure(draft,target,new Map());const {reusableBindingContract,isOriginalTaskBinding,isDiagnosticBinding}=await import('./matrixGraphCommands'),declared=(id:string)=>{const checks=draft.records.find(r=>r.id===id)?.checks.filter(x=>x.startsWith('operation:'))??[];return checks.length===1&&!!reusableBindingContract(checks[0].slice(10))};const historyContext=graph&&options.sourceSite?{sourceSite:options.sourceSite,graph,onLeafEvent:options.onLeafEvent,onLeafCandidate:options.onLeafCandidate,readTrustedBaselineDiagnostic:options.readTrustedBaselineDiagnostic}:undefined;
if(automatic&&(!declared(target)||draft.records.some(r=>r.parent===target))){
const [matrix,dag,protocol,intent,planner]=await Promise.all([import('./matrixGraphDraft'),import('./dagKernel'),import('./releaseProtocol'),import('./protectedChatIntent'),import('./privateAdminTaskPlanner')])
const run:NonNullable<typeof c.authoredGraphOperation>=(u,t,i,current,signal,mode,history)=>c.authoredGraphOperation!(u,t,i,current,signal,mode,history,options.readCurrentClarificationReview),taskOp='ourstudio.owner-task-input.v1',lookupOp='ourstudio.catalog-lookup.v1'
type Issue=import('./graphExecutionAdmission').GraphExecutionIssue
const pin=async()=>{if(!current()||signal.aborted||JSON.stringify(await store.read())!==JSON.stringify(draft)||!current())throw Error('Owner or Matrix changed.')}
const graphDigest=await protocol.sha256(JSON.stringify(draft)),rows=matrix.matrixDraftRows(draft),by=new Map(rows.map(r=>[r[0],r])),required=admission.requiredIds,verified=new Set<string>(),proofs=new Map<string,string>(),ownerScope=await protocol.sha256(user.uid),logical=await import('./graphOperationBlocker')
const failures=new Map<string,Issue>();const publish=(extra?:Issue,continuation?:unknown)=>{
const issues=admission.issues.filter(i=>!(i.reason==='unbound-leaf'&&verified.has(i.id)))
for(const f of failures.values())if(!issues.some(i=>i.id===f.id&&i.reason===f.reason))issues.push(f);if(extra&&!issues.some(i=>i.id===extra.id&&i.reason===extra.reason))issues.push(extra)
window.dispatchEvent(new CustomEvent('ourstudio-graph-compile-issues',{detail:{owner:user.uid,revision:draft.revision,target,issues,requiredIds:required,continuation}}));return issues
}
const stop=(id:string,detail:string,reason:Issue['reason']='unverified-receipt')=>{const failure={id,reason,detail},p=logical.projectLogicalBlockerContinuation({rows,requiredIds:required,target,failure,ownerScope,revision:draft.revision,graphDigest,receipts:proofs});publish(failure,p);report('Branch Fix sweep ended; first blocker '+id+': '+detail+' '+verified.size+' current receipts.'+(p?' Drill path: '+p.logicalDepth+' levels, '+p.segments.length+' segments.':'')+' No retry, write or release.')}
await pin()
if(!by.has(target)||matrix.matrixScope(target,draft)!=='protected'){stop(target,'Select a protected Matrix branch.','wrong-scope');return}
if(!draft.records.some(r=>r.id===target)&&by.get(target)?.[3].length===0&&admission.issues.some(i=>i.id===target&&i.reason==='unbound-leaf')){
 try{await (await import('./graphOperationProjection')).observeUnboundGraphLeaf(draft,target,(leaf,input,mode)=>run(user,leaf,input,current,signal,mode,historyContext),pin,report,{graph,readSourceMain:()=>import('./ownerSourceCiClient').then(m=>m.readOwnerSourceMain(user,signal)),current,onReview:options.onBindingReview})}catch{await pin();report('Exact binding diagnosis unavailable for '+target+'.')}
 stop(target,'Atomic binding unavailable; a referenced recipe does not qualify this leaf.','unbound-leaf');return
}
const unsupported=required.find(id=>{const row=by.get(id);return !row||row[4]||matrix.matrixScope(id,draft)!=='protected'})
if(unsupported){stop(unsupported,'Missing, alias or foreign prerequisite.','contract-unavailable');return}
const leaves=required.filter(id=>!by.get(id)![3].length)
if(!leaves.length||leaves.length>128){stop(target,'Select at most 128 atomic leaves.','contract-unavailable');return}
const nodes=required.map(id=>({id,deps:[...new Set([...by.get(id)![3],...by.get(id)![5]])]})),plan=dag.verifyDag(nodes)
if(!plan.ok){stop(target,'Invalid dependency order.','invalid-graph');return}
const parents=new Map(rows.flatMap(r=>r[3].map(child=>[child,r[0]] as const))),compoundGroups=new Set(required.filter(id=>{const row=by.get(id)!;return row[3].length>0&&row[5].length>0}))
const inheritedCompound=(id:string)=>{for(let p:string|undefined=id;p;p=parents.get(p))if(compoundGroups.has(p))return p;return null}
for(const id of compoundGroups)failures.set(id,{id,reason:'compound-operation',detail:'Group has prerequisites and children; inherited executable dependency verification is unavailable. Independent read-only leaf diagnoses may proceed.'})
if(compoundGroups.size)publish()
const order=plan.order.filter(id=>leaves.includes(id))
const operation=(id:string)=>{const ids=draft.records.find(r=>r.id===id)?.checks.filter(x=>x.startsWith('operation:')).map(x=>x.slice(10))??[];return ids.length===1?ids[0]:null}
const taskInputs=order.filter(id=>operation(id)===taskOp)
if(taskInputs.length>1){stop(target,'Select one task-input chain.','invalid-input');return}
if(!navigator.locks){stop(target,'Lock unavailable.');return}
await navigator.locks.request('ourstudio-branch-fix:'+await protocol.sha256(user.uid),{ifAvailable:true},async lock=>{
if(!lock){stop(target,'Owner Fix already active.');return}
let taskId:string|undefined
const resolveTask=async()=>{if(taskId)return taskId
const queue=await a.readOwnerAdminGraph(user);await pin()
for(const entry of queue.nodes){
if(!/^task-[a-f0-9-]{36}$/.test(entry.id)||entry.historical!==null||entry.status==='verified')continue
const prior=await planner.readOwnerTaskInputReceipt(queue,user.uid,entry.id,current)
if(prior&&(await intent.readGreetingCompletedLeaves(user,entry.id,current,signal)).length===3)continue
await pin();planner.resolveOwnerTaskInput(queue,entry.id,entry.id+'.1');taskId=entry.id;return taskId
}
throw Error('No unfinished task.')
}
const typedInput=async(id:string,op:string)=>{
if(op===lookupOp)return {schema:lookupOp,target:id}
if(op==='ourstudio.graph-atomic-inventory.v1'||op==='ourstudio.graph-closure-pin.v1')return {schema:op,leaf:id,root:target,revision:draft.revision,graphDigest};if(op==='ourstudio.graph-blocked-leaf-observation.v1')throw Error('Select the exact original blocked leaf and current admission reason.');if(op==='ourstudio.graph-blocker-classification.v1'||op==='ourstudio.neo-logical-leaf-identity.v1'||op==='ourstudio.neo-leaf-readiness.v1')throw Error('Exact prior observation or task-scoped typed input required.');const original=await resolveTask()
if(op===taskOp)return {schema:'ourstudio.owner-task-input-request.v1',taskId:original}
const step=Number(draft.records.find(r=>r.id===id)?.checks.find(x=>x.startsWith('greeting-step:'))?.slice(14))
if(![2,3,4].includes(step))throw Error('Greeting step unavailable.')
let inputLeaf=id
for(let i=step;i>=2;i--){const r=draft.records.find(x=>x.id===inputLeaf);if(!r||r.requires.length!==1)throw Error('Greeting prerequisites missing.');inputLeaf=r.requires[0]}
const v={schema:'ourstudio.owner-greeting-step.v1',leaf:id,step,taskId:original,inputLeaf}
if(!intent.validGreetingStepInput(v,draft))throw Error('Typed greeting binding unavailable.')
return v
}
const inspect=async(id:string,op:string,expected:unknown)=>{const input=op===lookupOp||logical.isGraphObservationOperation(op)?null:{taskId},saved=await run(user,id,input,current,signal,'check');return saved&&saved.receipt.revision===draft.revision&&saved.receipt.graphDigest===graphDigest&&saved.receipt.operationId===op&&/^[a-f0-9]{64}$/.test(saved.receipt.receiptDigest)&&JSON.stringify(saved.input)===JSON.stringify(expected)?saved:null}
const inputs=new Map<string,{op:string;value:unknown}>()
const block=(id:string,detail:string,reason:Issue['reason']='unverified-receipt')=>{failures.set(id,{id,detail,reason});publish();report('Leaf blocked '+id+' · '+detail)}
const queued=new Map<string,Promise<void>>(),waiters:Array<()=>void>=[];let active=0
const slot=async(f:()=>Promise<void>)=>{if(active>=4)await new Promise<void>(r=>waiters.push(r));else active++;try{await f()}finally{const next=waiters.shift();if(next)next();else active--}}
for(const id of order){const op=operation(id),deps=by.get(id)![5];queued.set(id,(async()=>{
if(op&&declared(id))await Promise.all(deps.map(d=>queued.get(d)))
await slot(async()=>{await pin()
if(!op||!declared(id)){try{await (await import('./graphOperationProjection')).observeUnboundGraphLeaf(draft,id,(leaf,input,mode)=>run(user,leaf,input,current,signal,mode,historyContext),pin,report,{graph,readSourceMain:()=>import('./ownerSourceCiClient').then(m=>m.readOwnerSourceMain(user,signal)),current,onReview:options.onBindingReview})}catch{await pin();report('Diagnosis unavailable for '+id)}block(id,'Atomic binding unavailable.','unbound-leaf');return}
const group=inheritedCompound(id);if(group){block(id,'Inherited compound group prerequisite not verified: '+group,'unverified-receipt');return}
if(deps.some(dep=>!verified.has(dep))){block(id,'Missing predecessor receipt.');return}
try{
if(isOriginalTaskBinding(op)||isDiagnosticBinding(op)||op==='ourstudio.clarification-existing-answer.v1'||op==='ourstudio.clarification-minimal-question.v1')throw Error('Exact explicit reviewed original-task, diagnostic or clarification observation input required. No automatic execution.');const value=await typedInput(id,op);inputs.set(id,{op,value});await pin()
let saved=await inspect(id,op,value)
if(!saved){report('Dojo assigned leaf '+id+' · '+op+'.');await run(user,id,value,current,signal,'run');await pin();saved=await inspect(id,op,value)}
if(!saved)throw Error('Exact receipt unavailable.')
if(op===taskOp){
const reply=(saved.output as {result?:{reply?:unknown}})?.result?.reply,tag='Verified exact operation '+op+' · '+saved.receipt.receiptDigest+'.'
if(typeof reply!=='string'||!taskId)throw Error('Original reply unavailable.')
const transcript=await import('./ownerDojoTranscript').then(m=>m.openOwnerDojoTranscript(user.uid,current,true))
try{
const delivered=(rows:Awaited<ReturnType<typeof transcript.load>>)=>intent.greetingDeliveryMatches(rows,tag,reply,taskId!,id)
let confirmed=delivered(await transcript.load());await pin()
if(!confirmed){
report('Verified branch task '+taskId+' · input '+id+' · target '+target+'.');report(tag);report(reply)
const deadline=performance.now()+4000
while(!confirmed&&performance.now()<deadline){await new Promise(resolve=>setTimeout(resolve,150));await pin();confirmed=delivered(await transcript.load())}
if(!confirmed)throw Error('Receipt verified; transcript pending. Fix resumes without rerunning workers.')
}else report('Reused task receipt '+saved.receipt.receiptDigest+'.')
}finally{transcript.close()}
}else report('Verified exact operation '+op+' · '+saved.receipt.receiptDigest+'.')
verified.add(id);proofs.set(id,saved.receipt.receiptDigest);publish();window.dispatchEvent(new Event('ourstudio-private-queue-changed'))
}catch(error){await pin();block(id,error instanceof Error?error.message.slice(0,500):'No verification.');return}
})
})())}
await Promise.all(queued.values())
for(const id of order){if(!verified.has(id))continue;const item=inputs.get(id)!;await pin();try{if(!await inspect(id,item.op,item.value)){verified.delete(id);proofs.delete(id);block(id,'Receipt recheck failed.')}}catch(error){await pin();verified.delete(id);proofs.delete(id);block(id,error instanceof Error?error.message.slice(0,500):'Current receipt unavailable.')}} 
await pin();const first=plan.order.find(id=>failures.has(id));if(first){const f=failures.get(first)!;stop(f.id,f.detail,f.reason);return}const issues=publish()
report(issues.length?'Closure blocked: '+gate.graphExecutionBlockers({...admission,issues})+'.':'Graph qualified: '+verified.size+' verified receipts. No release.')
});return
}
const complete=new Set<string>(),blocked=new Map<string,string>(),objective=(await import('./graphOperationBlocker')).sourceGroundingObjectiveBlocker;let ran=false;if(command.kind==='graph-operation-run'){if(!declared(target))throw Error('Exact authored leaf has no registered trusted operation.');const h=await import('./sourceStyleBinding'),history=draft.records.find(r=>r.id===target)?.checks.some(x=>x.startsWith('operation:')&&h.isHistoryTaskEffectOperation(x.slice(10)))===true;if(history&&(automatic||!candidateReady||!graph||!options.sourceSite))throw Error('Explicit reviewed source effect and audited protected source context required.');const result=await c.authoredGraphOperation(user,target,command.input,current,signal,'run',historyContext,options.readCurrentClarificationReview);if(!result||result.receipt.revision!==draft.revision)throw Error('Verified authored operation receipt unavailable.');const problem=objective(result.receipt.operationId,result.output);if(problem){blocked.set(target,problem);report('Observation receipt retained · '+problem)}else{complete.add(target);report('Verified exact operation '+result.receipt.operationId+' · '+result.receipt.receiptDigest+'.')}ran=true;const out=result.output as {result?:{reply?:unknown}};if(typeof out?.result?.reply==='string')report(out.result.reply);window.dispatchEvent(new Event('ourstudio-private-queue-changed'))}else{for(const issue of admission.issues){if(issue.reason!=='unbound-leaf'||!declared(issue.id))continue;try{const saved=await c.authoredGraphOperation(user,issue.id,null,current,signal,'check',historyContext,options.readCurrentClarificationReview);if(saved?.receipt.revision===draft.revision){const problem=objective(saved.receipt.operationId,saved.output);if(problem)blocked.set(issue.id,problem);else complete.add(issue.id)}}catch{checkCurrent()}}}
function checkCurrent(){if(!current()||signal.aborted)throw Error('Owner scope changed.')};checkCurrent();const fresh=await store.read();if(JSON.stringify(fresh)!==JSON.stringify(draft))throw Error('Graph changed during qualification.');const issues=admission.issues.filter(i=>!complete.has(i.id)).map(i=>blocked.has(i.id)?{...i,reason:'invalid-input' as const,detail:blocked.get(i.id)!}:i);window.dispatchEvent(new CustomEvent('ourstudio-graph-compile-issues',{detail:{owner:user.uid,revision:draft.revision,target,issues,requiredIds:admission.requiredIds}}));if(!ran)report(issues.length?'Executable graph qualification blocked: '+gate.graphExecutionBlockers({...admission,issues})+'. '+complete.size+' authored execution receipts verified.':'Selected closure has no unresolved compile issues; '+complete.size+' independently verified authored execution receipts retained. No source or release changed.');return
}finally{store.close()}}
}
if(command.kind==='graph-operation-list'||command.kind==='graph-operation-check'||command.kind==='graph-operation-help'||command.kind==='graph-operation-invalid'||command.kind==='graph-operation-run'||command.kind==='graph-operation-compile-source'||command.kind==='graph-operation-review-assembly'||command.kind==='graph-operation-confirm-assembly'||command.kind==='graph-operation-repair-source'){if((command.kind==='graph-operation-run'||command.kind==='graph-operation-compile-source'||command.kind==='graph-operation-review-assembly'||command.kind==='graph-operation-confirm-assembly'||command.kind==='graph-operation-repair-source')&&!candidateReady)throw Error('Protected source and encrypted owner archive must be ready.');return import('./dojoGraphOperationChat').then(m=>m.executeGraphOperationChat(command,user,graph,current,signal,report,options))}
if(!candidateReady)throw Error('Protected source and encrypted owner archive must be ready.')
if(command.kind==='invalid'){report('Use Synthesize component module: typed goal/importer, Create source module: JSON {path,content,importer:{id,code}}, or Compile source module: reviewed digest.');return}
if(!current()||signal.aborted)throw Error('Owner session unavailable.')
const archive=await openOwnerModuleCreationArchive(user.uid,current)
try{
if(command.kind==='prepare'||command.kind==='synthesize'){
if(!graph)throw Error('Audit source code first to load the exact importer graph.')
const artifact=command.kind==='synthesize'?await runNeoComponentModel(user.uid,graph,command.intent,current,signal,(id,role)=>report('Neo started the assigned '+role+' worker '+id+'.','Neo')):await runDojoModuleCreation(user.uid,graph,command.intent,current,signal,id=>report('Neo started the assigned module artifact worker '+id+'.','Neo'))
await archive.save(artifact)
if(current())report((artifact.synthesis?'Neo generated new TypeScript from your typed component goal. Three observed workers and an independent exact-source check verified the candidate.':'I prepared the new module and importer as one exact encrypted candidate. Two observed workers independently verified.')+' No source was published. Review '+artifact.candidate.creation.path+' and the original request, then, if the owner-local module compiler is enabled, send Compile source module: '+artifact.candidateDigest)
}else{
const record=await archive.read(command.digest);if(!record)throw Error('Exact reviewed owner-local module candidate unavailable.')
const graphBoundCheck=record.binding?await import('./graphBoundCompileAdmission').then(m=>m.openGraphBoundCompileAdmission(user.uid,record,graph,current,signal)):null
try{if(record.receipt){report('This exact candidate already has a saved compiler receipt: '+record.receipt.status+'. No new compile was requested.');return}
const receipt=await qualifyOwnerModuleCreation(user,record.candidate,command.digest,signal)
if(!current()||signal.aborted)throw Error('Owner scope changed.')
await graphBoundCheck?.verify();await archive.save({...record,receipt})
report(receipt.status==='clean'?'The exact new-module candidate passed the confined TypeScript check. Main and hosting are unchanged; this candidate has no publication capability.':'The new-module candidate has '+receipt.total+' compiler errors. No publication or source change occurred. '+receipt.diagnostics.map(d=>d.path+':'+d.line+' TS'+d.code).join('; '))
}finally{graphBoundCheck?.close()}
}
}finally{archive.close()}
}
