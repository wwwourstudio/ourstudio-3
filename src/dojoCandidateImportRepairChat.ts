import type {User} from 'firebase/auth'
import type {Site} from './builderData'
import type {SourceModuleGraph} from './sourceModuleGraph'
import type {StoredLeafCandidate} from './ownerDojoTranscript'
import type {SourceLeafEvent} from './runDojoSourceLeafPlan'
import {checkOwnerAdminGraphAccess} from './firebaseOwnerAdminGraph'
/** Existing owner-local compiler deliberately rate-limits requests. One retry waits the full cooldown; cancellation is honored. */
function compilerCooldown(signal:AbortSignal){return new Promise<void>((resolve,reject)=>{if(signal.aborted){reject(Error('Candidate repair cancelled.'));return}const done=()=>{signal.removeEventListener('abort',cancel);resolve()},timer=setTimeout(done,10100),cancel=()=>{clearTimeout(timer);signal.removeEventListener('abort',cancel);reject(Error('Candidate repair cancelled.'))};signal.addEventListener('abort',cancel,{once:true})})}
export async function executeCandidateImportRepairChat(digest:string,user:User,site:Site,graph:SourceModuleGraph,current:()=>boolean,signal:AbortSignal,options:{onLeafEvent?:(e:SourceLeafEvent)=>void;onLeafCandidate?:(r:StoredLeafCandidate)=>void}){
 if(!current()||signal.aborted||!await checkOwnerAdminGraphAccess(user)||!current())throw Error('Protected repair scope unavailable.')
 const [m,guard,port,storeModule,archiveModule]=await Promise.all([import('./runCandidateImportRepair'),import('./graphExecutionAdmission'),import('./ownerSourceCiClient'),import('./matrixGraphDraftStore'),import('./ownerDojoTranscript')]),store=await storeModule.openMatrixDraftStore(user.uid,current,true);let archive:Awaited<ReturnType<typeof archiveModule.openOwnerDojoTranscript>>|undefined
 try{archive=await archiveModule.openOwnerDojoTranscript(user.uid,current);const r=await m.repairGraphBoundFailedCandidate(digest,{owner:user.uid,site,graph,current,signal,readDraft:store.read,archive,admit:guard.admitGraphExecutionClosure,qualify:(c,s)=>port.qualifyOwnerSourceLeaves(user,c,s),waitBeforeCompile:()=>compilerCooldown(signal),onEvent:e=>{if(current())options.onLeafEvent?.(e)}});if(!current()||signal.aborted)throw Error('Candidate repair scope changed.');options.onLeafCandidate?.(r);return r}finally{archive?.close();store.close()}
}
export function candidateImportRepairMessage(r:StoredLeafCandidate){return 'Neo repaired one exact candidate-local import and reassembled the previously reviewed source ranges. '+(r.receipt?.status==='clean'?'The exact repaired candidate passed confined whole-project TypeScript noEmit.':'Compiler diagnostics remain. Automatic repair stopped after one attempt; release blocked.')+' Original failed candidate retained; repair receipt '+r.candidateRepairLink?.receiptDigest+'. Main and public release are unchanged.'}
