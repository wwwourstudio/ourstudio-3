import {runNeoDependencyDag,type NeoDagAdapter,type NeoDagPlan,type NeoDagReport,type NeoDagOptions} from './neoDependencyDag'
import {canonicalJson,sha256} from './releaseProtocol'
export type CandidateDagRollup={schema:'ourstudio.graph-operation-dag-rollup.v1';target:string;planDigest:string;requiredIds:string[];leafReceipts:{id:string;digest:string}[];digest:string;status:'leaf-candidates-verified';compileAuthorized:false;publishAuthorized:false}
export type CandidateDagRun<Note>={report:NeoDagReport<Note>;rollup:CandidateDagRollup|null;stoppedAt:string|null;blockedBy:Record<string,string[]>}
/** Reuse the real qualified scheduler. Stop admitting further work after the
 * first failure. Serial admission is intentional so no new unrelated job races the
 * failure. Independent scheduler outcomes remain unchanged; blocked paths are a
 * separate derived summary, never fabricated worker receipts. */
export async function runCandidateDagKernel<Input,Note>(target:string,requiredIds:readonly string[],plan:NeoDagPlan<Input>,adapter:NeoDagAdapter<Input,Note>,options:Pick<NeoDagOptions<Note>,'isCurrent'|'signal'|'onOutcome'|'onWorkerStart'>):Promise<CandidateDagRun<Note>>{
 const stop=new AbortController(),cancel=()=>stop.abort();options.signal?.addEventListener('abort',cancel,{once:true});if(options.signal?.aborted)cancel()
 let stoppedAt:string|null=null
 try{
  const report=await runNeoDependencyDag(plan,adapter,{concurrency:1,isCurrent:options.isCurrent,signal:stop.signal,onWorkerStart:options.onWorkerStart,onOutcome:o=>{if(o.status==='failed'&&!stoppedAt){stoppedAt=o.nodeId;stop.abort()}try{options.onOutcome?.(o)}catch{/* observation only */}}})
  const by=new Map(plan.nodes.map(n=>[n.id,n])),blockedBy:Record<string,string[]>={}
  const depends=(id:string,targetId:string,seen=new Set<string>()):boolean=>{if(seen.has(id))return false;seen.add(id);return (by.get(id)?.deps??[]).some(d=>d===targetId||depends(d,targetId,seen))}
  if(stoppedAt)for(const n of plan.nodes)if(n.id!==stoppedAt&&depends(n.id,stoppedAt))blockedBy[n.id]=[stoppedAt]
  let rollup:CandidateDagRollup|null=null
  if(report.complete&&options.isCurrent()&&!stop.signal.aborted){const leafReceipts=report.outcomes.flatMap(o=>o.status==='verified'||o.status==='reused'?[{id:o.nodeId,digest:o.receipt.digest}]:[])
   if(leafReceipts.length!==plan.nodes.length)throw Error('Required leaf evidence missing.')
   const body={schema:'ourstudio.graph-operation-dag-rollup.v1' as const,target,planDigest:report.planDigest,requiredIds:[...requiredIds],leafReceipts,status:'leaf-candidates-verified' as const,compileAuthorized:false as const,publishAuthorized:false as const};rollup={...body,digest:await sha256(canonicalJson(body))}
  }
  return {report,rollup,stoppedAt,blockedBy}
 }finally{options.signal?.removeEventListener('abort',cancel)}
}

import type {ReusableGraphOperation} from './graphExecutionAdmission'
import {resolveReusableGraphBinding} from './graphExecutionAdmission'
import {matrixDraftRows,matrixScope,validateMatrixDraft,type MatrixDraft} from './matrixGraphDraft'
import {neoIdForNode,type NeoDagScope} from './neoDependencyDag'

export const NEO_LOGICAL_IDENTITY='ourstudio.neo-logical-leaf-identity.v1'
export const NEO_LEAF_READINESS='ourstudio.neo-leaf-readiness.v1'
export const NEO_LOGICAL_IDENTITY_RESULT='ourstudio.neo-logical-leaf-identity-result.v1'
export const NEO_LEAF_READINESS_RESULT='ourstudio.neo-leaf-readiness-result.v1'
const hash=(x:unknown)=>sha256(canonicalJson(x))
const digest=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const id=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9_:-]{1,128}$/.test(x)
const task=(x:unknown):x is string=>typeof x==='string'&&/^task-[a-f0-9-]{36}$/.test(x)
type IdentityInput={schema:typeof NEO_LOGICAL_IDENTITY;taskId:string;targetLeaf:string;revision:number;graphDigest:string}
type ReadinessInput=Omit<IdentityInput,'schema'>&{schema:typeof NEO_LEAF_READINESS;typedInput:unknown}
type TaskScope={taskId:string;taskDigest:string;inputReceiptDigest:string|null}
export type LeafLifecyclePorts={
 ownerScope:string;readDraft:()=>Promise<MatrixDraft>;current:()=>boolean
 readTask:(taskId:string,needInputReceipt:boolean)=>Promise<TaskScope|null>
 registry:()=>readonly ReusableGraphOperation[]
 // The implementation must independently verify the exact retained receipt, including transitive prerequisites.
 readVerifiedPrerequisite:(leaf:string,taskId:string)=>Promise<string|null>
}
const object=(x:unknown):x is Record<string,unknown>=>Boolean(x&&typeof x==='object'&&!Array.isArray(x))
function baseInput(v:unknown,schema:string,keys:string):boolean{
 return object(v)&&Object.keys(v).sort().join(',')===keys&&v.schema===schema&&task(v.taskId)&&id(v.targetLeaf)&&Number.isSafeInteger(v.revision)&&Number(v.revision)>=0&&digest(v.graphDigest)
}
export const validNeoLogicalIdentity=(v:unknown):v is IdentityInput=>baseInput(v,NEO_LOGICAL_IDENTITY,'graphDigest,revision,schema,targetLeaf,taskId')
export function validNeoReadiness(v:unknown):v is ReadinessInput{
 if(!baseInput(v,NEO_LEAF_READINESS,'graphDigest,revision,schema,targetLeaf,taskId,typedInput')||!object(v))return false
 try{return typeof canonicalJson(v.typedInput)==='string'&&new TextEncoder().encode(canonicalJson(v.typedInput)).length<=16384}catch{return false}
}
const same=(a:unknown,b:unknown)=>canonicalJson(a)===canonicalJson(b)
function check(ports:LeafLifecyclePorts,signal:AbortSignal){
 if(!digest(ports.ownerScope)||!ports.current()||signal.aborted)throw Error('Exact owner task scope changed.')
}
async function pinned(ports:LeafLifecyclePorts,v:IdentityInput|ReadinessInput,signal:AbortSignal,needInputReceipt:boolean){
 check(ports,signal);const draft=await ports.readDraft()
 if(!validateMatrixDraft(draft)||draft.revision!==v.revision||await sha256(JSON.stringify(draft))!==v.graphDigest)throw Error('Exact Matrix revision changed.')
 const rows=matrixDraftRows(draft),row=rows.find(r=>r[0]===v.targetLeaf)
 if(!row||row[3].length||row[4]||matrixScope(v.targetLeaf,draft)!=='protected')throw Error('Select an exact protected atomic non-alias target.')
 const taskScope=await ports.readTask(v.taskId,needInputReceipt);check(ports,signal)
 if(!taskScope||taskScope.taskId!==v.taskId||!digest(taskScope.taskDigest)||taskScope.inputReceiptDigest!==null&&!digest(taskScope.inputReceiptDigest))throw Error('Exact authenticated owner task unavailable.')
 return {draft,row,taskScope,rows}
}
async function logicalIdentity(ports:LeafLifecyclePorts,v:IdentityInput|ReadinessInput,signal:AbortSignal,scope:TaskScope){
 const identity=[ports.ownerScope,'system:ourstudio',v.graphDigest,v.revision,v.taskId,scope.taskDigest]
 const dagScope:NeoDagScope={ownerScope:ports.ownerScope,projectId:'system:ourstudio',baseVersion:v.revision,pageId:'matrix:'+v.targetLeaf,siteDigest:v.graphDigest,dojoInstanceId:'dojo-'+(await hash([...identity,'dojo'])).slice(0,16),siteNeoInstanceId:'neo-'+(await hash([...identity,'neo'])).slice(0,16)}
 const neoId=await neoIdForNode(dagScope,v.targetLeaf);check(ports,signal)
 return {ownerScope:ports.ownerScope,taskId:v.taskId,taskDigest:scope.taskDigest,graphDigest:v.graphDigest,revision:v.revision,targetLeaf:v.targetLeaf,neoId,logicalOnly:true,workerStarted:false,targetExecuted:false,dispatchAuthorized:false,compileAuthorized:false,publishAuthorized:false}
}
async function identityOutput(ports:LeafLifecyclePorts,v:IdentityInput,signal:AbortSignal){
 const {taskScope}=await pinned(ports,v,signal,false)
 return {schema:NEO_LOGICAL_IDENTITY_RESULT,...await logicalIdentity(ports,v,signal,taskScope)}
}
/** Read-only readiness observation, never a scheduler or grant. Only trusted
 * authored operations whose exact typed input is task-scoped can be considered;
 * fixed source operations remain in their own compilation/approval lane. */
async function readinessOutput(ports:LeafLifecyclePorts,v:ReadinessInput,signal:AbortSignal){
 const {draft,taskScope,rows}=await pinned(ports,v,signal,true),base={schema:NEO_LEAF_READINESS_RESULT,...await logicalIdentity(ports,v,signal,taskScope)}
 const blockers:{leaf:string;reason:string}[]=[],prerequisites:{leaf:string;receiptDigest:string}[]=[]
 let operation:ReusableGraphOperation|undefined,ids:string[]=[]
 try{const binding=resolveReusableGraphBinding(draft,v.targetLeaf,ports.registry());operation=binding.operation;ids=binding.prerequisiteIds}
 catch{blockers.push({leaf:v.targetLeaf,reason:'qualified-authored-operation-unavailable'})}
 if(operation){
  if(operation.id===NEO_LEAF_READINESS||operation.id===NEO_LOGICAL_IDENTITY)blockers.push({leaf:v.targetLeaf,reason:'lifecycle-observation-is-not-dispatchable'})
  let valid=false;try{valid=object(v.typedInput)&&v.typedInput.taskId===v.taskId&&operation.validateInput(v.typedInput)}catch{/* fail closed */}
  if(!valid)blockers.push({leaf:v.targetLeaf,reason:'exact-task-typed-input-unavailable'})
  // The initial task-input operation creates that receipt; requiring it first would deadlock.
  if(operation.id!=='ourstudio.owner-task-input.v1'&&!taskScope.inputReceiptDigest)blockers.push({leaf:v.targetLeaf,reason:'verified-task-input-receipt-unavailable'})
  const by=new Map(rows.map(r=>[r[0],r])),seen=new Set<string>(),stack=[...ids]
  // Dynamic observation of its own prerequisite receipt could otherwise recurse.
  while(stack.length){const next=stack.pop()!;if(seen.has(next))continue;seen.add(next)
   const record=draft.records.find(r=>r.id===next)
   if(record?.checks.some(c=>c==='operation:'+NEO_LEAF_READINESS)){blockers.push({leaf:next,reason:'recursive-readiness-observation'});break}
   const row=by.get(next);if(row)stack.push(...row[3],...row[5],...(row[4]?[row[4]]:[]))
  }
  if(!blockers.length)for(const leaf of ids){check(ports,signal);let receipt:string|null=null
   try{receipt=await ports.readVerifiedPrerequisite(leaf,v.taskId)}catch{/* missing/unverified; do not invent evidence */}
   check(ports,signal);if(!digest(receipt))blockers.push({leaf,reason:'verified-prerequisite-receipt-unavailable'});else prerequisites.push({leaf,receiptDigest:receipt})
  }
 }
 return {...base,operationId:operation?.id??null,taskInputReceiptDigest:taskScope.inputReceiptDigest,prerequisites,blockers,status:blockers.length?'blocked':'ready-for-explicit-dispatch-review'}
}
export function neoLeafLifecycleOperations(ports:LeafLifecyclePorts):ReusableGraphOperation[]{
 return [{
  id:NEO_LOGICAL_IDENTITY,inputSchema:NEO_LOGICAL_IDENTITY,outputSchema:NEO_LOGICAL_IDENTITY_RESULT,verifierId:'ourstudio.neo-logical-leaf-identity-verifier.v1',
  validateInput:validNeoLogicalIdentity,
  execute:async(v,signal)=>{if(!validNeoLogicalIdentity(v))throw Error('Exact logical Neo identity input required.');return identityOutput(ports,v,signal)},
  verify:async(v,out,signal)=>validNeoLogicalIdentity(v)&&same(await identityOutput(ports,v,signal),out)
 },{
  id:NEO_LEAF_READINESS,inputSchema:NEO_LEAF_READINESS,outputSchema:NEO_LEAF_READINESS_RESULT,verifierId:'ourstudio.neo-leaf-readiness-verifier.v1',
  validateInput:validNeoReadiness,
  execute:async(v,signal)=>{if(!validNeoReadiness(v))throw Error('Exact Neo readiness input required.');return readinessOutput(ports,v,signal)},
  verify:async(v,out,signal)=>validNeoReadiness(v)&&same(await readinessOutput(ports,v,signal),out)
 }]
}

import type {User} from 'firebase/auth'
/** Authenticated queue read, not a new task, grant or worker. Read the existing
 * independently verified task receipt only when readiness needs it. */
export function ownerNeoLeafLifecyclePorts(user:User,current:()=>boolean):LeafLifecyclePorts['readTask']{
 return async(taskId,needInputReceipt)=>{
  const check=()=>{if(!current()||!user.emailVerified)throw Error('Owner task scope changed.')};check()
  const {readOwnerAdminGraph}=await import('./firebaseOwnerAdminGraph'),queue=await readOwnerAdminGraph(user);check()
  const rows=queue.nodes.filter(n=>n.id===taskId),row=rows[0]
  if(queue.schema!=='ourstudio.admin-work-queue.v1'||rows.length!==1||row.historical!==null||!row.children.length)return null
  const taskDigest=await sha256(canonicalJson([queue.seedDigest,row.id,row.label,row.children,row.dependsOn,row.scope??null]))
  let inputReceiptDigest:string|null=null
  if(needInputReceipt){const {readOwnerTaskInputReceipt}=await import('./privateAdminTaskPlanner'),r=await readOwnerTaskInputReceipt(queue,user.uid,taskId,current);inputReceiptDigest=r?.receiptDigest??null}
  check();return {taskId,taskDigest,inputReceiptDigest}
 }
}
