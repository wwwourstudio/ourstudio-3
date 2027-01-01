import {copyScope} from './localCopyEdit'
import type {Site} from './builderData'
import {readBrowserSourceSnapshot,readBrowserSourceFile} from './browserSystemSource'
import {canonicalJson,sha256} from './releaseProtocol'
import {matrixDraftRows,matrixScope,validateMatrixDraft,type MatrixDraft} from './matrixGraphDraft'
import {bindOwnerLeafPlan,leafCandidateIdentity} from './dojoSourceLeafPlan'
import {runDojoSourceLeafPlan,type SourceLeafEvent} from './runDojoSourceLeafPlan'
import {sourceFunctionById,type SourceModuleGraph} from './sourceModuleGraph'
import type {StoredLeafCandidate} from './ownerDojoTranscript'
import {SOURCE_LEAF_OPERATION,SOURCE_LEAF_OPERATION_TARGET,validSourceLeafOperationIntent,type SourceLeafOperationIntent} from './sourceLeafOperationDescriptor'
import {makeSourceLeafGraphBinding,verifySourceLeafGraphBinding,sourceLeafOperationAncestry,sourceLeafOperationIntent} from './sourceLeafGraphOperationReceipt'

/** Supplied by existing owner admission controller, not a prompt or browser field.
 * Root dispatch uses admitGraphExecutionClosure with the registered descriptor. */
type Admission={target:string;admitted:boolean;requiredIds:readonly string[];operations:readonly {id:string;leaf:string}[]}
type Scope={owner:string;site:Site;graph:SourceModuleGraph;readDraft:()=>Promise<MatrixDraft>;current:()=>boolean;signal:AbortSignal;expectedMatrixRevision?:number;admit:(draft:MatrixDraft,target:string,inputs:ReadonlyMap<string,unknown>)=>Admission}
type Archive={saveCandidate:(record:StoredLeafCandidate)=>Promise<void>;loadCandidateByDigest:(digest:string)=>Promise<StoredLeafCandidate|null>}
type Ports={snapshot:typeof readBrowserSourceSnapshot;file:typeof readBrowserSourceFile}
function check(ctx:Scope){if(!ctx.owner||!ctx.current()||ctx.signal.aborted)throw Error('Owner or graph operation scope changed. No candidate adopted.')}
async function pinAdmission(ctx:Scope,draft:MatrixDraft,intent:SourceLeafOperationIntent){
 if(ctx.expectedMatrixRevision!==undefined&&draft.revision!==ctx.expectedMatrixRevision)throw Error('Reviewed Matrix revision changed. Replan the exact operation. No worker assigned.')
 if(!validateMatrixDraft(draft)||matrixScope(SOURCE_LEAF_OPERATION_TARGET,draft)!=='protected'||draft.overrides.some(r=>r.id===SOURCE_LEAF_OPERATION_TARGET))throw Error('Exact protected source replacement contract unavailable.')
 const rows=matrixDraftRows(draft),leaf=rows.find(r=>r[0]===SOURCE_LEAF_OPERATION_TARGET),parents=new Map(rows.flatMap(r=>r[3].map(id=>[id,r[0]] as const))),ancestorIds:string[]=[]
 if(!leaf||leaf[3].length||leaf[4]||leaf[5].length)throw Error('Source replacement operation no longer atomic.')
 for(let id:string|undefined=leaf[0];id;id=parents.get(id))ancestorIds.unshift(id)
 if(canonicalJson(ancestorIds)!==canonicalJson(await sourceLeafOperationAncestry()))throw Error('Canonical operation ancestry changed.')
 const a=ctx.admit(draft,SOURCE_LEAF_OPERATION_TARGET,new Map([[SOURCE_LEAF_OPERATION_TARGET,intent]]))
 if(!a.admitted||a.target!==SOURCE_LEAF_OPERATION_TARGET||a.requiredIds.length!==1||a.requiredIds[0]!==SOURCE_LEAF_OPERATION_TARGET||a.operations.length!==1||a.operations[0].id!==SOURCE_LEAF_OPERATION||a.operations[0].leaf!==SOURCE_LEAF_OPERATION_TARGET)throw Error('Exact atomic replacement operation admission blocked. No worker assigned.')
 return {ancestorIds,matrixDigest:await sha256(JSON.stringify(draft))}
}
export async function assertSourceLeafGraphBoundCandidateCurrent(record:StoredLeafCandidate,ctx:Scope){
 check(ctx);if(!record.binding||record.candidate.edits.length!==1||!await verifySourceLeafGraphBinding(ctx.owner,record,record.binding))throw Error('Exact independently verified source replacement binding unavailable.')
 const intent=sourceLeafOperationIntent(record.candidate),draft=await ctx.readDraft(),pin=await pinAdmission(ctx,draft,intent),b=record.binding,c=record.candidate,e=c.edits[0],exact=sourceFunctionById(ctx.graph,e.id),scope=await copyScope(ctx.site,'system:ourstudio',0,ctx.owner)
 if(b.matrixRevision!==draft.revision||b.matrixDigest!==pin.matrixDigest||b.sourceRevision!==ctx.graph.revision||b.sourceTree!==ctx.graph.tree||c.revision!==ctx.graph.revision||c.tree!==ctx.graph.tree||!exact||exact.path!==e.path||exact.blob!==e.blob||exact.start!==e.start||exact.end!==e.end||exact.sha256!==e.beforeSha256||b.worker.receipt.scope.siteDigest!==scope.siteDigest||b.worker.receipt.scope.pageId!==scope.pageId)throw Error('Source replacement evidence is stale or scope changed.')
 check(ctx);return true
}
/** Existing exact LeafEditIntent primitive; no synthesis of unspecified source or direct publication. */
export async function runGraphBoundSourceLeafOperation(request:{leaf:string;input:unknown},ctx:Scope&{archive:Archive;onEvent?:(event:SourceLeafEvent)=>void;sourcePorts?:Ports}){
 check(ctx);if(request.leaf!==SOURCE_LEAF_OPERATION_TARGET||!validSourceLeafOperationIntent(request.input))throw Error('Select one exact authorized source leaf replacement. No worker assigned.')
 const intent=structuredClone(request.input),draft=await ctx.readDraft(),pin=await pinAdmission(ctx,draft,intent);check(ctx)
 const expected=bindOwnerLeafPlan(ctx.graph,intent.edits,await sha256(ctx.owner));if(!expected)throw Error('Source replacement is not an exact writable current audited leaf.')
 const expectedDigest=await sha256(leafCandidateIdentity(expected)),pinned=async()=>{check(ctx);const latest=await ctx.readDraft();if(latest.revision!==draft.revision||await sha256(JSON.stringify(latest))!==pin.matrixDigest)throw Error('Matrix draft changed. Replan exact operation.');check(ctx)}
 const existing=await ctx.archive.loadCandidateByDigest(expectedDigest);await pinned()
 if(existing?.binding){await assertSourceLeafGraphBoundCandidateCurrent(existing,ctx);return existing}
 if(existing?.receipt)throw Error('Existing compiled candidate has no matching graph-operation binding; preserve prior evidence.')
 const observed:SourceLeafEvent[]=[]
 const result=await runDojoSourceLeafPlan(ctx.site,ctx.owner,ctx.graph,intent.edits,ctx.current,ctx.signal,event=>{observed.push(event);ctx.onEvent?.(event)},ctx.sourcePorts)
 await pinned()
 if(result.candidateDigest!==expectedDigest||leafCandidateIdentity(result.candidate)!==leafCandidateIdentity(expected)||result.workerStarts!==1||result.rootReceipts.length!==1)throw Error('One direct independently verified atomic source replacement is required.')
 const worker=result.rootReceipts[0],id=expected.edits[0].id
 const started=observed.find(e=>e.id===id&&e.state==='running'&&e.workerObserved===true&&e.executionId===worker.executionId&&e.neoId===worker.receipt.neoId)
 const verified=observed.find(e=>e.id===id&&e.state==='verified'&&e.workerObserved===true&&e.executionId===worker.executionId&&e.neoId===worker.receipt.neoId&&e.receiptDigest===worker.receipt.digest)
 if(!started||!verified||started.runId!==result.runId||verified.runId!==result.runId||verified.at<started.at||verified.revision!==expected.revision)throw Error('Actual atomic worker observation is absent.')
 const ports=ctx.sourcePorts??{snapshot:readBrowserSourceSnapshot,file:readBrowserSourceFile},snap=await ports.snapshot(ctx.signal)
 await pinned();if(snap.revision!==expected.revision||snap.tree!==expected.tree)throw Error('Canonical source changed before candidate checkpoint.')
 const record:StoredLeafCandidate={candidate:result.candidate,before:result.before,binding:await makeSourceLeafGraphBinding(ctx.owner,draft.revision,pin.matrixDigest,pin.ancestorIds,result,worker)}
 await assertSourceLeafGraphBoundCandidateCurrent(record,ctx);await pinned();await ctx.archive.saveCandidate(record);await pinned()
 const saved=await ctx.archive.loadCandidateByDigest(expectedDigest);if(!saved||saved.binding?.receiptDigest!==record.binding?.receiptDigest||!await assertSourceLeafGraphBoundCandidateCurrent(saved,ctx))throw Error('Encrypted graph-bound replacement checkpoint readback differs.')
 await pinned();return saved
}
