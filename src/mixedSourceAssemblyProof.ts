import {canonicalJson,sha256} from './releaseProtocol'
import {verifySourceLeafGraphBinding,sourceLeafOperationIntent} from './sourceLeafGraphOperationReceipt'
import {verifyGraphOperationReceipt} from './graphOperationReceipt'
import {verifyComponentModelEvidence} from './runNeoComponentModel'
import {newModuleIdentity,validNewModuleCandidate} from './sourceModuleCreation'
import {gitSourceBlob} from './browserSystemSource'
import {admitGraphExecutionClosure} from './graphExecutionAdmission'
import {EMPTY_MATRIX_DRAFT} from './matrixGraphDraft'
import {readSourceAssemblyFiles} from './sourceAssemblyFiles'
import {sourceFunctionById,type SourceModuleGraph} from './sourceModuleGraph'
import {componentModelPathOccupied} from './componentModelSynthesis'
import type {MixedSourceAssembly,MixedSourceScope} from './mixedSourceAssembly'
/** The authorized browser independently verifies the current private Matrix and
 * site scope. Native receives only exact approved child artifact receipts, not
 * private draft contents. Reconstruct canonical atomic contracts and bytes. */
export async function verifyMixedSourceProof(owner:string,assembly:MixedSourceAssembly,graph:SourceModuleGraph,ports:MixedSourceScope['sourcePorts'],signal:AbortSignal){
 try{
 const {digest,...body}=assembly,s=assembly.input.source,m=assembly.input.module,b=s.binding,mb=m.binding,c=m.candidate,synthesis=m.synthesis,ownerScope=await sha256(owner)
 if(!owner||signal.aborted||Object.keys(assembly).sort().join(',')!=='compileAuthorized,created,digest,files,input,matrixDigest,matrixRevision,ownerScope,publishAuthorized,schema,sourceRevision,sourceTree,status'||assembly.schema!=='ourstudio.mixed-source-assembly.v1'||Object.keys(assembly.input).sort().join(',')!=='module,schema,source'||Object.keys(s).sort().join(',')!=='before,binding,candidate'||Object.keys(m).sort().join(',')!=='before,binding,candidate,candidateDigest,synthesis,workers'||assembly.input.schema!=='ourstudio.mixed-source-assembly-input.v1'||assembly.status!=='candidate-verified-not-compiled'||assembly.compileAuthorized!==false||assembly.publishAuthorized!==false||digest!==await sha256(canonicalJson(body))||ownerScope!==assembly.ownerScope||!b||s.repairBinding||s.candidateRepairLink||s.assemblyBinding||!mb||!synthesis||!validNewModuleCandidate(c)||c.ownerScope!==ownerScope||m.candidateDigest!==await sha256(newModuleIdentity(c))||!await verifySourceLeafGraphBinding(owner,s,b)||!await verifyGraphOperationReceipt(m,mb)||!await verifyComponentModelEvidence(c,m.candidateDigest,synthesis,m.workers.map(w=>w.id),m.before))return false
 const workerIds=[b.worker.executionId,synthesis.workerId,...m.workers.map(w=>w.id)],e=s.candidate.edits[0],create=m.workers[0],importer=m.workers[1]
 if(m.workers.length!==2||new Set(workerIds).size!==4||create.digest!==await sha256(JSON.stringify([create.id,'create:'+c.creation.path,await sha256(''),c.creation.sha256]))||importer.digest!==await sha256(JSON.stringify([importer.id,c.importer.id,c.importer.beforeSha256,await sha256(c.importer.replacement)]))||await sha256(c.creation.content)!==c.creation.sha256||await gitSourceBlob(c.creation.content)!==c.creation.blob||s.candidate.edits.length!==1||new Set([e.path,c.importer.path,c.creation.path].map(x=>x.toLowerCase())).size!==3)return false
 if(!Number.isSafeInteger(assembly.matrixRevision)||assembly.matrixRevision<0||!/^[a-f0-9]{64}$/.test(assembly.matrixDigest)||[b,mb].some(x=>x.ownerScope!==ownerScope||x.matrixRevision!==assembly.matrixRevision||x.matrixDigest!==assembly.matrixDigest||x.sourceRevision!==assembly.sourceRevision||x.sourceTree!==assembly.sourceTree)||graph.revision!==assembly.sourceRevision||graph.tree!==assembly.sourceTree)return false
 for(const [leaf,input] of [[b.leaf,sourceLeafOperationIntent(s.candidate)],[mb.leaf,{goal:synthesis.goal,importerId:c.importer.id}]] as const){const a=admitGraphExecutionClosure(EMPTY_MATRIX_DRAFT,leaf,new Map([[leaf,input]]));if(!a.admitted||a.requiredIds.length!==1||a.operations.length!==1||a.operations[0].leaf!==leaf)return false}
 for(const edit of [e,c.importer]){const exact=sourceFunctionById(graph,edit.id);if(!exact||exact.path!==edit.path||exact.blob!==edit.blob||exact.start!==edit.start||exact.end!==edit.end||exact.sha256!==edit.beforeSha256)return false}
 const snap=await ports.snapshot(signal);if(snap.revision!==graph.revision||snap.tree!==graph.tree||componentModelPathOccupied(c.creation.path,p=>snap.files.some(f=>f.path.toLowerCase()===p)))return false
 const edits=[e,c.importer].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0),files=await readSourceAssemblyFiles({schema:'ourstudio.source-leaf-candidate.v2',repository:c.repository,ownerScope,revision:c.revision,tree:c.tree,edits},{...s.before,[c.importer.id]:m.before},signal,ports)
 const creation={path:c.creation.path,blob:c.creation.blob,sha256:c.creation.sha256,mode:'100644'}
 return !signal.aborted&&canonicalJson(files)===canonicalJson(assembly.files)&&canonicalJson(creation)===canonicalJson(assembly.created)
 }catch{return false}
}
