import {verifyDag} from './dagKernel'
import {canonicalJson,sha256} from './releaseProtocol'
import {MAX_PARALLEL_NEO_INSTANCES,recommendedNeoConcurrency} from './neoWorkerPool'
import type {CopyScope} from './localCopyEdit'

export const NEO_DAG_SCHEMA='ourstudio.neo-dependency-dag.v1' as const
export const NEO_DAG_LIMITS=Object.freeze({nodes:64,nodeInputBytes:131072,nodeDeadlineMs:10000,runDeadlineMs:60000})
/** A whole site may contain several independently bounded tranches. The generic
 * scheduler still rejects more than 64 nodes; the qualified site entry point
 * separately opts into this finite foreground budget. */
export const NEO_SITE_DAG_LIMITS=Object.freeze({nodes:4096,runDeadlineMs:240000})
export class NeoDagExecutionError extends Error{constructor(readonly code:'node-input-budget'|'worker-unavailable',message:string){super(message)}}
export type NeoDagScope=CopyScope&{dojoInstanceId:string;siteNeoInstanceId:string}
export type NeoDagNode<Input=unknown>={id:string;deps:readonly string[];recipe:string;input:Input}
export type NeoDagPlan<Input=unknown>={scope:NeoDagScope;nodes:readonly NeoDagNode<Input>[]}
export type NeoDagVerification<Note>={status:'verified';note:Note}|{status:'failed';code:string;note:Note}
export type NeoDagReceipt<Note>={schema:typeof NEO_DAG_SCHEMA;scope:NeoDagScope;nodeId:string;neoId:string;nodeDigest:string;inputDigest:string;childReceipts:readonly {nodeId:string;digest:string}[];note:Note;digest:string}
export type NeoDagAction<Input,Note>={scope:NeoDagScope;node:NeoDagNode<Input>;neoId:string;inputDigest:string;children:readonly NeoDagReceipt<Note>[]}
export type NeoDagOutcome<Note>=
 |{nodeId:string;neoId:string;status:'verified'|'reused';receipt:NeoDagReceipt<Note>;startedAtMs:number;elapsedMs:number;workerObserved:boolean;executionId?:string}
 |{nodeId:string;neoId:string;status:'failed'|'blocked'|'cancelled';code:string;blockedBy:string[];note?:Note;startedAtMs:number;elapsedMs:number;workerObserved:boolean;executionId?:string}
export type NeoDagReport<Note>={schema:typeof NEO_DAG_SCHEMA;scope:NeoDagScope;planDigest:string;outcomes:NeoDagOutcome<Note>[];complete:boolean;concurrency:number;peakAdmitted:number;peakObservedWorkers:number;workerStarts:number;reused:number;elapsedMs:number;plannedTranches?:number}
export type NeoDagAdapter<Input,Note>={
 run:(action:NeoDagAction<Input,Note>,context:{signal:AbortSignal;deadlineMs:number;executionId:string;observeWorkerStart:()=>void})=>Promise<NeoDagVerification<Note>>
 verify:(action:NeoDagAction<Input,Note>,result:NeoDagVerification<Note>)=>Promise<boolean>|boolean
}
export type NeoDagOptions<Note>={concurrency?:number;trancheSize?:number;signal?:AbortSignal;previous?:NeoDagReport<Note>;isCurrent:()=>boolean;onOutcome?:(outcome:NeoDagOutcome<Note>)=>void;onWorkerStart?:(nodeId:string,neoId:string,executionId:string)=>void}
const validId=(x:unknown):x is string=>typeof x==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,179}$/.test(x)
const hash=(x:unknown)=>sha256(canonicalJson(x))
const bytes=(x:unknown)=>new TextEncoder().encode(canonicalJson(x)).length
const now=()=>performance.now()
function untilAbort<T>(value:Promise<T>,signal:AbortSignal):Promise<T>{return new Promise((resolve,reject)=>{const stop=()=>reject(Error('cancelled'));signal.addEventListener('abort',stop,{once:true});if(signal.aborted)stop();value.then(resolve,reject).finally(()=>signal.removeEventListener('abort',stop))})}
function validScope(s:NeoDagScope){return !!s&&(s.projectId==='system:ourstudio'||/^proj-[a-z0-9-]{4,80}$/.test(s.projectId))&&Number.isSafeInteger(s.baseVersion)&&s.baseVersion>=0&&/^[a-f0-9]{64}$/.test(s.siteDigest)&&/^[a-f0-9]{64}$/.test(s.ownerScope)&&validId(s.pageId)&&/^dojo-[a-f0-9]{16}$/.test(s.dojoInstanceId)&&/^neo-[a-f0-9]{16}$/.test(s.siteNeoInstanceId)}
export function validateNeoDag<Input>(plan:NeoDagPlan<Input>){return validateNeoDagBudget(plan,NEO_DAG_LIMITS.nodes)}
function validateNeoDagBudget<Input>(plan:NeoDagPlan<Input>,maxNodes:number){
 if(!validScope(plan.scope)||!Array.isArray(plan.nodes)||!plan.nodes.length||plan.nodes.length>maxNodes)throw Error('Invalid owner/site DAG scope or node budget.')
 for(const n of plan.nodes)if(!n||!validId(n.id)||!validId(n.recipe)||!Array.isArray(n.deps)||n.deps.some((d:unknown)=>!validId(d))||bytes(n.input)>NEO_DAG_LIMITS.nodeInputBytes)throw Error('Invalid bounded dependency input: '+(n?.id??'unknown'))
 const check=verifyDag(plan.nodes);if(!check.ok)throw Error('Invalid dependency graph: duplicate, missing edge, or cycle. No Neo instance started.')
 return check
}
/** A logical Neo is bound to the canonical site Neo + owner + node identity, not
 * a disposable physical worker or revision. It stays stable on scoped retry. */
export async function neoIdForNode(scope:NeoDagScope,nodeId:string){if(!validScope(scope)||!validId(nodeId))throw Error('Invalid Neo node binding.');return 'neo-'+(await hash([NEO_DAG_SCHEMA,scope.siteNeoInstanceId,scope.ownerScope,scope.projectId,nodeId])).slice(0,32)}
async function actionFor<Input,Note>(scope:NeoDagScope,node:NeoDagNode<Input>,neoId:string,children:readonly NeoDagReceipt<Note>[]){
 const nodeDigest=await hash(node),childReceipts=children.map(c=>({nodeId:c.nodeId,digest:c.digest})),inputDigest=await hash({scope,nodeDigest,neoId,childReceipts});return {action:{scope,node,neoId,inputDigest,children},nodeDigest,childReceipts}
}
async function makeReceipt<Input,Note>(action:NeoDagAction<Input,Note>,nodeDigest:string,childReceipts:readonly {nodeId:string;digest:string}[],note:Note){
 const body={schema:NEO_DAG_SCHEMA,scope:action.scope,nodeId:action.node.id,neoId:action.neoId,nodeDigest,inputDigest:action.inputDigest,childReceipts,note};return {...body,digest:await hash(body)}
}
function notify<T>(fn:(()=>T)|undefined){try{fn?.()}catch{/* Observers cannot change admission or evidence. */}}
/** Work-conserving dependency scheduler. Dojo controls plan/scope. Only atomic
 * ready nodes enter disposable execution; exact verified child receipts feed
 * successors. Failed branches never execute their dependents, while unrelated
 * ready branches continue. No global chain rerun or blind retry. */
export async function runNeoDependencyDag<Input,Note>(untrustedPlan:NeoDagPlan<Input>,adapter:NeoDagAdapter<Input,Note>,options:NeoDagOptions<Note>&{decompose?:(node:NeoDagNode<Input>,outcome:NeoDagOutcome<Note>,signal:AbortSignal)=>Promise<readonly NeoDagNode<Input>[]|null>;onDecompose?:(nodeId:string,children:readonly NeoDagNode<Input>[])=>void}):Promise<NeoDagReport<Note>>{
 if(!options.decompose)return runNeoDag(untrustedPlan,adapter,options,false)
 const started=now(),abort=new AbortController(),forward=()=>abort.abort(),deadline=setTimeout(forward,NEO_DAG_LIMITS.runDeadlineMs)
 options.signal?.addEventListener('abort',forward,{once:true});if(options.signal?.aborted)forward()
 let plan=structuredClone(untrustedPlan),previous=options.previous,report:NeoDagReport<Note>|undefined,totalStarts=0,peak=0,peakWorkers=0,round=0
 const attempted=new Set<string>()
 try{
  while(true){
   report=await runNeoDag(plan,adapter,{...options,signal:abort.signal,previous},false)
   totalStarts+=report.workerStarts;peak=Math.max(peak,report.peakAdmitted);peakWorkers=Math.max(peakWorkers,report.peakObservedWorkers)
   if(report.complete||abort.signal.aborted||!options.isCurrent()||round>=6)break
   let refined:NeoDagPlan<Input>|null=null
   for(const failure of report.outcomes){
    if(failure.status!=='failed'||attempted.has(failure.nodeId))continue
    attempted.add(failure.nodeId);const node=plan.nodes.find(n=>n.id===failure.nodeId)
    if(!node)continue
    const children=await untilAbort(options.decompose(structuredClone(node),structuredClone(failure),abort.signal),abort.signal).catch(()=>null)
    if(!children?.length||abort.signal.aborted||!options.isCurrent())continue
    try{refined=await decomposeNeoDagFailure(plan,report,failure.nodeId,children)}catch{continue}
    notify(()=>options.onDecompose?.(failure.nodeId,structuredClone(children)));break
   }
   if(!refined||abort.signal.aborted||!options.isCurrent())break
   previous=report;plan=refined;round++
  }
  return {...report!,workerStarts:totalStarts,peakAdmitted:peak,peakObservedWorkers:peakWorkers,elapsedMs:Math.max(0,Math.round(now()-started))}
 }finally{clearTimeout(deadline);options.signal?.removeEventListener('abort',forward)}
}
/** Site-only bounded tranche runner. Whole-plan validation occurs before any
 * worker; each tranche admits at most the original 64 nodes in topological
 * order. Earlier outcomes are retained in memory, not substituted by caller
 * claims. Original edges, node/plan digests and exact child receipts remain
 * intact across tranche boundaries. Scope change/cancel stops every tranche. */
export async function runNeoDependencyDagTranches<Input,Note>(untrustedPlan:NeoDagPlan<Input>,adapter:NeoDagAdapter<Input,Note>,options:NeoDagOptions<Note>):Promise<NeoDagReport<Note>>{
 return runNeoDag(untrustedPlan,adapter,options,true)
}
async function runNeoDag<Input,Note>(untrustedPlan:NeoDagPlan<Input>,adapter:NeoDagAdapter<Input,Note>,options:NeoDagOptions<Note>,allowTranches:boolean):Promise<NeoDagReport<Note>>{
 // Freeze behavior against mutable caller inputs during asynchronous admission.
 const plan=structuredClone(untrustedPlan),check=validateNeoDagBudget(plan,allowTranches?NEO_SITE_DAG_LIMITS.nodes:NEO_DAG_LIMITS.nodes),start=now(),planDigest=await hash(plan),scope=plan.scope
 const trancheSize=options.trancheSize??NEO_DAG_LIMITS.nodes;if(!Number.isSafeInteger(trancheSize)||trancheSize<1||trancheSize>NEO_DAG_LIMITS.nodes)throw Error('Invalid dependency tranche budget.')
 const byId=new Map(plan.nodes.map(n=>[n.id,n])),segmented=plan.nodes.length>trancheSize
 const tranches:NeoDagNode<Input>[][]=[]
 if(segmented){for(let i=0;i<check.order.length;i+=trancheSize)tranches.push(check.order.slice(i,i+trancheSize).map(id=>byId.get(id)!))}
 else tranches.push([...plan.nodes])
 const validCurrent=()=>{try{return options.isCurrent()}catch{return false}}
 const concurrency=Math.max(1,Math.min(MAX_PARALLEL_NEO_INSTANCES,recommendedNeoConcurrency(),Number.isFinite(options.concurrency)?Math.floor(options.concurrency!):MAX_PARALLEL_NEO_INSTANCES))
 const ids=new Map(await Promise.all(plan.nodes.map(async n=>[n.id,await neoIdForNode(scope,n.id)] as const)))
 const finished=new Map<string,NeoDagOutcome<Note>>(),active=new Map<string,Promise<void>>()
 const prior=options.previous?.schema===NEO_DAG_SCHEMA&&canonicalJson(options.previous.scope)===canonicalJson(scope)?new Map(options.previous.outcomes.filter(o=>o.status==='verified'||o.status==='reused').map(o=>[o.nodeId,o])):new Map<string,NeoDagOutcome<Note>>()
 let peakAdmitted=0,peakObservedWorkers=0,observedActive=0,workerStarts=0,reused=0
 const abort=new AbortController(),forward=()=>abort.abort(),deadline=setTimeout(forward,allowTranches&&segmented?NEO_SITE_DAG_LIMITS.runDeadlineMs:NEO_DAG_LIMITS.runDeadlineMs),scopeTimer=setInterval(()=>{if(!validCurrent())forward()},200);options.signal?.addEventListener('abort',forward,{once:true});if(options.signal?.aborted||!validCurrent())abort.abort()
 const finish=(out:NeoDagOutcome<Note>)=>{finished.set(out.nodeId,out);notify(()=>options.onOutcome?.(structuredClone(out)))}
 const blockedRoots=(deps:readonly string[])=>[...new Set(deps.flatMap(id=>{const o=finished.get(id);if(!o||o.status==='verified'||o.status==='reused')return [];return o.status==='blocked'?o.blockedBy:[id]}))].sort()
 async function execute(node:NeoDagNode<Input>){
  const nodeId=node.id,neoId=ids.get(nodeId)!,startedAtMs=now(),executionId=crypto.randomUUID();let workerObserved=false,workerLive=false
  const cancel=new AbortController(),fwd=()=>cancel.abort(),timer=setTimeout(fwd,NEO_DAG_LIMITS.nodeDeadlineMs);abort.signal.addEventListener('abort',fwd,{once:true});if(abort.signal.aborted)cancel.abort()
  const observeWorkerStart=()=>{if(workerObserved)return;workerObserved=true;workerLive=true;workerStarts++;observedActive++;peakObservedWorkers=Math.max(peakObservedWorkers,observedActive);notify(()=>options.onWorkerStart?.(nodeId,neoId,executionId))}
  const finishObserved=()=>{if(workerLive){workerLive=false;observedActive=Math.max(0,observedActive-1)}}
  const elapsed=()=>Math.max(0,Math.round(now()-startedAtMs))
  try{
   const children=node.deps.map(id=>{const o=finished.get(id);if(!o||o.status!=='verified'&&o.status!=='reused')throw Error('Unverified prerequisite');return o.receipt})
   const {action,nodeDigest,childReceipts}=await actionFor(scope,node,neoId,children)
   if(cancel.signal.aborted||!validCurrent())throw Error('cancelled')
   const cached=prior.get(nodeId)
   if(cached&&(cached.status==='verified'||cached.status==='reused')){
    const previous=cached.receipt,expected=await makeReceipt(action,nodeDigest,childReceipts,previous.note)
    if(canonicalJson(expected)===canonicalJson(previous)&&await untilAbort(Promise.resolve(adapter.verify(action,{status:'verified',note:previous.note})),cancel.signal)&&!cancel.signal.aborted&&validCurrent()){reused++;finish({nodeId,neoId,status:'reused',receipt:expected,startedAtMs,elapsedMs:elapsed(),workerObserved:false});return}
   }
   // The actual adapter must use a disposable worker; progress proves its start.
   const result=await untilAbort(adapter.run(action,{signal:cancel.signal,deadlineMs:NEO_DAG_LIMITS.nodeDeadlineMs,executionId,observeWorkerStart}),cancel.signal)
   finishObserved()
   if(cancel.signal.aborted||!validCurrent())throw Error('cancelled')
   if(!workerObserved||!await untilAbort(Promise.resolve(adapter.verify(action,result)),cancel.signal))throw Error('independent-verification-failed')
   if(cancel.signal.aborted||!validCurrent())throw Error('cancelled')
   if(result.status==='failed'){finish({nodeId,neoId,status:'failed',code:result.code,blockedBy:[],note:result.note,startedAtMs,elapsedMs:elapsed(),workerObserved,executionId});return}
   const receipt=await makeReceipt(action,nodeDigest,childReceipts,result.note)
   if(cancel.signal.aborted||!validCurrent())throw Error('cancelled')
   finish({nodeId,neoId,status:'verified',receipt,startedAtMs,elapsedMs:elapsed(),workerObserved,executionId})
  }catch(e){
   const cancelled=abort.signal.aborted||!validCurrent(),code=cancelled?'scope-or-run-cancelled':cancel.signal.aborted?'node-deadline':e instanceof Error&&e.message==='independent-verification-failed'?'independent-verification-failed':e instanceof NeoDagExecutionError?e.code:'worker-unavailable'
   finish({nodeId,neoId,status:cancelled?'cancelled':'failed',code,blockedBy:[],startedAtMs,elapsedMs:elapsed(),workerObserved,executionId})
  }finally{finishObserved();clearTimeout(timer);abort.signal.removeEventListener('abort',fwd)}
 }
 try{
  for(const tranche of tranches){
   const pending=new Map(tranche.map(n=>[n.id,n])),trancheDeadline=setTimeout(forward,NEO_DAG_LIMITS.runDeadlineMs)
   try{
    while(pending.size||active.size){
     if(!validCurrent())abort.abort()
     for(const [id,node] of pending){
      if(abort.signal.aborted){pending.delete(id);finish({nodeId:id,neoId:ids.get(id)!,status:'cancelled',code:'scope-or-run-cancelled',blockedBy:[],startedAtMs:now(),elapsedMs:0,workerObserved:false});continue}
      const roots=blockedRoots(node.deps);if(roots.length&&!node.deps.every(dep=>finished.has(dep)))continue;if(roots.length){pending.delete(id);finish({nodeId:id,neoId:ids.get(id)!,status:'blocked',code:'prerequisite-failed',blockedBy:roots,startedAtMs:now(),elapsedMs:0,workerObserved:false});continue}
      if(active.size>=concurrency||!node.deps.every(dep=>{const o=finished.get(dep);return o?.status==='verified'||o?.status==='reused'}))continue
      pending.delete(id);const work=execute(node).finally(()=>active.delete(id));active.set(id,work);peakAdmitted=Math.max(peakAdmitted,active.size)
     }
     if(active.size)await Promise.race(active.values());else if(pending.size)continue
    }
   }finally{clearTimeout(trancheDeadline)}
  }
 }finally{clearTimeout(deadline);clearInterval(scopeTimer);options.signal?.removeEventListener('abort',forward)}
 const outcomes=check.order.map(id=>finished.get(id)!),complete=outcomes.every(o=>o.status==='verified'||o.status==='reused')
 return {schema:NEO_DAG_SCHEMA,scope,planDigest,outcomes,complete,concurrency,peakAdmitted,peakObservedWorkers,workerStarts,reused,elapsedMs:Math.max(0,Math.round(now()-start)),...(segmented?{plannedTranches:tranches.length}:{})}
}
/** Recursive decomposition preserves the failed goal and logical Neo identity.
 * New child nodes use a namespace under the failed node. Its original recipe
 * still verifies the original objective; successful diagnostics alone cannot
 * make a failed repair become successful. Reuse only reverified old receipts. */
export async function decomposeNeoDagFailure<Input,Note>(plan:NeoDagPlan<Input>,report:NeoDagReport<Note>,nodeId:string,children:readonly NeoDagNode<Input>[]):Promise<NeoDagPlan<Input>>{
 validateNeoDag(plan);if(report.planDigest!==await hash(plan)||canonicalJson(plan.scope)!==canonicalJson(report.scope)||!report.outcomes.some(o=>o.nodeId===nodeId&&o.status==='failed'))throw Error('Select an exact failed dependency in the same site scope.')
 const failed=plan.nodes.find(n=>n.id===nodeId);if(!failed||!children.length)throw Error('No failed dependency or decomposition provided.')
 const ids=new Set(children.map(c=>c.id)),prior=new Set(failed.deps),prefix=nodeId+'/'
 if(children.some(c=>!c.id.startsWith(prefix)||plan.nodes.some(n=>n.id===c.id)||c.deps.some(d=>!ids.has(d)&&!prior.has(d))))throw Error('Decomposition may only add scoped children and original prerequisites.')
 const used=new Set(children.flatMap(c=>[...c.deps])),terminals=children.filter(c=>!used.has(c.id)).map(c=>c.id)
 const next={scope:plan.scope,nodes:[...plan.nodes.map(n=>n.id===nodeId?{...n,deps:[...n.deps,...terminals]}:n),...children]};validateNeoDag(next);return next
}
