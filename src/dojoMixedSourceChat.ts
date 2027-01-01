import type {MixedSourceHistory} from './ownerMixedSourceArchive'
import {confirmMixedSourceWithArchive,readCurrentMixedSourceHistory} from './confirmMixedSourceArchive'
import type {User} from 'firebase/auth'
import type {Site} from './builderData'
import type {SourceModuleGraph} from './sourceModuleGraph'
import {checkOwnerAdminGraphAccess} from './firebaseOwnerAdminGraph'
import {auth} from './firebase'
import {openMatrixDraftStore} from './matrixGraphDraftStore'
import {openOwnerDojoTranscript} from './ownerDojoTranscript'
import {openOwnerModuleCreationArchive} from './ownerModuleCreationArchive'
import {assertGraphBoundCandidateCurrent} from './graphExecutionAdmission'
import {listSourceAssemblyChoices} from './sourceAssemblyReviewInventory'
import {reviewMixedSourceAssembly,type MixedSourceAssembly} from './mixedSourceAssembly'
import {readBrowserSourceSnapshot,readBrowserSourceFile} from './browserSystemSource'
import {sha256} from './releaseProtocol'
type Scope={user:User;site:Site;graph:SourceModuleGraph;revision:number;current:()=>boolean;signal:AbortSignal}
export type MixedSourceChoice={digest:string;path:string;importer?:string}
const ports={snapshot:readBrowserSourceSnapshot,file:readBrowserSourceFile}
async function guarded<T>(s:Scope,run:(current:()=>boolean,scope:{store:Awaited<ReturnType<typeof openMatrixDraftStore>>;source:Awaited<ReturnType<typeof openOwnerDojoTranscript>>;module:Awaited<ReturnType<typeof openOwnerModuleCreationArchive>>})=>Promise<T>){
 const current=()=>s.current()&&!s.signal.aborted&&auth.currentUser===s.user&&s.user.emailVerified
 if(!current()||!await checkOwnerAdminGraphAccess(s.user)||!current())throw Error('Protected mixed review scope unavailable.')
 const store=await openMatrixDraftStore(s.user.uid,current,true);let source:Awaited<ReturnType<typeof openOwnerDojoTranscript>>|undefined,module:Awaited<ReturnType<typeof openOwnerModuleCreationArchive>>|undefined
 try{source=await openOwnerDojoTranscript(s.user.uid,current,true);module=await openOwnerModuleCreationArchive(s.user.uid,current,true)
 const before=await store.read(),digest=await sha256(JSON.stringify(before));if(before.revision!==s.revision)throw Error('Matrix revision changed. Re-audit.')
 const result=await run(current,{store,source,module});if(!current()||await sha256(JSON.stringify(await store.read()))!==digest||!await checkOwnerAdminGraphAccess(s.user)||!current())throw Error('Matrix or owner scope changed. No mixed result adopted.')
 return result
 }finally{source?.close();module?.close();store.close()}
}
export async function listMixedSourceChoices(s:Scope){return guarded(s,async(current,{module,store})=>{
 const first=await listSourceAssemblyChoices(s.user,s.site,s.graph,s.revision,current,s.signal),history=await module.history(),draft=await store.read(),modules:MixedSourceChoice[]=[]
 for(const h of history.records){if(!current())throw Error('Review cancelled.');if(h.revision!==s.graph.revision||h.tree!==s.graph.tree||h.graphOperation?.matrixRevision!==s.revision)continue
 const r=await module.read(h.digest);if(!r?.binding||!r.synthesis)continue;try{await assertGraphBoundCandidateCurrent(r,{owner:s.user.uid,draft,graph:s.graph});modules.push({digest:h.digest,path:h.path,importer:h.importer})}catch{/* Stale or unsupported candidates are not options. */}}
 return {source:first.choices.filter(x=>!x.repair).map(x=>({digest:x.digest,path:x.path})),module:modules}
})}
export async function prepareMixedSource(s:Scope,sourceDigest:string,moduleDigest:string){return guarded(s,async(current,a)=>{
 const [source,module]=await Promise.all([a.source.loadCandidateByDigest(sourceDigest),a.module.read(moduleDigest)])
 if(!source||!module||source.candidateRepairLink)throw Error('Select one current original source replacement and one synthesized module.')
 return reviewMixedSourceAssembly({schema:'ourstudio.mixed-source-assembly-input.v1',source,module},{owner:s.user.uid,site:s.site,graph:s.graph,readDraft:a.store.read,current,signal:s.signal,sourcePorts:ports})
})}
/** Restore current, confirmed evidence only. No compilation, reservation,
 * new worker, release or raw transcript duplication occurs on reload. */
export async function recoverLatestMixedSource(s:Scope):Promise<{review:MixedSourceAssembly;history:MixedSourceHistory}|null>{
 const current=()=>s.current()&&!s.signal.aborted&&auth.currentUser===s.user&&s.user.emailVerified
 if(!current()||!await checkOwnerAdminGraphAccess(s.user)||!current())return null
 return readCurrentMixedSourceHistory(s.user.uid,current,{sourceRevision:s.graph.revision,sourceTree:s.graph.tree,matrixRevision:s.revision},(a,b)=>prepareMixedSource(s,a,b))
}
export async function compileReviewedMixedSource(s:Scope,sourceDigest:string,moduleDigest:string,review:MixedSourceAssembly){
 const exact=await prepareMixedSource(s,sourceDigest,moduleDigest);if(exact.digest!==review.digest||!s.current()||s.signal.aborted)throw Error('Review changed. Prepare again.')
 const current=()=>s.current()&&!s.signal.aborted&&auth.currentUser===s.user&&s.user.emailVerified
 return confirmMixedSourceWithArchive(s.user.uid,exact,current,()=>import('./ownerSourceCiClient').then(m=>m.qualifyOwnerMixedSource(s.user,exact,s.signal)),()=>prepareMixedSource(s,sourceDigest,moduleDigest))
}
