import type {User} from 'firebase/auth'
import type {Site} from './builderData'
import type {SourceModuleGraph} from './sourceModuleGraph'
import {checkOwnerAdminGraphAccess} from './firebaseOwnerAdminGraph'
import {reviewGraphSourceHandoff,confirmGraphSourceHandoff,type GraphSourceHandoffReview} from './graphBoundSourceHandoff'
import {canonicalJson} from './releaseProtocol'
import type {OwnerCiRun} from './server/githubOwnerCi'
type Scope={user:User;site:Site;graph:SourceModuleGraph;matrixRevision:number}
async function useScope<T>(scope:Scope,current:()=>boolean,signal:AbortSignal,operation:(ctx:Parameters<typeof reviewGraphSourceHandoff>[1])=>Promise<T>){
 const {user,site,graph,matrixRevision}=scope
 if(!current()||signal.aborted||!await checkOwnerAdminGraphAccess(user)||!current())throw Error('Protected branch handoff unavailable.')
 const [storeModule,archiveModule,guard]=await Promise.all([import('./matrixGraphDraftStore'),import('./ownerDojoTranscript'),import('./graphExecutionAdmission')]),store=await storeModule.openMatrixDraftStore(user.uid,current,true);let archive:Awaited<ReturnType<typeof archiveModule.openOwnerDojoTranscript>>|undefined
 try{archive=await archiveModule.openOwnerDojoTranscript(user.uid,current);return await operation({owner:user.uid,site,graph,current,signal,expectedMatrixRevision:matrixRevision,readDraft:store.read,admit:guard.admitGraphExecutionClosure,archive})}finally{archive?.close();store.close()}
}
export function reviewOwnerGraphHandoff(scope:Scope,digest:string,current:()=>boolean,signal:AbortSignal){return useScope(scope,current,signal,ctx=>reviewGraphSourceHandoff(digest,ctx))}
export function confirmOwnerGraphHandoff(scope:Scope,review:GraphSourceHandoffReview,current:()=>boolean,signal:AbortSignal){return useScope(scope,current,signal,ctx=>confirmGraphSourceHandoff(review,ctx,async fresh=>(await import('./ownerSourceCiClient')).dispatchOwnerCi(scope.user,fresh.request,signal,true,fresh.sourceRevision)))}
/** No new dispatch when checking a prior run, including uncertain acknowledgement. */
export async function checkOwnerGraphHandoff(scope:Scope,review:GraphSourceHandoffReview,current:()=>boolean,signal:AbortSignal):Promise<OwnerCiRun|null>{
 if(!current()||signal.aborted||!await checkOwnerAdminGraphAccess(scope.user))throw Error('Protected owner unavailable.')
 const port=await import('./ownerSourceCiClient'),pending=await port.pendingOwnerCiRun(review.request,review.sourceRevision)
 if(!pending||pending.requestId!==review.requestId)throw Error('Reviewed request changed.')
 const run=await port.readOwnerCiRun(scope.user,pending,signal)
 if(!current()||signal.aborted)throw Error('Protected owner changed.')
 if(run?.state==='candidate-branch-verified')await (await import('./ownerSourceCandidateReceiptStore')).retainOwnerSourceCandidateReceipt(scope.user.uid,run,current)
 return run
}

/** Read-only recovery of one exact reviewed branch; no dispatch path.
 * Recheck the encrypted candidate, current source and Matrix before and after
 * the existing durable reservation lookup. */
export async function recoverOwnerGraphHandoff(scope:Scope,review:GraphSourceHandoffReview,current:()=>boolean,signal:AbortSignal){
 const verify=async()=>{const fresh=await reviewOwnerGraphHandoff(scope,review.candidateDigest,current,signal);if(canonicalJson(fresh)!==canonicalJson(review)||!current()||signal.aborted)throw Error('Exact graph handoff review changed. No branch requested.')}
 await verify();const port=await import('./ownerSourceCiClient'),pending=await port.pendingOwnerCiRun(review.request,review.sourceRevision)
 if(!pending||pending.requestId!==review.requestId)throw Error('Reviewed request changed.')
 const found=await port.readOwnerCiReservation(scope.user,pending,signal);await verify()
 if(found.kind==='existing'&&found.run.state==='candidate-branch-verified')await (await import('./ownerSourceCandidateReceiptStore')).retainOwnerSourceCandidateReceipt(scope.user.uid,found.run,current)
 if(!current()||signal.aborted)throw Error('Protected owner changed.')
 return found
}

/** Read-only release review. Existing branch status independently rechecks the
 * actual remote commit, source bytes, prior CI receipt and candidate branch.
 * Only the existing separately explicit main publication action may dispatch. */
export async function prepareOwnerGraphMainReview(scope:Scope,review:GraphSourceHandoffReview,run:OwnerCiRun,current:()=>boolean,signal:AbortSignal){
 const [m,port]=await Promise.all([import('./graphBoundSourceMainReview'),import('./ownerSourceCiClient')])
 return m.reviewGraphSourceMain(review,run,{current,signal,review:()=>reviewOwnerGraphHandoff(scope,review.candidateDigest,current,signal),readBranch:()=>checkOwnerGraphHandoff(scope,review,current,signal),readMain:()=>port.readOwnerSourceMain(scope.user,signal)})
}
export async function authorizeOwnerGraphMainReview(scope:Scope,prepared:import('./graphBoundSourceMainReview').GraphSourceMainReview,request:import('./ownerSourcePublish').OwnerSourcePublishRequest,review:GraphSourceHandoffReview,run:OwnerCiRun,current:()=>boolean,signal:AbortSignal){
 const [m,port]=await Promise.all([import('./graphBoundSourceMainReview'),import('./ownerSourceCiClient')])
 await m.authorizeGraphSourceMain(prepared,request,review,run,{current,signal,review:()=>reviewOwnerGraphHandoff(scope,review.candidateDigest,current,signal),readBranch:()=>checkOwnerGraphHandoff(scope,review,current,signal),readMain:()=>port.readOwnerSourceMain(scope.user,signal)})
}
