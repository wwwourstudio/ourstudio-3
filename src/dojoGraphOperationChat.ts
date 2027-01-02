import {OWNER_REVOCATION_TARGET} from './ownerRevocationContract'
import {CANDIDATE_REPAIR_TARGET,validCandidateRepairIntent} from './candidateRepairOperationDescriptor'
import {SOURCE_ASSEMBLY_TARGET} from './sourceAssemblyOperationDescriptor'
import {DIAGNOSTIC_REPAIR_TARGET} from './diagnosticRepairOperationDescriptor'
import type {Site} from './builderData'
import type {SourceLeafEvent} from './runDojoSourceLeafPlan'
import type {StoredLeafCandidate} from './ownerDojoTranscript'
import {SOURCE_LEAF_OPERATION_TARGET} from './sourceLeafOperationDescriptor'
import type {User} from 'firebase/auth'
import type {SourceModuleGraph} from './sourceModuleGraph'
import {graphOperationListMessage,graphOperationHelpMessage,type GraphOperationRequest} from './graphOperationCatalog'
import {checkOwnerAdminGraphAccess} from './firebaseOwnerAdminGraph'
import {openMatrixDraftStore} from './matrixGraphDraftStore'
import {openOwnerModuleCreationArchive} from './ownerModuleCreationArchive'
import {runGraphBoundOperation} from './runGraphBoundOperation'
export type GraphOperationChatOptions={sourceSite?:Site;expectedMatrixRevision?:number;onLeafEvent?:(event:SourceLeafEvent)=>void;onLeafCandidate?:(record:StoredLeafCandidate)=>void;onBindingReview?:(review:import('./graphExecutionAdmission').BindingRegistrationReview)=>void;readTrustedBaselineDiagnostic?:(signal:AbortSignal)=>Promise<import('./ownerSourceDiagnostics').OwnerSourceDiagnostics>;readCurrentClarificationReview?:import('./sourceLeafReview').SourceClarificationReviewReader}
export async function executeGraphOperationChat(command:GraphOperationRequest,user:User,graph:SourceModuleGraph|null,current:()=>boolean,signal:AbortSignal,report:(message:string,speaker?:string)=>void,options:GraphOperationChatOptions={}){
 if(command.kind==='graph-operation-invalid'){report('Use Run graph operation: {"leaf":"exact graph ID","input":{...}} or Show graph operations. No worker assigned.');return}
 if(!current()||signal.aborted||!await checkOwnerAdminGraphAccess(user)||!current())throw Error('Super Admin scope unavailable.')
 // A candidate compile result belongs to this exact run, never the reusable architecture.
 const projectCompile=(leaf:string,revision:number,digest:string,detail?:string)=>{if(current()&&!signal.aborted)window.dispatchEvent(new CustomEvent('ourstudio-graph-compile-issues',{detail:{owner:user.uid,revision,target:'graph-candidate:'+digest,issues:detail?[{id:leaf,reason:'unverified-receipt',detail}]:[],requiredIds:[]}}))}
 const compileDetail=(receipt:{status:'clean'|'diagnostics';total:number;diagnostics:{path:string;line:number;column:number;code:number}[];productionBuild?:import('./dojoSourceLeafPlan').CandidateProductionBuild})=>receipt.status==='clean'?receipt.productionBuild?.status==='failed'?'Exact candidate passed TypeScript noEmit, but production Vite build failed (exit '+receipt.productionBuild.exitCode+'). Release remains blocked.':undefined:'Exact candidate compile blocked: '+receipt.total+' errors. '+receipt.diagnostics.slice(0,3).map(d=>d.path+':'+d.line+':'+d.column+' TS'+d.code).join('; ')

 if(command.kind==='graph-operation-list'){report(graphOperationListMessage());return}
 if(command.kind==='graph-operation-help'){report(graphOperationHelpMessage(command.request,command.leaf));return}
 if(command.kind==='graph-operation-check'){const store=await openMatrixDraftStore(user.uid,current,true);try{const draft=await store.read(),[m,p]=await Promise.all([import('./graphExecutionAdmission'),import('./graphOperationDagPlan')]),historyEffects=graph&&options.sourceSite?{sourceSite:options.sourceSite,graph,onLeafEvent:options.onLeafEvent,onLeafCandidate:options.onLeafCandidate}:undefined;const result=await p.inspectAuthoredGraphQualification({user,draft,target:command.target,current,signal,readDraft:store.read,historyEffects,readCurrentClarificationReview:options.readCurrentClarificationReview});if(current()&&!signal.aborted)window.dispatchEvent(new CustomEvent('ourstudio-graph-compile-issues',{detail:{owner:user.uid,revision:draft.revision,target:command.target,issues:result.issues,requiredIds:result.requiredIds}}));report(result.issues.length?'Executable graph qualification blocked: '+m.graphExecutionBlockers(result)+'. '+result.boundIds.length+' registered authored bindings; '+result.verifiedIds.length+' independently verified current execution receipts. No worker or compiler requested.':'Selected closure has no unresolved qualification issues; '+result.verifiedIds.length+' independently verified authored execution receipts retained. No source or release changed.');return}finally{store.close()}}
 if(command.kind==='graph-operation-review-assembly'||command.kind==='graph-operation-confirm-assembly'||command.kind==='graph-operation-run'&&command.leaf===SOURCE_ASSEMBLY_TARGET){if(!options.sourceSite||!graph)throw Error('Audit source code first to load the exact protected source graph.');const m=await import('./dojoSourceAssemblyChat'),reviewDigest=command.kind==='graph-operation-confirm-assembly'?command.reviewDigest:undefined,record=await m.executeSourceAssemblyChat({leaf:SOURCE_ASSEMBLY_TARGET,input:command.input},user,options.sourceSite,graph,current,signal,options.expectedMatrixRevision,options.onLeafCandidate,reviewDigest);report(reviewDigest?m.sourceAssemblyChatMessage(record):m.sourceAssemblyReviewMessage(record));return}
 if(command.kind==='graph-operation-repair-source'||command.kind==='graph-operation-run'&&command.leaf===CANDIDATE_REPAIR_TARGET){const digest=command.kind==='graph-operation-repair-source'?command.digest:validCandidateRepairIntent(command.input)?command.input.failedCandidateDigest:null;if(!digest)throw Error('Exact failed candidate digest required.');if(!options.sourceSite||!graph)throw Error('Audit source code first to load exact protected source graph.');const m=await import('./dojoCandidateImportRepairChat'),r=await m.executeCandidateImportRepairChat(digest,user,options.sourceSite,graph,current,signal,options);report(m.candidateImportRepairMessage(r));return}
 if(command.kind==='graph-operation-compile-source'){if(!options.sourceSite||!graph)throw Error('Audit source code first to load the exact protected source graph.');const m=await import('./dojoGraphBoundSourceCompileChat'),saved=await m.executeGraphBoundSourceCompileChat(command.digest,user,options.sourceSite,graph,current,signal,options.onLeafCandidate);if(saved.binding&&saved.receipt)projectCompile(saved.binding.leaf,saved.binding.matrixRevision,saved.binding.candidateDigest,compileDetail(saved.receipt));report(saved.receipt?.status==='clean'?(compileDetail(saved.receipt)??('Exact graph-bound source candidate passed confined whole-project TypeScript noEmit. '+(saved.receipt.productionBuild?.status==='verified'?'Exact confined production Vite build passed. ':'Production build not yet qualified. ')+'Main and public release are unchanged.')):'Exact candidate compiler diagnostics remain; release blocked. Main unchanged.'+(saved.receipt?.candidateRepair&&!saved.candidateRepairLink?' A uniquely qualified candidate-local import repair is available. Fix source candidate: '+saved.receipt.candidateDigest:''));return}
 if(command.leaf===DIAGNOSTIC_REPAIR_TARGET){if(!options.sourceSite)throw Error('Protected source context unavailable.');const m=await import('./dojoDiagnosticRepairChat'),saved=await m.executeDiagnosticRepairChat(command,user,options.sourceSite,current,signal,options);report(m.diagnosticRepairChatMessage(saved));return}
 if(command.kind==='graph-operation-run'&&command.leaf===OWNER_REVOCATION_TARGET){const store=await openMatrixDraftStore(user.uid,current,true);try{const [m,client]=await Promise.all([import('./runGraphBoundOwnerRevocation'),import('./ownerSourceCiClient')]);const receipt=await m.runGraphBoundOwnerRevocation(command.input,{owner:user.uid,current,signal,readDraft:store.read,expectedMatrixRevision:options.expectedMatrixRevision,check:request=>client.observeOwnerRevocation(user,request,signal)});if(current()&&!signal.aborted)report('Current owner revocation was checked by the independently re-read Firebase authority at this moment. Receipt '+receipt.receiptDigest+'. No authorization grant, Neo worker, source change, compile or publication occurred.');return}finally{store.close()}}
 if(!graph)throw Error('Audit source code first to load the exact protected importer graph.')
 if(command.leaf===SOURCE_LEAF_OPERATION_TARGET){
  if(!options.sourceSite)throw Error('Protected source context unavailable. Audit source code first.')
  const store=await openMatrixDraftStore(user.uid,current,true)
  let archive:Awaited<ReturnType<typeof import('./ownerDojoTranscript')['openOwnerDojoTranscript']>>|undefined
  try{
   const m=await import('./runGraphBoundSourceLeafOperation'),guard=await import('./graphExecutionAdmission')
   const opened=await import('./ownerDojoTranscript').then(a=>a.openOwnerDojoTranscript(user.uid,current));archive=opened
   const saved=await m.runGraphBoundSourceLeafOperation(command,{owner:user.uid,site:options.sourceSite,graph,readDraft:store.read,archive:opened,current,signal,expectedMatrixRevision:options.expectedMatrixRevision,admit:guard.admitGraphExecutionClosure,onEvent:event=>{if(current())options.onLeafEvent?.(event)}})
   if(!saved.binding||!current()||signal.aborted)throw Error('Exact source replacement receipt unavailable.')
   options.onLeafCandidate?.(saved)
   const binding=saved.binding
   report('Neo verified and saved the exact source candidate '+binding.candidateDigest+'. Its '+binding.rollups.length+' ancestor receipt steps are candidate-only. Checking the exact candidate now; no publication.','Neo')
   try{
    const [compiler,port]=await Promise.all([import('./graphBoundSourceCompileAdmission'),import('./ownerSourceCiClient')])
    const compiled=await compiler.compileGraphBoundSourceCandidate(binding.candidateDigest,{owner:user.uid,site:options.sourceSite,graph,current,signal,readDraft:store.read,archive:opened,admit:guard.admitGraphExecutionClosure,qualify:(c,s)=>port.qualifyOwnerSourceLeaves(user,c,s)})
    if(!current()||signal.aborted||!compiled.receipt)throw Error('Exact compiler receipt unavailable.')
    options.onLeafCandidate?.(compiled);const detail=compileDetail(compiled.receipt);projectCompile(binding.leaf,binding.matrixRevision,binding.candidateDigest,detail)
    report(detail??('Exact source candidate passed confined whole-project TypeScript noEmit. '+(compiled.receipt.productionBuild?.status==='verified'?'Exact confined production Vite build also passed; artifact digest '+compiled.receipt.productionBuild.artifactDigest+'. ':'Production build not yet qualified. ')+'Encrypted compiler receipt reverified; parent architecture and release remain unqualified.'),'Compiler')
   }catch(error){if(!current()||signal.aborted)throw error;const detail='Exact compiler receipt unavailable; candidate remains blocked. Review candidate '+binding.candidateDigest+'.';projectCompile(binding.leaf,binding.matrixRevision,binding.candidateDigest,detail);report(detail+' '+(error instanceof Error?error.message:'Compiler unavailable.'),'Compiler')}
   return
  }finally{archive?.close();store.close()}
 }

 const store=await openMatrixDraftStore(user.uid,current);let archive:Awaited<ReturnType<typeof openOwnerModuleCreationArchive>>|undefined
 try{archive=await openOwnerModuleCreationArchive(user.uid,current)
  const saved=await runGraphBoundOperation(command,{owner:user.uid,graph,readDraft:store.read,archive,current,signal,expectedMatrixRevision:options.expectedMatrixRevision,onDispatch:(id,role)=>report('Dispatched scoped '+role+' request '+id+'. Awaiting verified evidence.','Neo')})
  if(!saved.binding)throw Error('Graph operation receipt unavailable.')
  const b=saved.binding;report('Neo independently verified and saved candidate '+saved.candidateDigest+' with '+b.workerReceipts.length+' worker receipts and '+b.rollups.length+' candidate-only ancestor steps. Checking this exact candidate; no publication.','Neo')
  try{
   const [admission,port,contract]=await Promise.all([import('./graphBoundCompileAdmission'),import('./ownerSourceCiClient'),import('./sourceModuleCreation')])
   const check=await admission.openGraphBoundCompileAdmission(user.uid,saved,graph,current,signal)
   try{
    const receipt=saved.receipt??await port.qualifyOwnerModuleCreation(user,saved.candidate,saved.candidateDigest,signal)
    if(!current()||signal.aborted||!contract.validNewModuleReceipt(receipt,saved.candidate,saved.candidateDigest))throw Error('Exact module compiler receipt unavailable.')
    await check.verify();if(!saved.receipt)await archive.save({...saved,receipt})
    const reread=await archive.read(saved.candidateDigest);await check.verify()
    if(!reread?.receipt||JSON.stringify(reread.receipt)!==JSON.stringify(receipt)||reread.binding?.receiptDigest!==b.receiptDigest)throw Error('Exact module compiler checkpoint differs.')
    const detail=compileDetail(receipt);projectCompile(b.leaf,b.matrixRevision,b.candidateDigest,detail);report(detail??'Exact new-module candidate passed confined whole-project TypeScript noEmit. Encrypted compiler receipt reverified; parent architecture and release remain unqualified.','Compiler')
   }finally{check.close()}
  }catch(error){if(!current()||signal.aborted)throw error;const detail='Exact module compiler receipt unavailable; candidate remains blocked. Review candidate '+b.candidateDigest+'.';projectCompile(b.leaf,b.matrixRevision,b.candidateDigest,detail);report(detail+' '+(error instanceof Error?error.message:'Compiler unavailable.'),'Compiler')}

 }finally{archive?.close();store.close()}
}
