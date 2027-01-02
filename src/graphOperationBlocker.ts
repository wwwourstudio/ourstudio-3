/** Known constant adapter errors can be reported without leaking arbitrary
 * transport, source, credential, or user content through a worker exception. */
const reviewedMessages=new Set([
 'Stale graph or creation path collision.',
 'Select an exact first source range of the existing component importer.',
 'Importer first range is not safe for an additive re-export.',
 'Typed component model goal not admitted.',
 'Neo source failed independent typed-contract verification.',
 'Owner or source scope changed. No candidate adopted.',
 'Owner or operation scope changed. No candidate adopted.',
 'Matrix draft changed. No parent candidate adopted.',
 'Matrix draft changed. Replan the exact operation; no candidate adopted.',
 'Reviewed Matrix revision changed. Replan the exact operation. No worker assigned.',
 'Source scope changed; candidate rejected.',
 'Graph operation receipt checkpoint readback differs.',
])
export function safeGraphOperationBlocker(error:unknown):string|null{
 return error instanceof Error&&reviewedMessages.has(error.message)?error.message:null
}
// Logical continuation is a read-only projection, never a new Matrix card or receipt.
import type {MatrixSeedRow} from './matrixGraphSeed'
export type LogicalBlockerIssue={id:string;reason:string;detail:string}
type LogicalEdge='contains'|'requires'|'alias'
type LogicalStep={id:string;via:LogicalEdge|null;receiptDigest:string|null}
type LogicalSegment={index:number;startDepth:number;steps:LogicalStep[];nextId:string|null}
type LogicalBlockerInput={rows:readonly MatrixSeedRow[];requiredIds:readonly string[];target:string;failure:LogicalBlockerIssue;ownerScope:string;revision:number;graphDigest:string;receipts:ReadonlyMap<string,string>}
export type LogicalBlockerContinuation={schema:'ourstudio.logical-blocker-continuation.v1';ownerScope:string;revision:number;graphDigest:string;target:string;failure:LogicalBlockerIssue;logicalDepth:number;segments:LogicalSegment[];state:'blocked-only'}
const logicalHex=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
function logicalGraph(input:LogicalBlockerInput){
 const {rows,requiredIds,ownerScope,revision,graphDigest,target,failure,receipts}=input
 if(!logicalHex(ownerScope)||!logicalHex(graphDigest)||!Number.isSafeInteger(revision)||revision<0||!target||!failure.id||!failure.reason||rows.length>25000||new Set(requiredIds).size!==requiredIds.length)return null
 const by=new Map(rows.map(r=>[r[0],r])),parents=new Map(rows.flatMap(r=>r[3].map(c=>[c,r[0]] as const))),allowed=new Set(requiredIds)
 if(by.size!==rows.length||!allowed.has(target)||!allowed.has(failure.id)||!by.has(target)||!by.has(failure.id)||receipts.has(failure.id))return null
 const scope=(id:string)=>{const seen=new Set<string>();for(let n:string|undefined=id;n&&!seen.has(n);n=parents.get(n)){if(n==='design-1')return true;seen.add(n)}return false}
 if(!scope(target)||!scope(failure.id)||[...receipts].some(([id,value])=>!allowed.has(id)||!by.has(id)||!scope(id)||!logicalHex(value)))return null
 const edges=(id:string)=>{const r=by.get(id)!;return [...r[3].map(c=>({id:c,via:'contains' as const})),...r[5].map(c=>({id:c,via:'requires' as const})),...(r[4]?[{id:r[4],via:'alias' as const}]:[])].filter(e=>allowed.has(e.id)&&by.has(e.id)&&scope(e.id))}
 return {edges,by,allowed}
}
// Independent Kahn order recomputes the maximum real logical depth. A valid
// but shortened containment shortcut must not masquerade as the full drill.
function maxLogicalBlockerDepth(g:NonNullable<ReturnType<typeof logicalGraph>>,target:string,failure:string):number|null{
 const indegree=new Map<string,number>([[target,0]]),edges=new Map<string,ReturnType<typeof g.edges>>(),queue=[target]
 for(let i=0;i<queue.length;i++){const id=queue[i],next=g.edges(id);edges.set(id,next);for(const e of next){if(!indegree.has(e.id)){indegree.set(e.id,0);queue.push(e.id)}indegree.set(e.id,indegree.get(e.id)!+1)}}
 const ready=queue.filter(id=>indegree.get(id)===0),depth=new Map<string,number>([[target,0]])
 for(let i=0;i<ready.length;i++){const id=ready[i],prior=depth.get(id);for(const e of edges.get(id)!){if(prior!==undefined)depth.set(e.id,Math.max(depth.get(e.id)??-1,prior+1));const n=indegree.get(e.id)!-1;indegree.set(e.id,n);if(n===0)ready.push(e.id)}}
 return ready.length===queue.length?depth.get(failure)??null:null
}
/** Independent direct edge/receipt validation of the segmented projection.
 * No worker evidence is minted here; caller supplies actual current receipts. */
export function verifyLogicalBlockerContinuation(input:LogicalBlockerInput,p:LogicalBlockerContinuation){
 const g=logicalGraph(input);if(!g||p.schema!=='ourstudio.logical-blocker-continuation.v1'||p.ownerScope!==input.ownerScope||p.revision!==input.revision||p.graphDigest!==input.graphDigest||p.target!==input.target||JSON.stringify(p.failure)!==JSON.stringify(input.failure)||p.state!=='blocked-only'||!p.segments.length)return false
 const seen=new Set<string>();let prior:LogicalStep|null=null,depth=-1
 for(let i=0;i<p.segments.length;i++){
  const s=p.segments[i];if(s.index!==i||s.startDepth!==Math.max(0,depth)||s.steps.length<1||s.steps.length>32||i>0&&s.steps.length<2||i<p.segments.length-1&&s.steps.length!==32)return false
  if(i>0&&JSON.stringify(prior)!==JSON.stringify(s.steps[0]))return false
  for(const step of s.steps.slice(i?1:0)){
   if(seen.has(step.id)||!g.allowed.has(step.id)||step.receiptDigest!==(input.receipts.get(step.id)??null))return false
   if(prior){if(!g.edges(prior.id).some(e=>e.id===step.id&&e.via===step.via))return false}
   else if(step.id!==input.target||step.via!==null)return false
   seen.add(step.id);prior=step;depth++
  }
  if(s.nextId!==(i+1<p.segments.length?prior?.id:null))return false
 }
 return prior?.id===input.failure.id&&depth===p.logicalDepth&&seen.size===depth+1&&depth===maxLogicalBlockerDepth(g,input.target,input.failure.id)
}
/** Deterministic iterative discovery of the actual first observed blocker path.
 * Existing containment remains max32; requires/alias edges preserve logical identity across segments. */
export function projectLogicalBlockerContinuation(input:LogicalBlockerInput):LogicalBlockerContinuation|null{
 const g=logicalGraph(input);if(!g)return null
 // Longest actual logical chain to the observed failure, not the short physical
 // containment shortcut when all prerequisite leaves live under one branch.
 const parent=new Map<string,{id:string;via:LogicalEdge}>(),active=new Set<string>(),done=new Set<string>(),post:string[]=[],stack:[string,boolean][]=[[input.target,false]]
 while(stack.length){const [id,exit]=stack.pop()!;if(exit){active.delete(id);done.add(id);post.push(id);continue}if(done.has(id))continue;if(active.has(id))return null;active.add(id);stack.push([id,true]);const edges=g.edges(id);for(let i=edges.length-1;i>=0;i--)stack.push([edges[i].id,false])}
 if(!done.has(input.failure.id))return null
 const depths=new Map<string,number>([[input.target,0]])
 for(const id of post.reverse()){const prior=depths.get(id);if(prior===undefined)continue;for(const e of g.edges(id)){const candidate=prior+1;if(candidate>(depths.get(e.id)??-1)){depths.set(e.id,candidate);parent.set(e.id,{id,via:e.via})}}}
 const path:LogicalStep[]=[];let id=input.failure.id
 while(true){const pred=parent.get(id);path.push({id,via:pred?.via??null,receiptDigest:input.receipts.get(id)??null});if(id===input.target)break;if(!pred)return null;id=pred.id}
 path.reverse();const segments:LogicalSegment[]=[]
 for(let start=0;;start+=31){const steps=path.slice(start,start+32),more=start+steps.length<path.length;segments.push({index:segments.length,startDepth:start,steps,nextId:more?steps[steps.length-1].id:null});if(!more)break}
 const p:LogicalBlockerContinuation={schema:'ourstudio.logical-blocker-continuation.v1',ownerScope:input.ownerScope,revision:input.revision,graphDigest:input.graphDigest,target:input.target,failure:{...input.failure},logicalDepth:path.length-1,segments,state:'blocked-only'}
 return verifyLogicalBlockerContinuation(input,p)?p:null
}


// Pure read-only authored graph observation. The selected original graph and
// observer identities must both be exact; no source work or target qualification.
import {matrixDraftRows,matrixScope,validateMatrixDraft,type MatrixDraft} from './matrixGraphDraft'
import {admitGraphExecutionClosure,type GraphExecutionIssue,type ReusableGraphOperation} from './graphExecutionAdmission'
import {canonicalJson,sha256} from './releaseProtocol'
export const GRAPH_BLOCKED_OBSERVATION='ourstudio.graph-blocked-leaf-observation.v1'
export const GRAPH_ATOMIC_INVENTORY='ourstudio.graph-atomic-inventory.v1'
export const GRAPH_CLOSURE_PIN='ourstudio.graph-closure-pin.v1'
const graphObservationIds=[GRAPH_BLOCKED_OBSERVATION,GRAPH_ATOMIC_INVENTORY,GRAPH_CLOSURE_PIN] as const
export const isGraphObservationOperation=(id:string)=>graphObservationIds.some(op=>op===id)
type ObservationId=typeof graphObservationIds[number]
type ObservationBase={schema:ObservationId;leaf:string;root:string;revision:number;graphDigest:string;taskId?:string}
type BlockedObservation=ObservationBase&{schema:typeof GRAPH_BLOCKED_OBSERVATION;target:string;reason:'unbound-leaf'|'invalid-input'|'ambiguous-binding'|'contract-unavailable'}
type GraphObservationInput=ObservationBase|BlockedObservation
type ObservationContext={ownerScope:string;readDraft:()=>Promise<MatrixDraft>;current:()=>boolean;readTask?:(taskId:string,needInputReceipt:boolean)=>Promise<{taskId:string;taskDigest:string;inputReceiptDigest:string|null}|null>}
const exactId=(id:unknown):id is string=>typeof id==='string'&&/^[A-Za-z0-9_:-]{1,128}$/.test(id)
function observationInput(value:unknown,id:ObservationId):value is GraphObservationInput{
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const v=value as GraphObservationInput
 if(v.schema!==id||!exactId(v.leaf)||!exactId(v.root)||v.root===v.leaf||!Number.isSafeInteger(v.revision)||v.revision<0||!logicalHex(v.graphDigest))return false
 const keys=Object.keys(v).sort().join(',')
 if(id===GRAPH_BLOCKED_OBSERVATION){const b=v as BlockedObservation;return keys==='graphDigest,leaf,reason,revision,root,schema,target'&&exactId(b.target)&&b.target!==v.leaf&&['unbound-leaf','invalid-input','ambiguous-binding','contract-unavailable'].includes(b.reason)}
 if(id===GRAPH_ATOMIC_INVENTORY&&keys==='graphDigest,leaf,revision,root,schema,taskId')return typeof v.taskId==='string'&&/^task-[a-f0-9-]{36}$/.test(v.taskId)
 return keys==='graphDigest,leaf,revision,root,schema'
}
function scopeRows(draft:MatrixDraft,v:GraphObservationInput){
 if(!validateMatrixDraft(draft)||matrixScope(v.leaf,draft)!=='protected'||matrixScope(v.root,draft)!=='protected')throw Error('Exact protected observation scope required.')
 const rows=matrixDraftRows(draft),by=new Map(rows.map(r=>[r[0],r])),record=draft.records.find(r=>r.id===v.leaf),leaf=by.get(v.leaf)
 if(!record||!leaf||leaf[3].length||leaf[4]||record.checks.filter(s=>s.startsWith('operation:')).join()!=='operation:'+v.schema)throw Error('Exact authored observation binding unavailable.')
 return by
}
function traverseObservation(draft:MatrixDraft,v:GraphObservationInput,by:ReturnType<typeof scopeRows>){
 const seen=new Set<string>(),work=[v.root]
 while(work.length){const id=work.pop()!;if(seen.has(id))continue;const row=by.get(id);if(!row||matrixScope(id,draft)!=='protected'||seen.size>=2000)throw Error('Observation closure is absent, foreign or too large.');seen.add(id);work.push(...row[3],...row[5],...(row[4]?[row[4]]:[]))}
 return [...seen].sort()
}
function resultSchema(id:ObservationId){return id.replace('.v1','-result.v1')}
async function observationOutput(v:GraphObservationInput,draft:MatrixDraft,c:ObservationContext,verify:boolean){
 const by=scopeRows(draft,v),issueAdmission=admitGraphExecutionClosure(draft,v.root,new Map())
 const required=verify?[...new Set(issueAdmission.requiredIds)].sort():traverseObservation(draft,v,by)
 if(required.length>2000||required.some(id=>!by.has(id)||matrixScope(id,draft)!=='protected'))throw Error('Exact protected closure unavailable.')
 const result={schema:resultSchema(v.schema),ownerScope:c.ownerScope,revision:v.revision,graphDigest:v.graphDigest,leaf:v.leaf,root:v.root,targetQualified:false,graphChanged:false,sourceChanged:false,publishAuthorized:false}
 if(v.schema===GRAPH_BLOCKED_OBSERVATION){
  const b=v as BlockedObservation,row=by.get(b.target)
  if(!required.includes(b.target)||!row||row[3].length||row[4]||matrixScope(b.target,draft)!=='protected')throw Error('Exact blocked atomic target not in selected closure.')
  const issues=issueAdmission.issues.filter(i=>i.id===b.target&&i.reason===b.reason)
  if(issues.length!==1)throw Error('Exact current graph admission issue unavailable.')
  const issue:GraphExecutionIssue=issues[0]
  return {...result,target:b.target,issue}
 }
 if(v.schema===GRAPH_ATOMIC_INVENTORY){const atomicLeafIds=required.filter(id=>{const row=by.get(id)!;return !row[3].length&&!row[4]});const task=v.taskId?await c.readTask?.(v.taskId,false):null;if(v.taskId&&(!task||task.taskId!==v.taskId||!logicalHex(task.taskDigest)))throw Error('Exact authenticated task unavailable.');return {...result,atomicLeafIds,...(task?{taskId:task.taskId,taskDigest:task.taskDigest}:{})}}
 const edges=required.map(id=>{const row=by.get(id)!;return [id,[...row[3]].sort(),[...row[5]].sort(),row[4]]})
 return {...result,requiredIds:required,edgeDigest:await sha256(canonicalJson(edges))}
}
/** Three distinct typed observations; independent admission traversal verifies
 * exact inventory/closure bytes. A blocked-target observation verifies the
 * actual current no-input graph admission issue, not a compiler diagnostic. */
export function graphScopeObservationOperations(c:ObservationContext):ReusableGraphOperation[]{
 const pinned=async(v:GraphObservationInput,signal:AbortSignal)=>{if(!logicalHex(c.ownerScope)||!c.current()||signal.aborted)throw Error('Owner observation scope changed.');const d=await c.readDraft();if(!c.current()||signal.aborted||d.revision!==v.revision||await sha256(JSON.stringify(d))!==v.graphDigest)throw Error('Graph observation pin changed.');return d}
 return graphObservationIds.map(id=>({id,inputSchema:id,outputSchema:resultSchema(id),verifierId:id.replace('.v1','-verifier.v1'),validateInput:(v:unknown)=>observationInput(v,id),
 execute:async(v,signal)=>{if(!observationInput(v,id))throw Error('Exact typed graph observation required.');const d=await pinned(v,signal),result=await observationOutput(v,d,c,false);await pinned(v,signal);return result},
 verify:async(v,out,signal)=>{if(!observationInput(v,id))return false;try{const d=await pinned(v,signal),result=await observationOutput(v,d,c,true);await pinned(v,signal);return canonicalJson(out)===canonicalJson(result)}catch{return false}}
 }))
}

/** Receipt integrity and objective completion are distinct. A valid negative
 * source-grounding observation remains readable but cannot satisfy a required
 * resolved-source target or release a dependent operation. */
export function sourceGroundingObjectiveBlocker(operationId:string,output:unknown):string|null{
 if(operationId!=='ourstudio.source-target-grounding.v1')return null
 const r=output as {schema?:unknown;status?:unknown;total?:unknown;choices?:unknown;next?:unknown;sourceChanged?:unknown;workerStarted?:unknown;compileAuthorized?:unknown;publishAuthorized?:unknown}|null
 if(!r||r.schema!=='ourstudio.source-target-grounding-result.v1'||!Number.isSafeInteger(r.total)||!Array.isArray(r.choices)||r.sourceChanged!==false||r.workerStarted!==false||r.compileAuthorized!==false||r.publishAuthorized!==false)return 'Exact source target outcome unavailable.'
 if(r.status==='grounded'&&r.total===1&&r.choices.length===1&&r.next==='review-qualified-recipe-or-declare-missing-capability')return null
 if(r.status==='missing'&&r.total===0&&r.choices.length===0&&r.next==='select-exact-target')return 'Exact source target missing. Select a reviewed source target.'
 if(r.status==='ambiguous'&&Number(r.total)>1&&r.choices.length===Math.min(Number(r.total),20)&&r.next==='select-exact-target')return 'Exact source target ambiguous. Select one reviewed source target.'
 return 'Exact source target outcome unavailable.'
}
