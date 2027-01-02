import {readBrowserSourceSnapshot,readBrowserSourceFile,gitSourceBlob,digestSource} from './browserSystemSource'
import {sourceFunctionById,type SourceModuleGraph} from './sourceModuleGraph'
import {runDisposableNeoWorker} from './neoWorkerPool'
import type {ComponentModelEvidence} from './componentModelSynthesis'
import {newModuleIdentity,validNewModuleCandidate,type NewModuleCandidate,type NewModuleIntent} from './sourceModuleCreation'
const sha=(s:string)=>digestSource('SHA-256',new TextEncoder().encode(s))
type Note={id:string;code:string;beforeSha256:string;afterSha256:string}
export type ModuleCreationArtifact={candidate:NewModuleCandidate;candidateDigest:string;before:string;workers:[{id:string;digest:string},{id:string;digest:string}];synthesis?:ComponentModelEvidence}
export async function runDojoModuleCreation(owner:string,graph:SourceModuleGraph,intent:NewModuleIntent,current:()=>boolean,signal:AbortSignal,onStart:(id:string)=>void,ports={snapshot:readBrowserSourceSnapshot,file:readBrowserSourceFile}):Promise<ModuleCreationArtifact>{
 const check=()=>{if(!current()||signal.aborted)throw Error('Owner or source scope changed. No candidate adopted.')}
 check();const exact=sourceFunctionById(graph,intent.importer.id);if(!exact)throw Error('Exact importer leaf absent.')
 const snap=await ports.snapshot(signal);check()
 if(snap.revision!==graph.revision||snap.tree!==graph.tree||snap.files.some(f=>f.path.toLowerCase()===intent.path.toLowerCase()))throw Error('Stale graph or creation path collision.')
 const source=await ports.file(snap,exact.path,signal);check()
 const before=source.text.slice(exact.start,exact.end)
 if(source.blob!==exact.blob||await sha(before)!==exact.sha256||before===intent.importer.code||new TextEncoder().encode(before).length>32000)throw Error('Importer range changed or exceeds the bounded module worker input.')
 const candidate:NewModuleCandidate={schema:'ourstudio.source-module-creation.v1',repository:'wwwourstudio/ourstudio-3',ownerScope:await sha(owner),revision:snap.revision,tree:snap.tree,importer:{id:exact.id,path:exact.path,blob:exact.blob,start:exact.start,end:exact.end,beforeSha256:exact.sha256,replacement:intent.importer.code},creation:{path:intent.path,content:intent.content,sha256:await sha(intent.content),blob:await gitSourceBlob(intent.content),expected:'absent',mode:'100644'}}
 if(!validNewModuleCandidate(candidate))throw Error('Module request is outside the reviewed candidate contract.')
 const work=async(id:string,base:string,code:string)=>{check();const requestId=crypto.randomUUID(),beforeSha256=await sha(base)
 const note=await runDisposableNeoWorker<Note>({createWorker:()=>new Worker(new URL('./dojoLeafAssignment.worker.ts',import.meta.url),{type:'module'}),requestId,payload:{requestId,id,before:base,replacement:code,beforeSha256},deadlineMs:10000,signal,errorMessage:'Neo artifact worker unavailable.',validateProgress:p=>JSON.stringify(p)===JSON.stringify({phase:'started',id}),onProgress:()=>onStart(requestId),extractResult:d=>d.result as Note|undefined})
 check();if(note.id!==id||note.code!==code||note.beforeSha256!==beforeSha256||note.afterSha256!==await sha(code))throw Error('Neo artifact failed independent verification.')
 return {id:requestId,digest:await sha(JSON.stringify([requestId,id,beforeSha256,note.afterSha256]))}}
 const workers:[ModuleCreationArtifact['workers'][0],ModuleCreationArtifact['workers'][1]]=[await work('create:'+candidate.creation.path,'',candidate.creation.content),await work(candidate.importer.id,before,candidate.importer.replacement)]
 check();return {candidate,candidateDigest:await sha(newModuleIdentity(candidate)),before,workers}
}

export type GlslLoaderWorkerReceipt={id:string;target:string;beforeSha256:string;afterSha256:string;digest:string}
const glslLoaderAssignments=(c:import('./mixedSourceAssemblyProof').GlslLoaderCandidate)=>[...c.modules.map(m=>({target:'create:'+m.path,before:'',replacement:m.content})),...c.importers.edits.map(e=>({target:e.id,before:c.before[e.id],replacement:e.replacement}))]
export async function verifyCuratedGlslLoaderWorkers(c:import('./mixedSourceAssemblyProof').GlslLoaderCandidate,rows:GlslLoaderWorkerReceipt[]){
 if(!Array.isArray(rows)||rows.length!==4||new Set(rows.map(r=>r.id)).size!==4)return false
 const work=glslLoaderAssignments(c);for(const [i,r] of rows.entries()){const a=work[i];if(!r||!(/^[a-f0-9-]{36}$/).test(r.id)||r.target!==a.target||r.beforeSha256!==await sha(a.before)||r.afterSha256!==await sha(a.replacement)||r.digest!==await sha(JSON.stringify([r.id,r.target,r.beforeSha256,r.afterSha256])))return false}
 return true
}
/** Four actual disposable Neo assignments, no source writes; independent caller
 * checks exact returned bytes. No module or data is declared reachable here. */
export async function runCuratedGlslLoaderWorkers(c:import('./mixedSourceAssemblyProof').GlslLoaderCandidate,ctx:import('./mixedSourceAssemblyProof').GlslLoaderContext,onStart:(id:string)=>void){
 const {verifyReviewedCuratedGlslLoader}=await import('./mixedSourceAssemblyProof');if(!await verifyReviewedCuratedGlslLoader(c,ctx))throw Error('Review exact GLSL loader candidate before assigning Neo.')
 const rows:GlslLoaderWorkerReceipt[]=[]
 for(const a of glslLoaderAssignments(c)){if(!ctx.current()||ctx.signal.aborted)throw Error('Loader worker scope changed.');const id=crypto.randomUUID(),beforeSha256=await sha(a.before)
  const returned=await runDisposableNeoWorker<{id:string;code:string;beforeSha256:string;afterSha256:string}>({createWorker:()=>new Worker(new URL('./dojoLeafAssignment.worker.ts',import.meta.url),{type:'module'}),requestId:id,payload:{requestId:id,id:a.target,before:a.before,replacement:a.replacement,beforeSha256},deadlineMs:10000,signal:ctx.signal,errorMessage:'Curated loader Neo worker unavailable.',validateProgress:p=>JSON.stringify(p)===JSON.stringify({phase:'started',id:a.target}),onProgress:()=>onStart(id),extractResult:d=>d.result as {id:string;code:string;beforeSha256:string;afterSha256:string}|undefined})
  if(returned.id!==a.target||returned.code!==a.replacement||returned.beforeSha256!==beforeSha256||returned.afterSha256!==await sha(a.replacement))throw Error('Independent loader worker verification failed.')
  const r={id,target:a.target,beforeSha256,afterSha256:returned.afterSha256};rows.push({...r,digest:await sha(JSON.stringify([r.id,r.target,r.beforeSha256,r.afterSha256]))})
 }
 if(!await verifyCuratedGlslLoaderWorkers(c,rows)||!await verifyReviewedCuratedGlslLoader(c,ctx))throw Error('Loader review changed after Neo work.')
 return rows
}



/** One independently rechecked Neo return for each exact creation and each
 * existing reviewed source leaf. Worker receipt is neither compile nor publish. */
const artifactPackageAssignments=(c:import('./mixedSourceAssemblyProof').ReviewedArtifactModuleCandidate)=>[...c.modules.map(m=>({target:'create:'+m.path,before:'',replacement:m.content})),...c.importers.edits.map(e=>({target:e.id,before:c.before[e.id],replacement:e.replacement}))]
export async function verifyReviewedArtifactPackageWorkers(c:import('./mixedSourceAssemblyProof').ReviewedArtifactModuleCandidate,rows:GlslLoaderWorkerReceipt[]){
 const jobs=artifactPackageAssignments(c)
 if(!Array.isArray(rows)||rows.length!==jobs.length||new Set(rows.map(r=>r.id)).size!==jobs.length)return false
 for(const [i,r] of rows.entries()){const a=jobs[i];if(!r||Object.keys(r).sort().join(',')!=='afterSha256,beforeSha256,digest,id,target'||!(/^[a-f0-9-]{36}$/).test(r.id)||r.target!==a.target||r.beforeSha256!==await sha(a.before)||r.afterSha256!==await sha(a.replacement)||r.digest!==await sha(JSON.stringify([r.id,r.target,r.beforeSha256,r.afterSha256])))return false}
 return true
}
export async function runReviewedArtifactPackageWorkers(c:import('./mixedSourceAssemblyProof').ReviewedArtifactModuleCandidate,ctx:import('./mixedSourceAssemblyProof').ReviewedArtifactModuleContext,onStart:(id:string)=>void){
 const {verifyReviewedArtifactModulePackage}=await import('./mixedSourceAssemblyProof')
 if(!await verifyReviewedArtifactModulePackage(c,ctx))throw Error('Approve the exact current reviewed artifact package before assigning Neo.')
 const rows:GlslLoaderWorkerReceipt[]=[]
 for(const a of artifactPackageAssignments(c)){
  if(!ctx.current()||ctx.signal.aborted)throw Error('Reviewed artifact package scope changed.')
  const id=crypto.randomUUID(),beforeSha256=await sha(a.before)
  const returned=await runDisposableNeoWorker<{id:string;code:string;beforeSha256:string;afterSha256:string}>({createWorker:()=>new Worker(new URL('./dojoLeafAssignment.worker.ts',import.meta.url),{type:'module'}),requestId:id,payload:{requestId:id,id:a.target,before:a.before,replacement:a.replacement,beforeSha256},deadlineMs:10000,signal:ctx.signal,errorMessage:'Reviewed artifact Neo worker unavailable.',validateProgress:p=>JSON.stringify(p)===JSON.stringify({phase:'started',id:a.target}),onProgress:()=>onStart(id),extractResult:d=>d.result as {id:string;code:string;beforeSha256:string;afterSha256:string}|undefined})
  if(returned.id!==a.target||returned.code!==a.replacement||returned.beforeSha256!==beforeSha256||returned.afterSha256!==await sha(a.replacement))throw Error('Independent artifact Neo return verification failed.')
  const r={id,target:a.target,beforeSha256,afterSha256:returned.afterSha256};rows.push({...r,digest:await sha(JSON.stringify([r.id,r.target,r.beforeSha256,r.afterSha256]))})
 }
 if(!await verifyReviewedArtifactPackageWorkers(c,rows)||!await verifyReviewedArtifactModulePackage(c,ctx))throw Error('Reviewed artifact approval changed after assigned Neo work.')
 return rows
}
