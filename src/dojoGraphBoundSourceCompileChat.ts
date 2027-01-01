import type {User} from 'firebase/auth'
import type {Site} from './builderData'
import type {SourceModuleGraph} from './sourceModuleGraph'
import type {StoredLeafCandidate} from './ownerDojoTranscript'
import {checkOwnerAdminGraphAccess} from './firebaseOwnerAdminGraph'
/** Explicit owner action. No generic source, compiler inputs or publication credentials in the request. */
export async function executeGraphBoundSourceCompileChat(digest:string,user:User,site:Site,graph:SourceModuleGraph,current:()=>boolean,signal:AbortSignal,onCandidate?:(r:StoredLeafCandidate)=>void){
 if(!current()||signal.aborted||!await checkOwnerAdminGraphAccess(user)||!current())throw Error('Protected compiler scope unavailable.')
 const [m,guard,port,storeModule,archiveModule]=await Promise.all([import('./graphBoundSourceCompileAdmission'),import('./graphExecutionAdmission'),import('./ownerSourceCiClient'),import('./matrixGraphDraftStore'),import('./ownerDojoTranscript')]),store=await storeModule.openMatrixDraftStore(user.uid,current,true);let archive:Awaited<ReturnType<typeof archiveModule.openOwnerDojoTranscript>>|undefined
 try{archive=await archiveModule.openOwnerDojoTranscript(user.uid,current);const record=await m.compileGraphBoundSourceCandidate(digest,{owner:user.uid,site,graph,current,signal,readDraft:store.read,admit:guard.admitGraphExecutionClosure,archive,qualify:(c,s)=>port.qualifyOwnerSourceLeaves(user,c,s)});if(!current()||signal.aborted)throw Error('Compiler scope changed.');onCandidate?.(record);return record}finally{archive?.close();store.close()}
}
