import type {User} from 'firebase/auth'
import type {Site} from './builderData'
import type {SourceModuleGraph} from './sourceModuleGraph'
import type {StoredLeafCandidate} from './ownerDojoTranscript'
import {checkOwnerAdminGraphAccess} from './firebaseOwnerAdminGraph'
import {SOURCE_ASSEMBLY_TARGET} from './sourceAssemblyOperationDescriptor'
/** Existing protected Dojo dispatch may adopt this exact assembly; it grants no compilation or release authority. */
export async function executeSourceAssemblyChat(request:{leaf:string;input:unknown},user:User,site:Site,graph:SourceModuleGraph,current:()=>boolean,signal:AbortSignal,expectedMatrixRevision?:number,onCandidate?:(r:StoredLeafCandidate)=>void,reviewDigest?:string){
 if(request.leaf!==SOURCE_ASSEMBLY_TARGET||!current()||signal.aborted||!await checkOwnerAdminGraphAccess(user)||!current())throw Error('Protected assembly scope unavailable.')
 const [m,guard,storeModule,archiveModule]=await Promise.all([import('./runGraphBoundSourceAssembly'),import('./graphExecutionAdmission'),import('./matrixGraphDraftStore'),import('./ownerDojoTranscript')]),store=await storeModule.openMatrixDraftStore(user.uid,current,true);let archive:Awaited<ReturnType<typeof archiveModule.openOwnerDojoTranscript>>|undefined
 try{archive=await archiveModule.openOwnerDojoTranscript(user.uid,current,reviewDigest===undefined);const ctx={owner:user.uid,site,graph,current,signal,readDraft:store.read,admit:guard.admitGraphExecutionClosure,archive,expectedMatrixRevision};const record=reviewDigest===undefined?await m.reviewGraphBoundSourceAssembly(request,ctx):await m.runGraphBoundSourceAssembly(request,ctx,reviewDigest);if(!current()||signal.aborted)throw Error('Assembly scope changed.');if(reviewDigest!==undefined)onCandidate?.(record);return record}finally{archive?.close();store.close()}
}
export function sourceAssemblyChatMessage(r:StoredLeafCandidate){return 'Assembled '+r.candidate.edits.length+' independently verified source leaves into one exact immutable candidate. No new worker was invented. Assembly receipt '+r.assemblyBinding?.receiptDigest+'. Review the complete candidate, then send Compile source candidate: '+r.assemblyBinding?.candidateDigest+'. Main and public release are unchanged.'}

export function sourceAssemblyReviewMessage(r:StoredLeafCandidate){const b=r.assemblyBinding!;return 'Review exact assembly · '+r.candidate.edits.length+' independent Neo source candidates. No new worker, saved assembly, or compiler requested.\n'+r.candidate.edits.map(e=>e.path+' · range '+e.start+'–'+e.end).join('\n')+'\nCandidate digest: '+b.candidateDigest+'\nConfirm source assembly: '+JSON.stringify({reviewDigest:b.receiptDigest,children:b.input.children.map(c=>c.digest)})}
