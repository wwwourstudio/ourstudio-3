import type {User} from 'firebase/auth'
import type {Site} from './builderData'
import type {SourceModuleGraph} from './sourceModuleGraph'
import {sha256} from './releaseProtocol'
import {checkOwnerAdminGraphAccess} from './firebaseOwnerAdminGraph'
import {assertSourceLeafGraphBoundCandidateCurrent} from './runGraphBoundSourceLeafOperation'
import {verifyDiagnosticRepairGraphBinding} from './diagnosticRepairGraphReceipt'
export type SourceAssemblyChoice={digest:string;path:string;id:string;start:number;end:number;repair:boolean}
/** Read only current owner history; no source generation, compiler, new worker or candidate save. */
export async function listSourceAssemblyChoices(user:User,site:Site,graph:SourceModuleGraph,revision:number,current:()=>boolean,signal:AbortSignal){
 if(!current()||signal.aborted||!await checkOwnerAdminGraphAccess(user)||!current())throw Error('Protected assembly review scope unavailable.')
 const [guard,storeModule,archiveModule]=await Promise.all([import('./graphExecutionAdmission'),import('./matrixGraphDraftStore'),import('./ownerDojoTranscript')]),store=await storeModule.openMatrixDraftStore(user.uid,current,true);let archive:Awaited<ReturnType<typeof archiveModule.openOwnerDojoTranscript>>|undefined
 try{archive=await archiveModule.openOwnerDojoTranscript(user.uid,current,true);const draft=await store.read(),digest=await sha256(JSON.stringify(draft));if(draft.revision!==revision)throw Error('Matrix review revision changed.');const history=await archive.history(),choices:SourceAssemblyChoice[]=[]
  for(const h of history.records){if(!current()||signal.aborted)throw Error('Assembly review cancelled.');if(h.revision!==graph.revision||h.tree!==graph.tree||h.leaves!==1)continue;const r=await archive.loadCandidateByDigest(h.digest);if(!r?.binding||r.assemblyBinding||r.binding.candidateDigest!==h.digest||r.binding.matrixRevision!==revision||r.binding.matrixDigest!==digest)continue;try{await assertSourceLeafGraphBoundCandidateCurrent(r,{owner:user.uid,site,graph,current,signal,readDraft:store.read,admit:guard.admitGraphExecutionClosure,expectedMatrixRevision:revision});if(r.repairBinding&&!await verifyDiagnosticRepairGraphBinding(user.uid,r,r.repairBinding))continue;const e=r.candidate.edits[0];choices.push({digest:h.digest,path:e.path,id:e.id,start:e.start,end:e.end,repair:Boolean(r.repairBinding)})}catch{if(!current()||signal.aborted)throw Error('Assembly review cancelled.')}}
  if(!current()||signal.aborted||await sha256(JSON.stringify(await store.read()))!==digest)throw Error('Matrix or owner scope changed.');return {choices,historyTotal:history.total,inspected:history.records.length}
 }finally{archive?.close();store.close()}
}
