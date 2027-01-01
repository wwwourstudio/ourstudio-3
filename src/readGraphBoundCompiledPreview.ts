import type {User} from 'firebase/auth'
import type {Site} from './builderData'
import type {SourceModuleGraph} from './sourceModuleGraph'
import {auth} from './firebase'
import {checkOwnerAdminGraphAccess} from './firebaseOwnerAdminGraph'
import {validCompiledHomeRequest,type CompiledHomePreviewRequest} from './compiledHomePreviewContract'
import {canonicalJson,sha256} from './releaseProtocol'
import {readBrowserSourceSnapshot,readBrowserSourceFile,gitSourceBlob} from './browserSystemSource'
/** Browser authority must come from the current mounted protected workspace and
 * exact encrypted candidate; never run a preview from an arbitrary prompt. */
export async function readGraphBoundCompiledPreview(digest:string,user:User,site:Site,graph:SourceModuleGraph,matrixRevision:number,current:()=>boolean,signal:AbortSignal){
 const scope=()=>current()&&!signal.aborted&&auth.currentUser===user&&user.emailVerified
 if(!scope()||!await checkOwnerAdminGraphAccess(user)||!scope()||!(/^[a-f0-9]{64}$/).test(digest))throw Error('Protected preview scope unavailable.')
 const [adm,guard,storeModule,archiveModule,client]=await Promise.all([import('./runGraphBoundSourceLeafOperation'),import('./graphExecutionAdmission'),import('./matrixGraphDraftStore'),import('./ownerDojoTranscript'),import('./ownerSourceCiClient')]);const store=await storeModule.openMatrixDraftStore(user.uid,scope,true);let archive:Awaited<ReturnType<typeof archiveModule.openOwnerDojoTranscript>>|undefined
 try{
  archive=await archiveModule.openOwnerDojoTranscript(user.uid,scope,true)
  const verify=async()=>{if(!scope())throw Error('Owner preview scope changed.');const saved=await archive!.loadCandidateByDigest(digest);if(!saved?.binding||!saved.receipt||saved.repairBinding)throw Error('Exact clean graph-bound Home replacement required.');const input:CompiledHomePreviewRequest={schema:'ourstudio.compiled-home-preview-request.v1',explicit:true,candidate:saved.candidate,before:saved.before,binding:saved.binding,receipt:saved.receipt};if(input.binding.candidateDigest!==digest||!await validCompiledHomeRequest(user.uid,input))throw Error('Exact compiled Home replacement unavailable.');await adm.assertSourceLeafGraphBoundCandidateCurrent(saved,{owner:user.uid,site,graph,current:scope,signal,expectedMatrixRevision:matrixRevision,readDraft:store.read,admit:guard.admitGraphExecutionClosure});const snap=await readBrowserSourceSnapshot(signal);if(snap.revision!==input.binding.sourceRevision||snap.tree!==input.binding.sourceTree)throw Error('Canonical source changed. Re-audit before preview.');for(const e of input.candidate.edits){const f=await readBrowserSourceFile(snap,e.path,signal);if(f.blob!==e.blob||await gitSourceBlob(f.text)!==e.blob||f.text.slice(e.start,e.end)!==input.before[e.id])throw Error('Exact source bytes changed.')}const latest=await store.read();if(latest.revision!==matrixRevision||await sha256(JSON.stringify(latest))!==input.binding.matrixDigest||!scope())throw Error('Matrix preview scope changed.');return input}
  const exact=await verify(),result=await client.previewOwnerCompiledHome(user,exact,signal),again=await verify();if(canonicalJson(exact)!==canonicalJson(again)||!scope()||!await checkOwnerAdminGraphAccess(user)||!scope())throw Error('Compiled preview scope changed.');return result
 }finally{archive?.close();store.close()}
}
