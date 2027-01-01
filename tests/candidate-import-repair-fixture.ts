import {original} from '../src/builderData'
import {EMPTY_MATRIX_DRAFT} from '../src/matrixGraphDraft'
import {admitGraphExecutionClosure} from '../src/graphExecutionAdmission'
import {openOwnerDojoTranscript} from '../src/ownerDojoTranscript'
import {runGraphBoundSourceLeafOperation} from '../src/runGraphBoundSourceLeafOperation'
import {SOURCE_LEAF_OPERATION_TARGET,SOURCE_LEAF_OPERATION_INPUT} from '../src/sourceLeafOperationDescriptor'
import {SOURCE_ASSEMBLY_TARGET,SOURCE_ASSEMBLY_INPUT} from '../src/sourceAssemblyOperationDescriptor'
import {runGraphBoundSourceAssembly} from '../src/runGraphBoundSourceAssembly'
import {compileGraphBoundSourceCandidate} from '../src/graphBoundSourceCompileAdmission'
import {repairGraphBoundFailedCandidate} from '../src/runCandidateImportRepair'
import {verifyCandidateRepairLink} from '../src/candidateRepairLink'
import type {SourceModuleGraph} from '../src/sourceModuleGraph'
import type {SourceLeafEvent} from '../src/runDojoSourceLeafPlan'
import type {SourceFile} from '../src/protectedSystemProject'
import type {BrowserSourceSnapshot} from '../src/browserSystemSource'
import type {LeafCandidate,LeafCompileReceipt,LeafEditIntent} from '../src/dojoSourceLeafPlan'
const owner='fixture-owner',current=()=>true,signal=new AbortController().signal
const denied=async(fn:()=>Promise<unknown>)=>{try{await fn();return false}catch{return true}}
async function run(graph:SourceModuleGraph,files:SourceFile[],edits:LeafEditIntent[]){
 const archive=await openOwnerDojoTranscript(owner,current),events:SourceLeafEvent[]=[];let drift=false,compiles=0,waits=0
 const sourcePorts={snapshot:async()=>({revision:drift?'f'.repeat(40):graph.revision,tree:graph.tree,files:files.map(f=>({path:f.path,blob:f.blob}))}),file:async(_s:BrowserSourceSnapshot,path:string)=>files.find(f=>f.path===path)!},ctx={owner,site:original,graph,current,signal,archive,readDraft:async()=>EMPTY_MATRIX_DRAFT,admit:admitGraphExecutionClosure,sourcePorts,onEvent:(e:SourceLeafEvent)=>events.push(e),qualify:async(c:LeafCandidate)=>{compiles++;return await (window as unknown as {qualifyFixture:(c:LeafCandidate)=>Promise<LeafCompileReceipt>}).qualifyFixture(c)},waitBeforeCompile:async()=>{waits++}}
 try{const first=await runGraphBoundSourceLeafOperation({leaf:SOURCE_LEAF_OPERATION_TARGET,input:{schema:SOURCE_LEAF_OPERATION_INPUT,edits:[edits[0]]}},ctx),second=await runGraphBoundSourceLeafOperation({leaf:SOURCE_LEAF_OPERATION_TARGET,input:{schema:SOURCE_LEAF_OPERATION_INPUT,edits:[edits[1]]}},ctx),assembled=await runGraphBoundSourceAssembly({leaf:SOURCE_ASSEMBLY_TARGET,input:{schema:SOURCE_ASSEMBLY_INPUT,children:[first,second].map(r=>({kind:'source-leaf',digest:r.binding!.candidateDigest}))}},ctx),digest=assembled.assemblyBinding!.candidateDigest
  const notCompiled=await denied(()=>repairGraphBoundFailedCandidate(digest,ctx));const failed=await compileGraphBoundSourceCandidate(digest,ctx);if(!failed.receipt?.candidateRepair)throw Error('Fixture expected candidate-local repair proposal.');const forged=structuredClone(failed);forged.receipt!.candidateRepair!.candidateFileSha256='0'.repeat(64)
  const forgedRejected=await denied(()=>repairGraphBoundFailedCandidate(digest,{...ctx,archive:{...archive,loadCandidateByDigest:async d=>d===digest?forged:archive.loadCandidateByDigest(d)}}));drift=true;const staleRejected=await denied(()=>repairGraphBoundFailedCandidate(digest,ctx));drift=false
  const repaired=await repairGraphBoundFailedCandidate(digest,ctx),retained=await archive.loadCandidateByDigest(digest),readback=await archive.loadCandidateByDigest(repaired.candidateRepairLink!.resultCandidateDigest),furtherRejected=await denied(()=>repairGraphBoundFailedCandidate(repaired.candidateRepairLink!.resultCandidateDigest,ctx)),badLink=structuredClone(repaired);badLink.candidateRepairLink!.originalCompiler.outputDigest='0'.repeat(64);const tamperedLineage=!await verifyCandidateRepairLink(owner,badLink,badLink.candidateRepairLink)
  return {notCompiled,failed,forgedRejected,staleRejected,repaired,retained,readback,furtherRejected,tamperedLineage,events,compiles,waits}
 }finally{archive.close()}
}
async function recover(d:string){const a=await openOwnerDojoTranscript(owner,current);try{return await a.loadCandidateByDigest(d)}finally{a.close()}}
Object.assign(window,{runCandidateImportRepair:run,recoverCandidateImportRepair:recover})
