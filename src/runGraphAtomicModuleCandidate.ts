import {digestSource,readBrowserSourceSnapshot,readBrowserSourceFile} from './browserSystemSource'
import {matrixDraftRows,type MatrixDraft} from './matrixGraphDraft'
import {requireGraphOperationInput,type GraphOperationRequest} from './graphOperationCatalog'
import {makeGraphOperationReceipt,graphOperationInputDigest} from './graphOperationReceipt'
import type {SourceModuleGraph} from './sourceModuleGraph'
import {admitGraphExecutionClosure,graphExecutionBlockers,assertGraphBoundCandidateCurrent} from './graphExecutionAdmission'
import type {ArchivedModuleCreation} from './ownerModuleCreationArchive'
const sha=(x:string)=>digestSource('SHA-256',new TextEncoder().encode(x))
type Archive={save:(v:ArchivedModuleCreation)=>Promise<void>;read:(digest:string)=>Promise<ArchivedModuleCreation|null>}
export type GraphBoundContext={owner:string;graph:SourceModuleGraph;readDraft:()=>Promise<MatrixDraft>;archive:Archive;current:()=>boolean;signal:AbortSignal;expectedMatrixRevision?:number;onDispatch?:(id:string,role:'synthesis'|'artifact')=>void;sourcePorts?:{snapshot:typeof readBrowserSourceSnapshot;file:typeof readBrowserSourceFile}}
/** Scope supplied by the existing protected owner workspace; untrusted input never selects a repository, backend or source authority. */
export async function runGraphAtomicModuleCandidate(request:Extract<GraphOperationRequest,{kind:'graph-operation-run'}>,context:GraphBoundContext){
 const check=()=>{if(!context.current()||context.signal.aborted)throw Error('Owner or operation scope changed. No candidate adopted.')};check()
 const draft=await context.readDraft();check();if(context.expectedMatrixRevision!==undefined&&draft.revision!==context.expectedMatrixRevision)throw Error('Reviewed Matrix revision changed. Replan the exact operation. No worker assigned.');const admission=admitGraphExecutionClosure(draft,request.leaf,new Map([[request.leaf,request.input]]));if(!admission.admitted)throw Error('Executable qualification blocked: '+graphExecutionBlockers(admission));if(admission.operations.length!==1||admission.operations[0].leaf!==request.leaf)throw Error('Only one exact atomic operation is supported. Required operation receipts must be separately qualified.')
 const {descriptor,intent}=requireGraphOperationInput(request.leaf,request.input)
 const rows=matrixDraftRows(draft),byId=new Map(rows.map(r=>[r[0],r])),byParent=new Map(rows.flatMap(r=>r[3].map(c=>[c,r[0]] as const))),leaf=byId.get(descriptor.leaf)
 if(!leaf||leaf[3].length||leaf[4]||leaf[5].length)throw Error('Operation target no longer has the reviewed atomic contract. No worker assigned.')
 const ancestorIds:string[]=[];for(let id:string|undefined=leaf[0];id;id=byParent.get(id))ancestorIds.unshift(id)
 if(ancestorIds[0]!=='site-root'||!ancestorIds.includes('design-1'))throw Error('Exact protected operation ancestry unavailable.')
 const matrixDigest=await sha(JSON.stringify(draft)),inputDigest=await graphOperationInputDigest(intent),sourceRevision=context.graph.revision,sourceTree=context.graph.tree;check()
 const pinned=async()=>{check();const latest=await context.readDraft();check();if(latest.revision!==draft.revision||await sha(JSON.stringify(latest))!==matrixDigest)throw Error('Matrix draft changed. Replan the exact operation; no candidate adopted.')}
 await pinned();const executor=await descriptor.load();await pinned()
 const artifact=await executor.runNeoComponentModel(context.owner,context.graph,intent,context.current,context.signal,(id,role)=>context.onDispatch?.(id,role),context.sourcePorts)
 await pinned();if(artifact.candidate.revision!==sourceRevision||artifact.candidate.tree!==sourceTree)throw Error('Source scope changed; candidate rejected.')
 const binding=await makeGraphOperationReceipt(descriptor.leaf,draft.revision,matrixDigest,ancestorIds,artifact)
 if(binding.inputDigest!==inputDigest)throw Error('Graph operation input changed; candidate rejected.')
 const existing=await context.archive.read(artifact.candidateDigest);await pinned();if(existing?.binding){if(existing.binding.matrixDigest!==matrixDigest||existing.binding.inputDigest!==inputDigest||existing.binding.leaf!==descriptor.leaf)throw Error('An existing exact candidate has different graph binding. No evidence overwritten.');return existing}
 const record={...artifact,binding};await assertGraphBoundCandidateCurrent(record,{owner:context.owner,draft,graph:context.graph});await pinned();await context.archive.save(record);check();const saved=await context.archive.read(artifact.candidateDigest);await pinned()
 if(!saved||saved.binding?.receiptDigest!==binding.receiptDigest)throw Error('Graph operation receipt checkpoint readback differs.')
 return saved
}
