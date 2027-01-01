import {readBrowserSourceSnapshot,readBrowserSourceFile,digestSource} from './browserSystemSource'
import {sourceFunctionById,type SourceModuleGraph} from './sourceModuleGraph'
import {runDisposableNeoWorker} from './neoWorkerPool'
import {runDojoModuleCreation,type ModuleCreationArtifact} from './runDojoModuleCreation'
import {validComponentModelIntent,verifyComponentModelOutput,modelModulePath,componentModelPathOccupied,modelExportName,type ComponentModelIntent,type ComponentModelArtifact,type ComponentModelEvidence} from './componentModelSynthesis'
import type {NewModuleCandidate} from './sourceModuleCreation'
const sha=(s:string)=>digestSource('SHA-256',new TextEncoder().encode(s))
const schema='ourstudio.component-model-synthesis.v1' as const
const receipt=(workerId:string,goalDigest:string,contentDigest:string,candidateDigest:string)=>sha(JSON.stringify([schema,workerId,goalDigest,contentDigest,candidateDigest]))
/** Scope-bound synthesis evidence is validated again on encrypted archive readback. */
export async function verifyComponentModelEvidence(candidate:NewModuleCandidate,digest:string,evidence:unknown,workerIds:string[],before:string):Promise<boolean>{
 if(!evidence||typeof evidence!=='object'||Array.isArray(evidence)||Object.keys(evidence).sort().join(',')!=='contentDigest,goal,goalDigest,receiptDigest,schema,workerId')return false
 const e=evidence as ComponentModelEvidence
 try{return e.schema===schema&&typeof e.workerId==='string'&&/^[a-f0-9-]{36}$/.test(e.workerId)&&!workerIds.includes(e.workerId)&&verifyComponentModelOutput(e.goal,{path:candidate.creation.path,content:candidate.creation.content})&&candidate.importer.replacement==='export { '+modelExportName(e.goal)+' } from "./'+e.goal.name+'";\n'+before&&candidate.importer.beforeSha256===await sha(before)&&e.goalDigest===await sha(JSON.stringify(e.goal))&&e.contentDigest===candidate.creation.sha256&&e.contentDigest===await sha(candidate.creation.content)&&e.receiptDigest===await receipt(e.workerId,e.goalDigest,e.contentDigest,digest)}catch{return false}
}
/** Synthesize a new self-contained typed view-model module, then reuse the
 * existing one-module candidate lane. The first source range is extended only
 * with an exact re-export; original bytes and existing behavior are retained. */
export async function runNeoComponentModel(owner:string,graph:SourceModuleGraph,intent:ComponentModelIntent,current:()=>boolean,signal:AbortSignal,onStart:(id:string,role:'synthesis'|'artifact')=>void,ports={snapshot:readBrowserSourceSnapshot,file:readBrowserSourceFile}):Promise<ModuleCreationArtifact&{synthesis:ComponentModelEvidence}>{
 const check=()=>{if(!current()||signal.aborted)throw Error('Owner or source scope changed. No candidate adopted.')}
 check();if(!validComponentModelIntent(intent))throw Error('Typed component model goal not admitted.')
 const goal=structuredClone(intent.goal),exact=sourceFunctionById(graph,intent.importerId),path=modelModulePath(goal)
 if(!exact||exact.start!==0||exact.path===path)throw Error('Select an exact first source range of the existing component importer.')
 const snap=await ports.snapshot(signal);check()
 if(snap.revision!==graph.revision||snap.tree!==graph.tree||componentModelPathOccupied(path,p=>snap.files.some(f=>f.path.toLowerCase()===p)||Boolean(graph.inventory?.some(f=>f.path.toLowerCase()===p))))throw Error('Stale graph or creation path collision.')
 const source=await ports.file(snap,exact.path,signal);check()
 const before=source.text.slice(exact.start,exact.end)
 if(source.blob!==exact.blob||await sha(before)!==exact.sha256||/^\s*#!/.test(source.text)||/(?:^|\n)\s*(?:["']use\s|\/\/\s*@ts-(?:no)?check\b)/.test(source.text)||source.text.charCodeAt(0)===0xfeff)throw Error('Importer first range is not safe for an additive re-export.')
 const workerId=crypto.randomUUID(),output=await runDisposableNeoWorker<ComponentModelArtifact>({
  createWorker:()=>new Worker(new URL('./neoComponentModel.worker.ts',import.meta.url),{type:'module',name:'Neo typed component model synthesis'}),
  requestId:workerId,payload:{requestId:workerId,goal},deadlineMs:10000,signal,errorMessage:'Neo typed component synthesis unavailable.',validateProgress:p=>JSON.stringify(p)===JSON.stringify({phase:'started'}),onProgress:()=>onStart(workerId,'synthesis'),extractResult:result=>result.result as ComponentModelArtifact|undefined
 })
 check();if(!verifyComponentModelOutput(goal,output))throw Error('Neo source failed independent typed-contract verification.')
 const replacement='export { '+modelExportName(goal)+' } from "./'+goal.name+'";\n'+before
 const artifact=await runDojoModuleCreation(owner,graph,{path:output.path,content:output.content,importer:{id:intent.importerId,code:replacement}},current,signal,id=>onStart(id,'artifact'),ports)
 check();if(artifact.candidate.importer.replacement!==replacement||artifact.before!==before||artifact.candidate.creation.content!==output.content)throw Error('Candidate readback changed after synthesis.')
 const goalDigest=await sha(JSON.stringify(goal)),contentDigest=await sha(output.content),synthesis:ComponentModelEvidence={schema,goal,workerId,goalDigest,contentDigest,receiptDigest:await receipt(workerId,goalDigest,contentDigest,artifact.candidateDigest)}
 if(!await verifyComponentModelEvidence(artifact.candidate,artifact.candidateDigest,synthesis,artifact.workers.map(w=>w.id),artifact.before))throw Error('Synthesis evidence failed independent verification.')
 check();return {...artifact,synthesis}
}
