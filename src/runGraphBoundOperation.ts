import {canonicalJson,sha256} from './releaseProtocol'
import {buildGraphOperationDag,type GraphDagInput} from './graphOperationDagPlan'
import {runCandidateDagKernel} from './graphOperationDagKernel'
import {assertGraphBoundCandidateCurrent} from './graphExecutionAdmission'
import {runGraphAtomicModuleCandidate,type GraphBoundContext} from './runGraphAtomicModuleCandidate'
import type {GraphOperationRequest} from './graphOperationCatalog'
import type {ArchivedModuleCreation} from './ownerModuleCreationArchive'
import {safeGraphOperationBlocker} from './graphOperationBlocker'
const drivers=new Map<string,{run:typeof runGraphAtomicModuleCandidate;supportsPrerequisites:boolean}>([['axiom.component-model-candidate.v1',{run:runGraphAtomicModuleCandidate,supportsPrerequisites:false}]])
type Note={leaf:string;operationId:string;candidateDigest:string;bindingReceiptDigest:string;typedInputDigest:string;compileAuthorized:false;publishAuthorized:false}
/** Actual protected operation coordinator. Current catalog contains one source
 * module candidate adapter. Other qualified leaves can join through reviewed
 * distinct drivers, never via arbitrary code or a generic fallback. */
export async function coordinateGraphBoundCandidates(target:string,inputs:ReadonlyMap<string,unknown>,context:GraphBoundContext){
 const check=()=>{if(!context.current()||context.signal.aborted)throw Error('Owner or operation scope changed. No candidate adopted.')};check();const draft=await context.readDraft();check();if(context.expectedMatrixRevision!==undefined&&draft.revision!==context.expectedMatrixRevision)throw Error('Reviewed Matrix revision changed. Replan the exact operation. No worker assigned.')
 const admitted=await buildGraphOperationDag(draft,target,inputs,context.owner,context.graph),artifacts=new Map<string,ArchivedModuleCreation>(),reasons=new Map<string,string>();check()
 const pinned=async()=>{check();const current=await context.readDraft();check();if(current.revision!==draft.revision||await sha256(JSON.stringify(current))!==admitted.matrixDigest)throw Error('Matrix draft changed. No parent candidate adopted.')}
 // A separate qualified module adapter is the only supported production binding today.
 // Refuse unimplemented executor composition before starting any worker.
 if(admitted.plan.nodes.some(n=>!drivers.has(n.recipe)||n.deps.length&&!drivers.get(n.recipe)!.supportsPrerequisites))throw Error('Exact operation adapter or prerequisite receipt composition unavailable. No worker assigned.')
 const run=await runCandidateDagKernel<GraphDagInput,Note>(target,admitted.requiredIds,admitted.plan,{
  async run(action,worker){try{await pinned();const record=await drivers.get(action.node.recipe)!.run({kind:'graph-operation-run',leaf:action.node.id,input:action.node.input.typedInput},{...context,signal:worker.signal,onDispatch:(id,role)=>{worker.observeWorkerStart();context.onDispatch?.(id,role)}});await pinned();if(!record.binding)throw Error('Required scoped receipt absent.');artifacts.set(action.node.id,record);return {status:'verified',note:{leaf:action.node.id,operationId:action.node.recipe,candidateDigest:record.candidateDigest,bindingReceiptDigest:record.binding.receiptDigest,typedInputDigest:action.node.input.inputDigest,compileAuthorized:false,publishAuthorized:false}}}catch(error){const reason=safeGraphOperationBlocker(error);if(reason)reasons.set(action.node.id,reason);throw error}},
  async verify(action,result){try{if(result.status!=='verified')return false;await pinned();const n=result.note,artifact=artifacts.get(action.node.id),record=await context.archive.read(n.candidateDigest);if(!artifact||!record||!record.binding||n.leaf!==action.node.id||n.operationId!==action.node.recipe||n.typedInputDigest!==action.node.input.inputDigest||n.bindingReceiptDigest!==record.binding.receiptDigest||n.bindingReceiptDigest!==artifact.binding?.receiptDigest||n.compileAuthorized!==false||n.publishAuthorized!==false||await sha256(canonicalJson(action.node.input.typedInput))!==n.typedInputDigest)return false;await assertGraphBoundCandidateCurrent(record,{owner:context.owner,draft,graph:context.graph});await pinned();return true}catch{return false}}
 },{signal:context.signal,isCurrent:context.current})
 await pinned();const single=run.rollup&&artifacts.size===1?artifacts.values().next().value:undefined
 const candidate=single??null,compileRequest=candidate?{kind:'exact-module-candidate' as const,digest:candidate.candidateDigest,revision:candidate.candidate.revision,tree:candidate.candidate.tree,graphRollupDigest:run.rollup!.digest,requiresExplicitCompile:true,publishAuthorized:false as const}:null
 return {...run,candidate,compileRequest,blocker:run.stoppedAt?reasons.get(run.stoppedAt)??null:null,assemblyStatus:candidate?'single-exact-candidate-ready' as const:run.rollup?'combined-candidate-assembly-unavailable' as const:'blocked' as const}
}
/** Preserve the established Dojo single-operation command and archive return contract. */
export async function runGraphBoundOperation(request:Extract<GraphOperationRequest,{kind:'graph-operation-run'}>,context:GraphBoundContext){
 const result=await coordinateGraphBoundCandidates(request.leaf,new Map([[request.leaf,request.input]]),context)
 if(!result.candidate||!result.rollup)throw Error(result.blocker??('Graph operation blocked: '+(result.stoppedAt??request.leaf)+' · '+result.report.outcomes.flatMap(o=>'code' in o?[o.nodeId+':'+o.code]:[]).join('; ')+'. No parent candidate adopted; inspect exact required receipts.'))
 return result.candidate
}
