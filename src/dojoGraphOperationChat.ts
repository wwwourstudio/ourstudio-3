import type {User} from 'firebase/auth'
import type {SourceModuleGraph} from './sourceModuleGraph'
import {graphOperationListMessage,graphOperationHelpMessage,type GraphOperationRequest} from './graphOperationCatalog'
import {checkOwnerAdminGraphAccess} from './firebaseOwnerAdminGraph'
import {openMatrixDraftStore} from './matrixGraphDraftStore'
import {openOwnerModuleCreationArchive} from './ownerModuleCreationArchive'
import {runGraphBoundOperation} from './runGraphBoundOperation'
export async function executeGraphOperationChat(command:GraphOperationRequest,user:User,graph:SourceModuleGraph|null,current:()=>boolean,signal:AbortSignal,report:(message:string,speaker?:string)=>void){
 if(command.kind==='graph-operation-invalid'){report('Use Run graph operation: {"leaf":"exact graph ID","input":{...}} or Show graph operations. No worker assigned.');return}
 if(!current()||signal.aborted||!await checkOwnerAdminGraphAccess(user)||!current())throw Error('Super Admin scope unavailable.')
 if(command.kind==='graph-operation-list'){report(graphOperationListMessage());return}
 if(command.kind==='graph-operation-help'){report(graphOperationHelpMessage());return}
 if(command.kind==='graph-operation-check'){const store=await openMatrixDraftStore(user.uid,current,true);try{const draft=await store.read(),m=await import('./graphExecutionAdmission');if(!current()||signal.aborted)throw Error('Owner scope changed.');const admission=m.admitGraphExecutionClosure(draft,command.target,new Map());report('Executable graph qualification requires exact typed input and verified receipts. '+(admission.admitted?'No worker or compiler was requested.':'Blocked: '+m.graphExecutionBlockers(admission))+'. Structural graph records remain available. No source or release changed.');return}finally{store.close()}}
 if(!graph)throw Error('Audit source code first to load the exact protected importer graph.')
 const store=await openMatrixDraftStore(user.uid,current);let archive:Awaited<ReturnType<typeof openOwnerModuleCreationArchive>>|undefined
 try{archive=await openOwnerModuleCreationArchive(user.uid,current)
  const saved=await runGraphBoundOperation(command,{owner:user.uid,graph,readDraft:store.read,archive,current,signal,onDispatch:(id,role)=>report('Dispatched scoped '+role+' request '+id+'. Awaiting verified evidence.','Neo')})
  if(!saved.binding)throw Error('Graph operation receipt unavailable.')
  const b=saved.binding;report('Neo verified and saved the exact candidate for '+b.leaf+' in the encrypted owner archive. '+b.workerReceipts.length+' independently checked worker results. Receipt '+b.receiptDigest+'. Verified receipt rollup saved for '+b.rollups.length+' ancestor steps; no graph branch is marked compiled. Candidate '+saved.candidateDigest+'. Compilation and publication remain pending. If the owner-local module compiler is enabled, review then send Compile source module: '+saved.candidateDigest)
 }finally{archive?.close();store.close()}
}
