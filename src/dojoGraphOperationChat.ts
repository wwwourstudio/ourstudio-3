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
 if(!graph)throw Error('Audit source code first to load the exact protected importer graph.')
 const store=await openMatrixDraftStore(user.uid,current);let archive:Awaited<ReturnType<typeof openOwnerModuleCreationArchive>>|undefined
 try{archive=await openOwnerModuleCreationArchive(user.uid,current)
  const saved=await runGraphBoundOperation(command,{owner:user.uid,graph,readDraft:store.read,archive,current,signal,onDispatch:(id,role)=>report('Dispatched scoped '+role+' request '+id+'. Awaiting verified evidence.','Neo')})
  if(!saved.binding)throw Error('Graph operation receipt unavailable.')
  const b=saved.binding;report('Neo verified and saved the exact candidate for '+b.leaf+' in the encrypted owner archive. '+b.workerReceipts.length+' independently checked worker results. Receipt '+b.receiptDigest+'. Verified receipt rollup saved for '+b.rollups.length+' ancestor steps; no graph branch is marked compiled. Candidate '+saved.candidateDigest+'. Compilation and publication remain pending. If the owner-local module compiler is enabled, review then send Compile source module: '+saved.candidateDigest)
 }finally{archive?.close();store.close()}
}
