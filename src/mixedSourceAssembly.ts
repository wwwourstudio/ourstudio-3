import {canonicalJson,sha256} from './releaseProtocol'
import {validLeafCompileReceipt,type LeafCompileReceipt} from './dojoSourceLeafPlan'
import {type ArchivedModuleCreation} from './ownerModuleCreationArchive'
import {type StoredLeafCandidate} from './ownerDojoTranscript'
import {type MatrixDraft} from './matrixGraphDraft'
import {type Site} from './builderData'
import {type SourceModuleGraph} from './sourceModuleGraph'
import {assertGraphBoundCandidateCurrent,admitGraphExecutionClosure} from './graphExecutionAdmission'
import {assertSourceLeafGraphBoundCandidateCurrent} from './runGraphBoundSourceLeafOperation'
import {readSourceAssemblyFiles,type AssemblyPorts} from './sourceAssemblyFiles'
import {type AssemblyFileEvidence} from './sourceAssemblyReceipt'
import {gitSourceBlob} from './browserSystemSource'
import {componentModelPathOccupied} from './componentModelSynthesis'
const hex=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const length=(v:unknown)=>new TextEncoder().encode(JSON.stringify(v)).length
export type MixedSourceAssemblyInput={schema:'ourstudio.mixed-source-assembly-input.v1';source:StoredLeafCandidate;module:ArchivedModuleCreation}
export type MixedSourceScope={owner:string;site:Site;graph:SourceModuleGraph;readDraft:()=>Promise<MatrixDraft>;current:()=>boolean;signal:AbortSignal;sourcePorts:AssemblyPorts}
export type MixedSourceAssembly={schema:'ourstudio.mixed-source-assembly.v1';ownerScope:string;sourceRevision:string;sourceTree:string;matrixRevision:number;matrixDigest:string;input:MixedSourceAssemblyInput;files:AssemblyFileEvidence[];created:{path:string;blob:string;sha256:string;mode:'100644'};status:'candidate-verified-not-compiled';compileAuthorized:false;publishAuthorized:false;digest:string}
export type MixedSourceCompileReceipt=Pick<LeafCompileReceipt,'status'|'total'|'diagnostics'|'outputDigest'>&{schema:'ourstudio.mixed-source-assembly-compile.v1';assemblyDigest:string;sourceRevision:string;sourceTree:string;manifestDigest:string;sourceChanged:false;publishAuthorized:false}
/** A bounded Dojo composition of two existing, independently qualified atomic
 * receipts. This is neither a generic module compiler nor a leaf operation. */
export async function reviewMixedSourceAssembly(raw:MixedSourceAssemblyInput,ctx:MixedSourceScope):Promise<MixedSourceAssembly>{
 const check=()=>{if(!ctx.owner||!ctx.current()||ctx.signal.aborted)throw Error('Mixed assembly owner scope changed.')};check()
 if(!raw||Object.keys(raw).sort().join(',')!=='module,schema,source'||raw.schema!=='ourstudio.mixed-source-assembly-input.v1'||length(raw)>400000)throw Error('Exactly one independently qualified module and source replacement required.')
 const selected=structuredClone(raw),s=selected.source,m=selected.module
 if(!s?.binding||s.repairBinding||s.candidateRepairLink||s.assemblyBinding||s.candidate.edits.length!==1||!m?.binding||!m.synthesis)throw Error('Only independently verified atomic child receipts can be assembled.')
 const input:MixedSourceAssemblyInput={schema:selected.schema,source:{candidate:s.candidate,before:s.before,binding:s.binding},module:{candidate:m.candidate,candidateDigest:m.candidateDigest,before:m.before,workers:m.workers,synthesis:m.synthesis,binding:m.binding}}
 const draft=await ctx.readDraft(),matrixDigest=await sha256(JSON.stringify(draft)),ownerScope=await sha256(ctx.owner);check()
 await assertSourceLeafGraphBoundCandidateCurrent(s,{...ctx,expectedMatrixRevision:draft.revision,admit:admitGraphExecutionClosure})
 await assertGraphBoundCandidateCurrent(m,{owner:ctx.owner,draft,graph:ctx.graph});check()
 const e=s.candidate.edits[0],c=m.candidate
 if(new Set([s.binding.worker.executionId,m.synthesis.workerId,...m.workers.map(w=>w.id)]).size!==4||s.binding.ownerScope!==ownerScope||m.binding.ownerScope!==ownerScope||s.binding.matrixDigest!==matrixDigest||m.binding.matrixDigest!==matrixDigest||s.binding.matrixRevision!==draft.revision||m.binding.matrixRevision!==draft.revision||s.candidate.revision!==c.revision||s.candidate.tree!==c.tree||[e.path,c.importer.path,c.creation.path].map(p=>p.toLowerCase()).length!==new Set([e.path,c.importer.path,c.creation.path].map(p=>p.toLowerCase())).size)throw Error('Mixed children must share one exact owner, Matrix and source tree; source/importer/creation paths must be distinct.')
 const snap=await ctx.sourcePorts.snapshot(ctx.signal)
 if(snap.revision!==ctx.graph.revision||snap.tree!==ctx.graph.tree||componentModelPathOccupied(c.creation.path,p=>snap.files.some(f=>f.path.toLowerCase()===p)))throw Error('Pinned source tree or creation path changed.')
 const edits=[e,c.importer].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0),before={...s.before,[c.importer.id]:m.before}
 const files=await readSourceAssemblyFiles({schema:'ourstudio.source-leaf-candidate.v2',repository:c.repository,ownerScope,revision:c.revision,tree:c.tree,edits},before,ctx.signal,ctx.sourcePorts)
 const latest=await ctx.readDraft(),end=await ctx.sourcePorts.snapshot(ctx.signal);check()
 if(latest.revision!==draft.revision||await sha256(JSON.stringify(latest))!==matrixDigest||end.revision!==snap.revision||end.tree!==snap.tree||await gitSourceBlob(c.creation.content)!==c.creation.blob)throw Error('Mixed assembly scope changed before review.')
 const body:Omit<MixedSourceAssembly,'digest'>={schema:'ourstudio.mixed-source-assembly.v1',ownerScope,sourceRevision:c.revision,sourceTree:c.tree,matrixRevision:draft.revision,matrixDigest,input,files,created:{path:c.creation.path,blob:c.creation.blob,sha256:c.creation.sha256,mode:'100644'},status:'candidate-verified-not-compiled',compileAuthorized:false,publishAuthorized:false}
 return {...body,digest:await sha256(canonicalJson(body))}
}
export async function verifyMixedSourceAssembly(raw:MixedSourceAssembly,ctx:MixedSourceScope){try{return canonicalJson(raw)===canonicalJson(await reviewMixedSourceAssembly(raw.input,ctx))}catch{return false}}
export function validMixedSourceCompileReceipt(raw:unknown,assembly:Pick<MixedSourceAssembly,'digest'|'sourceRevision'|'sourceTree'>):raw is MixedSourceCompileReceipt{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).sort().join(',')!=='assemblyDigest,diagnostics,manifestDigest,outputDigest,publishAuthorized,schema,sourceChanged,sourceRevision,sourceTree,status,total')return false
 const r=raw as MixedSourceCompileReceipt
 return r.schema==='ourstudio.mixed-source-assembly-compile.v1'&&r.assemblyDigest===assembly.digest&&r.sourceRevision===assembly.sourceRevision&&r.sourceTree===assembly.sourceTree&&hex(r.manifestDigest)&&r.sourceChanged===false&&r.publishAuthorized===false&&validLeafCompileReceipt({schema:'ourstudio.source-leaf-compile.v1',revision:r.sourceRevision,tree:r.sourceTree,candidateDigest:r.assemblyDigest,status:r.status,total:r.total,diagnostics:r.diagnostics,outputDigest:r.outputDigest,sourceChanged:false})
}
