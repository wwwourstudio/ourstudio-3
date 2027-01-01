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
