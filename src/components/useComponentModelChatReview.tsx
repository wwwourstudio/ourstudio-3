import type {CandidateDiagnosticSelection} from '../sourceCandidateDiagnostic'
import {useMixedSourceChatReview} from './useMixedSourceChatReview'
import {CANDIDATE_REPAIR_TARGET} from '../candidateRepairOperationDescriptor'
import type {StoredLeafCandidate} from '../ownerDojoTranscript'
import {SourceAssemblyReviewCard} from './SourceAssemblyReviewCard'
import {SOURCE_ASSEMBLY_TARGET} from '../sourceAssemblyOperationDescriptor'
import {DIAGNOSTIC_REPAIR_TARGET} from '../diagnosticRepairOperationDescriptor'
import {useEffect,useRef,useState,type RefObject,type Dispatch,type SetStateAction} from 'react'
import type {User} from 'firebase/auth'
import {auth} from '../firebase'
import {parseModuleOrGraphOperationCommand} from '../sourceModuleCreation'
import type {SourceModuleGraph} from '../sourceModuleGraph'
import type {ComponentModelReviewBinding} from '../componentModelReview'
import type {Row} from './AdminDojoPresentation'
import {ComponentModelReviewCard} from './ComponentModelReviewCard'
import {SourceLeafReviewCard} from './SourceLeafReviewCard'
import {graphOperationFor,type GraphOperationRequest} from '../graphOperationCatalog'
import type {GraphOperationChatOptions} from '../dojoGraphOperationChat'
import type {SourceLeafEvent} from '../runDojoSourceLeafPlan'
import type {LeafCandidate,LeafCompileReceipt} from '../dojoSourceLeafPlan'
import {exactClarificationTask,type SourceLeafDraft} from '../sourceLeafReview'
import {SOURCE_LEAF_OPERATION_TARGET} from '../sourceLeafOperationDescriptor'

type Command=NonNullable<ReturnType<typeof parseModuleOrGraphOperationCommand>>
type Context={ownerQueue?:import('../server/adminWorkQueue').QueueView|null;user?:User;revision?:number;graph:SourceModuleGraph|null;ready:boolean;busy:boolean;candidateReady:boolean;mounted:RefObject<boolean>;controller:RefObject<AbortController|null>;setBusy:(value:boolean)=>void;append:(row:Row)=>void;clearInput:()=>void;setPendingQuestion:(value:string)=>void;sourceSite?:GraphOperationChatOptions['sourceSite'];onInspectSourceLeaf?:(id:string,diagnostic?:CandidateDiagnosticSelection)=>boolean;setLeafEvents:Dispatch<SetStateAction<SourceLeafEvent[]>>;setLeafRunning:(value:boolean)=>void;setLeafCandidate:(value:LeafCandidate|null)=>void;setLeafBefore:(value:Record<string,string>)=>void;setLeafCompile:(value:LeafCompileReceipt|null)=>void}
const scope=(ctx:Context)=>ctx.user&&Number.isSafeInteger(ctx.revision)?JSON.stringify([ctx.user.uid,ctx.revision]):''
const authorized=(ctx:Context)=>Boolean(ctx.mounted.current&&ctx.user&&auth.currentUser===ctx.user&&ctx.user.emailVerified)
const matches=(ctx:Context,binding:ComponentModelReviewBinding)=>scope(ctx)===binding.scopeKey&&ctx.graph?.revision===binding.sourceRevision&&ctx.graph?.tree===binding.sourceTree

/** Review state never enters the encrypted transcript or survives owner change.
 * Only the existing exact graph dispatch receives the confirmed typed request. */
export function useComponentModelChatReview(context:Context,declareBinding?:import('../naturalGraphPlannerChat').OwnerMatrixGraphCallback,readTrustedBaselineDiagnostic?:GraphOperationChatOptions['readTrustedBaselineDiagnostic']){
 const mixed=useMixedSourceChatReview(context)
 const registrationReviews=useRef(new Map<string,{user:User;review:import('../graphExecutionAdmission').BindingRegistrationReview}>())
 const latest=useRef(context);latest.current=context
 const [pending,setPending]=useState<{id:number;prompt:string;user:User;lane:'component-model'|'source-leaf-replacement'|'source-assembly'}|null>(null),[assemblyResult,setAssemblyResult]=useState<{id:number;record:StoredLeafCandidate}|null>(null),next=useRef(0),running=useRef(false)
 const pendingRef=useRef(pending);pendingRef.current=pending
 const activeSourceReview=useRef<{id:number;draft:SourceLeafDraft;scopeKey:string;graph:SourceModuleGraph|null}|null>(null)
 useEffect(()=>{setPending(old=>old?.user===context.user?old:null);setAssemblyResult(null);registrationReviews.current.clear()},[context.user])
 const rememberRegistration=(user:User,review:import('../graphExecutionAdmission').BindingRegistrationReview)=>{const map=registrationReviews.current;map.set(review.reviewDigest,{user,review});while(map.size>8)map.delete(map.keys().next().value!);if(review.declaration)latest.current.append({question:'',reply:'Confirm graph binding: '+review.reviewDigest,nodes:[]})}
 async function dispatchModuleCommand(command:Command,question:string,binding?:ComponentModelReviewBinding,onResult?:(saved:StoredLeafCandidate)=>void){
  const ctx=latest.current,user=ctx.user
  if(!user||!authorized(ctx)||!ctx.ready||ctx.busy||running.current||binding&&(!ctx.candidateReady||!matches(ctx,binding)))return false
  running.current=true;ctx.clearInput();ctx.setPendingQuestion(question)
  const c=new AbortController();ctx.controller.current=c;ctx.setBusy(true)
  const current=()=>authorized(latest.current)&&latest.current.user===user&&!c.signal.aborted&&(!binding||matches(latest.current,binding)&&latest.current.candidateReady)
  const report=(reply:string,speaker?:string)=>{if(current())latest.current.append({question:'',reply,speaker,nodes:[]})}
  ctx.append({question,reply:'Checking the requested operation. Any code changes stay candidate-only.',nodes:[]})
  const replacement=command.kind==='graph-operation-run'&&(command.leaf===SOURCE_LEAF_OPERATION_TARGET||command.leaf===DIAGNOSTIC_REPAIR_TARGET),sourceCompile=command.kind==='graph-operation-compile-source'||command.kind==='graph-operation-confirm-assembly'||command.kind==='graph-operation-repair-source'||command.kind==='graph-operation-run'&&command.leaf===CANDIDATE_REPAIR_TARGET
  if(sourceCompile)ctx.setLeafRunning(true)
  if(replacement){ctx.setLeafEvents([]);ctx.setLeafRunning(true);ctx.setLeafCandidate(null);ctx.setLeafBefore({});ctx.setLeafCompile(null)}
  try{await import('../dojoModuleCreationChat').then(m=>m.executeModuleCreationChat(command,user,ctx.graph,current,c.signal,report,ctx.candidateReady,{readCurrentClarificationReview,expectedMatrixRevision:binding||command.kind==='graph-operation-review-assembly'||command.kind==='graph-operation-confirm-assembly'?ctx.revision:undefined,sourceSite:ctx.sourceSite,readTrustedBaselineDiagnostic,onBindingReview:review=>{if(current())rememberRegistration(user,review)},onLeafEvent:event=>{if(current()){latest.current.setLeafEvents(old=>[...old,event]);latest.current.append({question:'',speaker:event.speaker,reply:event.message,trace:event,nodes:[]})}},onLeafCandidate:saved=>{if(current()){latest.current.setLeafCandidate(saved.candidate);latest.current.setLeafBefore(saved.before);latest.current.setLeafCompile(saved.receipt??null);onResult?.(saved)}}}))}
  catch(error){report(error instanceof Error?error.message:'Module candidate unavailable.')}
  finally{running.current=false;if(ctx.mounted.current&&ctx.controller.current===c){ctx.setBusy(false);if(replacement||sourceCompile)ctx.setLeafRunning(false)}}
  return true
 }
 async function dispatchBindingReview(question:string,target?:string,digest?:string){
  const ctx=latest.current,user=ctx.user
  if(!user||!authorized(ctx)||!ctx.ready||ctx.busy||running.current||!ctx.graph){ctx.clearInput();ctx.append({question,reply:'Audit exact source in current Super Admin before reviewing a graph binding. No operation assigned.',nodes:[]});return true}
  const prior=digest?registrationReviews.current.get(digest):undefined
  if(digest&&(!prior||prior.user!==user||!declareBinding)){ctx.clearInput();ctx.append({question,reply:'Current exact binding review unavailable. Review that graph leaf again. No graph changed.',nodes:[]});return true}
  running.current=true;ctx.clearInput();ctx.setPendingQuestion(question);const c=new AbortController();ctx.controller.current=c;ctx.setBusy(true)
  const current=()=>authorized(latest.current)&&latest.current.user===user&&!c.signal.aborted&&latest.current.graph?.revision===ctx.graph!.revision&&latest.current.graph?.tree===ctx.graph!.tree
  const report=(reply:string,speaker?:string)=>{if(current())latest.current.append({question:'',reply,speaker,nodes:[]})}
  ctx.append({question,reply:digest?'Verifying the exact reviewed graph binding before declaration.':'Reading the exact dependency and qualified operation contracts. No graph or source change requested.',nodes:[]})
  try{const m=await import('../graphExecutionAdmission'),result=await m.ownerBindingRegistrationChat({user,graph:ctx.graph,sourceSite:ctx.sourceSite,readTrustedBaselineDiagnostic,target,review:prior?.review,confirmedDigest:digest,current,signal:c.signal,report,declare:declareBinding});if(current()&&result.kind==='review'&&result.review)rememberRegistration(user,result.review);if(result.kind==='saved'&&digest)registrationReviews.current.delete(digest)}
  catch(error){report(error instanceof Error?error.message:'Binding review or declaration unavailable.')}
  finally{running.current=false;if(ctx.mounted.current&&ctx.controller.current===c)ctx.setBusy(false)}
  return true
 }
 function handle(command:Command,question:string){
  const ctx=latest.current
  if(command.kind==='graph-operation-help'){
   const descriptor=graphOperationFor(command.leaf??'design-26')
   if(!descriptor||descriptor.lane!=='component-model'&&descriptor.lane!=='source-leaf-replacement'&&descriptor.lane!=='source-assembly'||!ctx.user||!authorized(ctx)||!ctx.ready||ctx.busy||running.current)return dispatchModuleCommand(command,question)
   ctx.clearInput();setAssemblyResult(null);setPending({id:++next.current,prompt:command.request,user:ctx.user,lane:descriptor.lane})
   ctx.append({question,reply:descriptor.lane==='source-assembly'?'Choose the verified source candidates to combine. I will check their current scope and exact ranges before you confirm.':descriptor.lane==='source-leaf-replacement'?'Choose the exact source range and enter its complete replacement below. Review it before confirming. Nothing has changed.':'I can prepare the typed component data. Fill in and review the details below, then confirm if they are right. No source has changed.',nodes:[]})
   return
  }
  return dispatchModuleCommand(command,question)
 }
 const review=(onAudit:()=>void)=>{
  if(mixed.active)return mixed.review(onAudit)
  if(!pending||context.user!==pending.user)return null
  if(pending.lane==='source-assembly'){const ctx=context,key=JSON.stringify([scope(ctx),ctx.graph?.revision??'',ctx.graph?.tree??'']),current=()=>{const live=latest.current;return authorized(live)&&live.user===pending.user&&live.ready&&live.candidateReady&&!live.busy&&!running.current&&JSON.stringify([scope(live),live.graph?.revision??'',live.graph?.tree??''])===key};return <SourceAssemblyReviewCard key={pending.id} scopeKey={key} audited={Boolean(ctx.graph)} active={ctx.ready&&ctx.candidateReady&&Boolean(scope(ctx))&&authorized(ctx)&&Boolean(ctx.sourceSite)} busy={ctx.busy} current={current} load={async signal=>{if(!ctx.user||!ctx.sourceSite||!ctx.graph||ctx.revision===undefined)throw Error('Audit exact source first.');return import('../sourceAssemblyReviewInventory').then(m=>m.listSourceAssemblyChoices(ctx.user!,ctx.sourceSite!,ctx.graph!,ctx.revision!,current,signal))}} preview={async(input,signal)=>{if(!ctx.user||!ctx.sourceSite||!ctx.graph)throw Error('Audit exact source first.');return import('../dojoSourceAssemblyChat').then(m=>m.executeSourceAssemblyChat({leaf:SOURCE_ASSEMBLY_TARGET,input},ctx.user!,ctx.sourceSite!,ctx.graph!,current,signal,ctx.revision))}} prepared={assemblyResult?.id===pending.id?assemblyResult.record:undefined} onConfirm={async(input,reviewDigest)=>{if(!current())return false;let saved=false;await dispatchModuleCommand({kind:'graph-operation-confirm-assembly',input,reviewDigest},'Confirm exact source assembly',undefined,r=>{saved=true;setAssemblyResult({id:pending.id,record:r})});return saved}} onCompile={async digest=>{if(!current())return false;let saved=false;await dispatchModuleCommand({kind:'graph-operation-compile-source',digest},'Compile exact assembly',undefined,r=>{saved=true;setAssemblyResult({id:pending.id,record:r})});return saved}} onRepair={async digest=>{if(!current())return false;let saved=false;await dispatchModuleCommand({kind:'graph-operation-repair-source',digest},'Fix exact candidate import',undefined,r=>{saved=true;setAssemblyResult({id:pending.id,record:r})});return saved}} onCancel={()=>{setPending(null);if(assemblyResult?.id!==pending.id)ctx.append({question:'',reply:'Source assembly review cancelled. No operation was requested.',nodes:[]});setAssemblyResult(null)}} onAudit={onAudit}/> }
  const replacement=pending.lane==='source-leaf-replacement',current=()=>authorized(latest.current)&&latest.current.ready&&latest.current.candidateReady&&!latest.current.busy&&!running.current
  const onConfirm=(request:Extract<GraphOperationRequest,{kind:'graph-operation-run'}>,binding:ComponentModelReviewBinding)=>{const ctx=latest.current;if(!current()||!matches(ctx,binding)||ctx.user!==pending.user||graphOperationFor(request.leaf)?.lane!==pending.lane)return false;void dispatchModuleCommand(request,replacement?'Confirm source leaf replacement':'Confirm component view model',binding);setPending(null);return true}
  const props={request:pending.prompt,scopeKey:scope(context),graph:context.graph,active:context.ready&&context.candidateReady&&Boolean(scope(context))&&authorized(context),busy:context.busy,current,onAudit,onConfirm,onCancel:()=>{setPending(null);latest.current.append({question:'',reply:replacement?'Source replacement review cancelled. No operation was requested.':'Component data review cancelled. No operation was requested.',nodes:[]})}}
  return replacement?<SourceLeafReviewCard key={pending.id} {...props} onDraft={draft=>{if(draft)activeSourceReview.current={id:pending.id,draft,scopeKey:scope(context),graph:context.graph};else if(activeSourceReview.current?.id===pending.id)activeSourceReview.current=null}} onEvidence={async(draft,decision)=>{const live=latest.current;if(!current()||pendingRef.current?.id!==pending.id||live.user!==pending.user||!live.graph)throw Error('Protected review changed.');const graph=live.graph,scopeKey=scope(live),m=await import('../ownerMixedSourceArchive'),taskId=exactClarificationTask(live.ownerQueue,pending.prompt);if(!taskId)return;await m.retainSourceClarificationReview({user:pending.user,taskId,prompt:pending.prompt,graph,draft,scopeKey,decision,current:()=>current()&&pendingRef.current?.id===pending.id&&latest.current.user===pending.user&&scope(latest.current)===scopeKey&&latest.current.graph===graph})}} onInspect={context.onInspectSourceLeaf?id=>current()&&Boolean(latest.current.onInspectSourceLeaf?.(id)):undefined}/>:<ComponentModelReviewCard key={pending.id} {...props}/>
 }
 const route=(text:string,question:string)=>{const binding=text.trim().match(/^review graph binding:?\s+([A-Za-z0-9_:-]{1,128})$/i),confirm=text.trim().match(/^confirm graph binding:\s*([a-f0-9]{64})$/i);if(binding||confirm){mixed.close();setPending(null);return dispatchBindingReview(question,binding?.[1],confirm?.[1].toLowerCase())}const mixedResult=mixed.route(text,question);if(mixedResult){setPending(null);return mixedResult}if(/^fix[.!]?$/i.test(text.trim())&&pending?.lane==='source-assembly'&&assemblyResult?.id===pending.id&&assemblyResult.record.receipt?.candidateRepair&&!assemblyResult.record.candidateRepairLink){const digest=assemblyResult.record.receipt.candidateDigest;return dispatchModuleCommand({kind:'graph-operation-repair-source',digest},question,undefined,r=>setAssemblyResult({id:pending.id,record:r}))}const command=latest.current.user?parseModuleOrGraphOperationCommand(text):null;if(command)mixed.close();return command?Promise.resolve(handle(command,question)):null}
 const readCurrentClarificationReview=async(taskId:string,signal:AbortSignal)=>{const ctx=latest.current,p=pendingRef.current,a=activeSourceReview.current;if(signal.aborted||!authorized(ctx)||!ctx.ready||!ctx.candidateReady||!ctx.graph||!p||p.lane!=='source-leaf-replacement'||p.user!==ctx.user||!a||a.id!==p.id||a.scopeKey!==scope(ctx)||a.graph!==ctx.graph||exactClarificationTask(ctx.ownerQueue,p.prompt)!==taskId)return null;const {readOwnerAdminGraph}=await import('../firebaseOwnerAdminGraph'),queue=await readOwnerAdminGraph(p.user);if(signal.aborted||!authorized(latest.current)||pendingRef.current!==p||activeSourceReview.current!==a||latest.current.graph!==ctx.graph||scope(latest.current)!==a.scopeKey||exactClarificationTask(queue,p.prompt)!==taskId)return null;return {taskId,scopeKey:scope(ctx),graph:ctx.graph,draft:{...a.draft}}}
 return {route,review,readCurrentClarificationReview}
}
