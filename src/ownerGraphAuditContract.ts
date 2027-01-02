import type {QueueView} from './server/adminWorkQueue'
import type {SourceLabelRequest} from './dojoSourceLabelRequest'
import type {SOURCE_LEAF_OPERATION_TARGET} from './sourceLeafOperationDescriptor'
import {canonicalJson,sha256} from './releaseProtocol'

export const GRAPH_AUDIT_COMMAND='Audit dependency graph'
export const GRAPH_AUDIT_LEAVES=['Neo checks the exact graph topology','Independent verifier checks dependency topology'] as const
export const GRAPH_AUDIT_SCHEMA='ourstudio.local-graph-audit.v1'
export const isGraphAuditCommand=(s:string)=>/^(?:please )?(?:audit|check|verify) (?:the )?(?:ourstudio )?dependency graph(?: topology)?[.!]?$/i.test(s.trim())
export type Topology={root:string;seedDigest:string;nodes:{id:string;label:string;children:string[];dependsOn:string[]}[]}
export type TopologyResult={nodes:number;leaves:number;parentEdges:number;prerequisites:number}
export type StaticTaskSourceLabel=Omit<SourceLabelRequest,'kind'>
type TaskInputBase={schema:'ourstudio.owner-task-input.v1';taskId:string;leafId:string;request:string;graphSeed:string;reply:string}
/** Existing greeting receipt fields stay unchanged. Source label input identifies a
 * bounded requested operation, not a verified source revision or code candidate. */
export type TaskInput=TaskInputBase&({requestedOutcome:'conversation-greeting';affectedPrivateDependency:null}|{requestedOutcome:'graph-plan';affectedPrivateDependency:null;planIntent:OwnerPlanningIntent}|{requestedOutcome:'static-source-label';affectedPrivateDependency:typeof SOURCE_LEAF_OPERATION_TARGET;sourceLabel:StaticTaskSourceLabel}|{requestedOutcome:'static-source-style';affectedPrivateDependency:typeof SOURCE_LEAF_OPERATION_TARGET;sourceStyle:import('./sourceStyleSynthesis').SourceStyleIntent})
export type AuditInput={schema:typeof GRAPH_AUDIT_SCHEMA;taskId:string;leafIds:[string,string];attempt:string;scopeDigest:string;graphDigest:string;topology:Topology}
export type AuditWorkerReceipt={inputDigest:string;instanceId:string;leafId:string;result:TopologyResult;resultDigest:string}
export type LocalGraphAuditReceipt={schema:typeof GRAPH_AUDIT_SCHEMA;trust:'browser-local-checked';taskId:string;leafIds:[string,string];attempt:string;scopeDigest:string;graphDigest:string;inputDigest:string;neo:AuditWorkerReceipt;verifier:AuditWorkerReceipt;checkedAt:string;receiptDigest:string}
const sha=(s:unknown)=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
const task=(s:unknown)=>typeof s==='string'&&/^task-[a-f0-9-]{36}$/.test(s)
export async function topologyInput(graph:QueueView){if(graph.schema!=='ourstudio.admin-work-queue.v1'||!sha(graph.seedDigest)||graph.nodes.length<1||graph.nodes.length>7200)throw Error('Exact private graph required.');const topology:Topology={root:graph.root,seedDigest:graph.seedDigest,nodes:graph.nodes.map(({id,label,children,dependsOn})=>({id,label,children:[...children],dependsOn:[...dependsOn]}))};return {topology,graphDigest:await sha256(canonicalJson(topology))}}
export function registeredAuditTask(graph:QueueView,id:string){if(!task(id))return false;const root=graph.nodes.find(n=>n.id===id);if(!root||root.historical!==null||!isGraphAuditCommand(root.label)||root.children.length!==2||root.children[0]!==id+'.1'||root.children[1]!==id+'.2')return false;return GRAPH_AUDIT_LEAVES.every((label,index)=>{const n=graph.nodes.find(n=>n.id===root.children[index]);return !!n&&n.historical===null&&n.label===label&&n.children.length===0&&JSON.stringify(n.dependsOn)===JSON.stringify(index?[root.children[0]]:[])})}
export async function makeAuditInput(graph:QueueView,taskId:string,scopeDigest:string,attempt:string):Promise<AuditInput>{if(!registeredAuditTask(graph,taskId)||!sha(scopeDigest)||!/^[a-f0-9-]{36}$/.test(attempt))throw Error('Select an exact planned dependency-graph audit task.');return {schema:GRAPH_AUDIT_SCHEMA,taskId,leafIds:[taskId+'.1',taskId+'.2'],attempt,scopeDigest,...await topologyInput(graph)}}
export const auditInputDigest=(input:AuditInput)=>sha256(canonicalJson(input))
export async function workerAuditReceipt(input:AuditInput,leafId:string,instanceId:string,result:TopologyResult):Promise<AuditWorkerReceipt>{return {inputDigest:await auditInputDigest(input),instanceId,leafId,result,resultDigest:await sha256(canonicalJson(result))}}
export async function checkWorkerAuditReceipt(input:AuditInput,raw:unknown,leafId:string,instanceId:string):Promise<boolean>{const r=raw as AuditWorkerReceipt;if(!r||r.inputDigest!==await auditInputDigest(input)||r.instanceId!==instanceId||r.leafId!==leafId||!r.result||Object.keys(r.result).sort().join(',')!=='leaves,nodes,parentEdges,prerequisites'||!Object.values(r.result).every(x=>Number.isSafeInteger(x)&&x>=0)||r.resultDigest!==await sha256(canonicalJson(r.result)))return false;return r.result.nodes===input.topology.nodes.length&&r.result.leaves<=r.result.nodes&&r.result.parentEdges===r.result.nodes-1}
export async function finalizeLocalGraphAudit(input:AuditInput,neo:AuditWorkerReceipt,verifier:AuditWorkerReceipt,checkedAt:string):Promise<LocalGraphAuditReceipt>{if(neo.instanceId===verifier.instanceId||!await checkWorkerAuditReceipt(input,neo,input.leafIds[0],input.attempt+':neo')||!await checkWorkerAuditReceipt(input,verifier,input.leafIds[1],input.attempt+':verify')||neo.resultDigest!==verifier.resultDigest||!Number.isFinite(Date.parse(checkedAt)))throw Error('Independent topology verification did not match.');const body:Omit<LocalGraphAuditReceipt,'receiptDigest'>={schema:GRAPH_AUDIT_SCHEMA,trust:'browser-local-checked',taskId:input.taskId,leafIds:input.leafIds,attempt:input.attempt,scopeDigest:input.scopeDigest,graphDigest:input.graphDigest,inputDigest:await auditInputDigest(input),neo,verifier,checkedAt};return {...body,receiptDigest:await sha256(canonicalJson(body))}}
export async function verifyLocalGraphAudit(graph:QueueView,scopeDigest:string,raw:unknown):Promise<boolean>{try{const r=raw as LocalGraphAuditReceipt;if(!r||r.schema!==GRAPH_AUDIT_SCHEMA||r.trust!=='browser-local-checked'||r.scopeDigest!==scopeDigest)return false;const input=await makeAuditInput(graph,r.taskId,scopeDigest,r.attempt);return canonicalJson(r)===canonicalJson(await finalizeLocalGraphAudit(input,r.neo,r.verifier,r.checkedAt))}catch{return false}}

/** Task completion is historical evidence, not a claim that the current graph
 * still equals the audited graph. Reuse requires exact task topology and either
 * the encrypted snapshot or the independently matching append-only prefix. */
export type SavedGraphAuditEvidence={schema:'ourstudio.local-graph-audit-evidence.v2';receipt:LocalGraphAuditReceipt;graph:QueueView}
export function exactAuditTaskIdentity(before:QueueView,current:QueueView,id:string){
 if(!registeredAuditTask(before,id)||!registeredAuditTask(current,id))return false
 const ids=[id,id+'.1',id+'.2'];return ids.every(key=>{const a=before.nodes.filter(n=>n.id===key),b=current.nodes.filter(n=>n.id===key);return a.length===1&&b.length===1&&canonicalJson([a[0].id,a[0].label,a[0].children,a[0].dependsOn,a[0].historical])===canonicalJson([b[0].id,b[0].label,b[0].children,b[0].dependsOn,b[0].historical])})
}
/** Legacy receipts contain an exact topology digest and node count. Only the
 * deterministic append-only task sequence can be reversed, never arbitrary edits. */
export function legacyAuditPrefix(current:QueueView,count:number):QueueView|null{
 if(!Number.isSafeInteger(count)||count<1||count>=current.nodes.length||new Set(current.nodes.map(n=>n.id)).size!==current.nodes.length)return null
 const suffix=current.nodes.slice(count),roots=new Set(suffix.filter(n=>task(n.id)&&n.historical===null).map(n=>n.id)),removed=new Set(suffix.map(n=>n.id));if(!roots.size||roots.size>200)return null
 const seen=new Set<string>();for(const n of suffix){const base=n.id.slice(0,41);if(task(n.id)){if(n.historical!==null||seen.has(n.id))return null;seen.add(n.id)}else if(n.historical!==null||!seen.has(base)||!/^task-[a-f0-9-]{36}(?:\.[0-9]+)+$/.test(n.id))return null;if(n.children.some(c=>!removed.has(c)||c.slice(0,41)!==base))return null}
 const prefix=current.nodes.slice(0,count);for(const n of prefix)if([...n.children,...n.dependsOn].some(id=>removed.has(id)&&!roots.has(id)))return null
 const graph={...current,nodes:prefix.map(n=>({...n,children:n.children.filter(id=>!removed.has(id)),dependsOn:n.dependsOn.filter(id=>!removed.has(id))}))};return graph
}
export async function readVerifiedAuditEvidence(current:QueueView,scope:string,raw:unknown,historical=false):Promise<LocalGraphAuditReceipt|null>{
 try{const envelope=raw as SavedGraphAuditEvidence,wrapped=envelope?.schema==='ourstudio.local-graph-audit-evidence.v2',r=wrapped?envelope.receipt:raw as LocalGraphAuditReceipt
  if(!r||!registeredAuditTask(current,r.taskId)||r.scopeDigest!==scope)return null
  if(await verifyLocalGraphAudit(current,scope,r))return r
  if(!historical)return null
  const exact=wrapped?envelope.graph:legacyAuditPrefix(current,r.neo?.result?.nodes)
  return exact&&exactAuditTaskIdentity(exact,current,r.taskId)&&await verifyLocalGraphAudit(exact,scope,r)?r:null
 }catch{return null}
}
export type NextRegisteredAudit={kind:'run';taskId:string}|{kind:'complete';taskId:string;receipt:LocalGraphAuditReceipt}|{kind:'blocked';taskId:string;reason:string}|{kind:'new'}
export async function selectNextRegisteredAudit(graph:QueueView,read:(id:string)=>Promise<LocalGraphAuditReceipt|null>,current:()=>boolean):Promise<NextRegisteredAudit>{
 if(graph.schema!=='ourstudio.admin-work-queue.v1'||new Set(graph.nodes.map(n=>n.id)).size!==graph.nodes.length)throw Error('Exact owner audit queue required.')
 let complete:Extract<NextRegisteredAudit,{kind:'complete'}>|null=null
 for(const n of graph.nodes){if(!current())throw Error('Owner audit scope changed.');if(!task(n.id)||n.historical!==null||!isGraphAuditCommand(n.label))continue
  if(!registeredAuditTask(graph,n.id))return {kind:'blocked',taskId:n.id,reason:'Existing original audit task has unqualified dependency topology. No duplicate created.'}
  const r=await read(n.id);if(!current())throw Error('Owner audit scope changed.');if(!r)return {kind:'run',taskId:n.id}
  if(r.taskId!==n.id)throw Error('Audit completion receipt does not match original task.');complete={kind:'complete',taskId:n.id,receipt:r}
 }
 return complete??{kind:'new'}
}

/** Bounded planning-only grammar. Unknown clauses are not treated as executable code or owner grants. */
export type OwnerPlanningIntent={goal:string;constraints:('component-reuse'|'neo-assigned-leaves'|'resolve-missing-branches'|'show-worker-actions')[];effect:'plan-only'}
export const OWNER_PLAN_TASK_STEPS=['Resolve exact original planning intent and authorized scope','Identify existing graph references and actual missing branches','Prepare independently verified Neo graph proposal without source writes','Retain exact original task planning receipt and reviewed plan graph'] as const
export function parseOwnerPlanningIntent(raw:string):OwnerPlanningIntent|null{
 const normalized=raw.trim(),m=/^Add task:\s*(?:Dot asks Dojo to\s+)?plan\s+(?:the\s+)?([^.!?]+)[.!?]\s*(.*)$/i.exec(normalized);if(!m)return null
 const goal=m[1].trim();if(!goal||goal.length>160||!/^[\p{L}\p{N} ,()'&/-]+$/u.test(goal)||/\b(?:publish|deploy|push|delete|purchase|send|write|execute|implement)\b/i.test(goal))return null
 const constraints:OwnerPlanningIntent['constraints']=[];for(const segment of m[2].split(/[;.!?]+/).map(x=>x.trim()).filter(Boolean)){
  if(/^Every component is a reusable dependency subgraph$/i.test(segment))constraints.push('component-reuse')
  else if(/^Neo may write only the leaves Dojo assigns$/i.test(segment))constraints.push('neo-assigned-leaves')
  else if(/^Resolve missing graph branches and show each actual worker action in the chat$/i.test(segment))constraints.push('resolve-missing-branches','show-worker-actions')
  else if(/^Resolve missing graph branches$/i.test(segment))constraints.push('resolve-missing-branches')
  else if(/^Show each actual worker action in the chat$/i.test(segment))constraints.push('show-worker-actions')
  else return null
 }
 if(!constraints.length||new Set(constraints).size!==constraints.length)return null;return {goal,constraints,effect:'plan-only'}
}
