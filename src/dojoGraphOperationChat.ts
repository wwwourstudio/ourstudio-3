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
export type GraphOperationChatOptions={sourceSite?:Site;expectedMatrixRevision?:number;onLeafEvent?:(event:SourceLeafEvent)=>void;onLeafCandidate?:(record:StoredLeafCandidate)=>void}
export async function executeGraphOperationChat(command:GraphOperationRequest,user:User,graph:SourceModuleGraph|null,current:()=>boolean,signal:AbortSignal,report:(message:string,speaker?:string)=>void,options:GraphOperationChatOptions={}){
 if(command.kind==='graph-operation-invalid'){report('Use Run graph operation: {"leaf":"exact graph ID","input":{...}} or Show graph operations. No worker assigned.');return}
 if(!current()||signal.aborted||!await checkOwnerAdminGraphAccess(user)||!current())throw Error('Super Admin scope unavailable.')
 if(command.kind==='graph-operation-list'){report(graphOperationListMessage());return}
 if(command.kind==='graph-operation-help'){report(graphOperationHelpMessage(command.request,command.leaf));return}
 if(command.kind==='graph-operation-check'){const store=await openMatrixDraftStore(user.uid,current,true);try{const draft=await store.read(),m=await import('./graphExecutionAdmission');if(!current()||signal.aborted)throw Error('Owner scope changed.');const admission=m.admitGraphExecutionClosure(draft,command.target,new Map());report('Executable graph qualification requires exact typed input and verified receipts. '+(admission.admitted?'No worker or compiler was requested.':'Blocked: '+m.graphExecutionBlockers(admission))+'. Structural graph records remain available. No source or release changed.');return}finally{store.close()}}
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
   report('Neo verified one exact source replacement and saved it in the encrypted owner archive. Leaf '+saved.binding.leaf+'; candidate '+saved.binding.candidateDigest+'; receipt '+saved.binding.receiptDigest+'. Verified candidate receipt rollup across '+saved.binding.rollups.length+' ancestor steps; no branch compiled. Compilation and publication remain pending. No source changed.')
   return
  }finally{archive?.close();store.close()}
 }

 const store=await openMatrixDraftStore(user.uid,current);let archive:Awaited<ReturnType<typeof openOwnerModuleCreationArchive>>|undefined
 try{archive=await openOwnerModuleCreationArchive(user.uid,current)
  const saved=await runGraphBoundOperation(command,{owner:user.uid,graph,readDraft:store.read,archive,current,signal,expectedMatrixRevision:options.expectedMatrixRevision,onDispatch:(id,role)=>report('Dispatched scoped '+role+' request '+id+'. Awaiting verified evidence.','Neo')})
  if(!saved.binding)throw Error('Graph operation receipt unavailable.')
  const b=saved.binding;report('Neo verified and saved the exact candidate for '+b.leaf+' in the encrypted owner archive. '+b.workerReceipts.length+' independently checked worker results. Receipt '+b.receiptDigest+'. Verified receipt rollup saved for '+b.rollups.length+' ancestor steps; no graph branch is marked compiled. Candidate '+saved.candidateDigest+'. Compilation and publication remain pending. If the owner-local module compiler is enabled, review then send Compile source module: '+saved.candidateDigest)
 }finally{archive?.close();store.close()}
}
