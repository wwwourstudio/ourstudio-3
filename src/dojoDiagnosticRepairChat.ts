import type {User} from 'firebase/auth'
import type {Site} from './builderData'
import type {SourceLeafEvent} from './runDojoSourceLeafPlan'
import type {StoredLeafCandidate} from './ownerDojoTranscript'
import {checkOwnerAdminGraphAccess} from './firebaseOwnerAdminGraph'
import {DIAGNOSTIC_REPAIR_TARGET} from './diagnosticRepairOperationDescriptor'
/** Shared protected chat dispatch. Only the explicit Fix/Compile UI request may request compilation; typed graph commands remain candidate-only. */
export async function executeDiagnosticRepairChat(request:{leaf:string;input:unknown},user:User,site:Site,current:()=>boolean,signal:AbortSignal,options:{expectedMatrixRevision?:number;explicitCompile?:true;onLeafEvent?:(e:SourceLeafEvent)=>void;onLeafCandidate?:(r:StoredLeafCandidate)=>void}){
 if(request.leaf!==DIAGNOSTIC_REPAIR_TARGET||!current()||signal.aborted||!await checkOwnerAdminGraphAccess(user)||!current())throw Error('Protected repair scope unavailable.')
 const [m,guard,ports,storeModule,archiveModule]=await Promise.all([import('./runGraphBoundDiagnosticRepair'),import('./graphExecutionAdmission'),import('./ownerSourceCiClient'),import('./matrixGraphDraftStore'),import('./ownerDojoTranscript')]),store=await storeModule.openMatrixDraftStore(user.uid,current,true)
 let archive:Awaited<ReturnType<typeof archiveModule.openOwnerDojoTranscript>>|undefined
 try{archive=await archiveModule.openOwnerDojoTranscript(user.uid,current);const saved=await m.runGraphBoundDiagnosticRepair(request,{owner:user.uid,site,current,signal,readDraft:store.read,archive,admit:guard.admitGraphExecutionClosure,expectedMatrixRevision:options.expectedMatrixRevision,readDiagnostics:s=>ports.runOwnerSourceDiagnostics(user,s),onEvent:e=>{if(current())options.onLeafEvent?.(e)},...(options.explicitCompile===true?{compile:{explicitlyAuthorized:true as const,qualify:(c,s)=>ports.qualifyOwnerSourceLeaves(user,c,s)}}:{})});if(!current()||signal.aborted)throw Error('Repair scope changed.');options.onLeafCandidate?.(saved);return saved}finally{archive?.close();store.close()}
}
export function diagnosticRepairChatMessage(r:StoredLeafCandidate){return 'Neo verified the exact compiler-diagnosed import repair. Graph receipt '+r.repairBinding?.receiptDigest+'. '+(r.receipt?r.receipt.status==='clean'?'The exact repaired candidate passed confined whole-project TypeScript noEmit.':'The exact repaired candidate still has '+r.receipt.total+' compiler errors. Release remains blocked.':'The candidate is saved; compilation is pending.')+' Main and the public release are unchanged.'}
