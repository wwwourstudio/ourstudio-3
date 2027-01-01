import type {QueueView} from './server/adminWorkQueue'
import type {SourceLeafEvent} from './runDojoSourceLeafPlan'
import type {LeafCandidate,LeafCompileReceipt} from './dojoSourceLeafPlan'
import type {SourceModuleGraph} from './sourceModuleGraph'
import type {TodoRunState} from './ThinkingTodo'
import type {LocalGraphAuditProgress} from './ownerGraphAuditClient'
import {validOwnerTaskId} from './ownerAdminGraphContract'
export type AdminDojoTodoInput={ownerQueue?:QueueView|null;auditProgress:Record<string,LocalGraphAuditProgress['phase']>;leafEvents:SourceLeafEvent[];leafCandidate:LeafCandidate|null;leafCompile:LeafCompileReceipt|null;leafRunning:boolean;moduleGraph:SourceModuleGraph|null;todoRowLimit:number}
/** Read-only projection of actual queue and source worker evidence. */
export function adminDojoTodoModel({ownerQueue,auditProgress,leafEvents,leafCandidate,leafCompile,leafRunning,moduleGraph,todoRowLimit}:AdminDojoTodoInput){
 const actualLeafSteps=[...new Set(leafEvents.map(e=>e.id))].map(id=>{const last=leafEvents.filter(e=>e.id===id).at(-1)!;return {label:id,status:(last.state==='verified'?'done':last.state==='running'?'in_progress':last.state==='failed'?'failed':last.state==='blocked'?'waiting':'pending') as import('./builderData').TodoStepStatus,detail:last.message}})
 const archivedCandidate=Boolean(leafCandidate&&moduleGraph&&leafCandidate.revision!==moduleGraph.revision)
 const activeLeafRun:TodoRunState={phaseLabel:'Source leaf plan',running:leafRunning,failed:actualLeafSteps.some(s=>s.status==='failed')||leafCompile?.status==='diagnostics',steps:[...actualLeafSteps,...(leafCandidate?[{label:'Compile exact assembled candidate',status:(leafCompile?.status==='clean'?'done':leafCompile?.status==='diagnostics'?'failed':leafRunning?'in_progress':'waiting') as import('./builderData').TodoStepStatus,detail:leafCompile?.status==='diagnostics'?`${leafCompile.total} compiler errors. ${archivedCandidate?'Historical candidate; not the current release.':'This candidate cannot be published.'}`:leafCompile?.status==='clean'?'Exact candidate compiler receipt verified.':'Awaiting exact compiler receipt.'}]:[])],thoughts:[]}
 const taskPriority=(n:QueueView['nodes'][number])=>n.status==='error'||n.status==='working'||['neo','verifier','saving','error'].includes(auditProgress[n.id])
 const taskNodes=(ownerQueue?.nodes.filter(n=>validOwnerTaskId(n.id))??[]).sort((a,b)=>Number(taskPriority(b))-Number(taskPriority(a)))
 const hasSourceTask=actualLeafSteps.length>0||Boolean(leafCandidate),totalTodoRows=taskNodes.length+Number(hasSourceTask)
 const sourcePriority=hasSourceTask&&!archivedCandidate&&(leafRunning||Boolean(activeLeafRun.failed))
 const visibleRows=(sourcePriority?[null,...taskNodes]:[...taskNodes,...(hasSourceTask?[null]:[])]).slice(0,todoRowLimit)
 const hiddenTodoRows=Math.max(0,totalTodoRows-todoRowLimit)
 const taskById=new Map(ownerQueue?.nodes.map(n=>[n.id,n])??[])
 const taskSteps=(ids:string[],depth=0,audit?:LocalGraphAuditProgress['phase']):import('./ThinkingTodo').TodoRunState['steps']=>ids.flatMap((id,index)=>{const n=taskById.get(id);if(!n)return [];const own=auditProgress[id],observed=own==='complete'?'done':own==='error'?'failed':own==='neo'||own==='verifier'||own==='saving'?'in_progress':audit==='complete'?'done':audit==='neo'&&index===0?'in_progress':audit==='verifier'&&index===0?'done':audit==='verifier'&&index===1||audit==='saving'?'in_progress':audit==='error'?'failed':null;return [{label:'  '.repeat(depth)+n.label,status:(observed??(n.status==='verified'?'done':n.status==='error'?'failed':n.status==='working'?'in_progress':n.status==='blocked'?'waiting':'pending')) as import('./builderData').TodoStepStatus,detail:own==='complete'?'Exact Neo input and independent receipt verified.':own==='error'?'Exact task input operation failed.':observed?(own==='neo'||audit==='neo'?'Neo is checking the assigned dependency.':own==='verifier'||audit==='verifier'?'Checking the returned result.':own==='saving'||audit==='saving'?'Saving and verifying the receipt.':undefined):n.status==='blocked'?'Waiting for prerequisites.':undefined},...taskSteps(n.children,depth+1)]})
 return {actualLeafSteps,archivedCandidate,activeLeafRun,taskNodes,totalTodoRows,visibleRows,hiddenTodoRows,taskSteps}
}
