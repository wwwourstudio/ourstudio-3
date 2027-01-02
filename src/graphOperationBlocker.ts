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
