import type {QueueView} from './server/adminWorkQueue'
/** Select only the exact newly observed task. Ambiguity never chooses a sibling. */
export function addedAdminTask(before:QueueView,after:QueueView,label:string){
 const ids=new Set(before.nodes.map(n=>n.id)),matches=after.nodes.filter(n=>!ids.has(n.id)&&n.label===label.trim())
 if(matches.length!==1)return null
 const node=matches[0],by=new Map(after.nodes.map(n=>[n.id,n]))
 const seen=new Set<string>()
 function find(id:string,trail:string[]):string[]|null{if(seen.has(id))return null;seen.add(id);const n=by.get(id);if(!n)return null;const path=[...trail,id];if(id===node.id)return path;for(const child of n.children){const found=find(child,path);if(found)return found}return null}
 const path=find(after.root,[]);if(!path)return null
 const counted=new Set<string>();function leaves(id:string):number{if(counted.has(id))return 0;counted.add(id);const n=by.get(id);if(!n)return 0;return n.children.length?n.children.reduce((sum,c)=>sum+leaves(c),0):n.status==='planned'?1:0}
 return {node,path,plannedLeaves:node.children.reduce((sum,c)=>sum+leaves(c),0)}
}


// Keep original queue order. Only exact receipt-backed completion skips a task;
// an earlier unsupported or unfinished task must not silently select a sibling.
type FirstTaskReceipt=import('./privateAdminTaskPlanner').TaskInputReceipt
type OriginalTaskOutcome=import('./ownerGraphAuditContract').TaskInput
type OriginalTaskNode=QueueView['nodes'][number]
export type NextOriginalTaskSelection={kind:'ready';task:OriginalTaskNode;outcome:'static-source-label'|'static-source-style';first:FirstTaskReceipt|null}|{kind:'blocked';task:OriginalTaskNode;reason:string}|{kind:'done'}
export async function selectNextOriginalTask(queue:QueueView,ports:{
 current:()=>boolean;readFirst:(taskId:string)=>Promise<FirstTaskReceipt|null>;readCompleted:(taskId:string,kind:OriginalTaskOutcome['requestedOutcome'])=>Promise<string[]>
 auditComplete:(taskId:string)=>Promise<boolean>;resolve:(taskId:string,leafId:string)=>OriginalTaskOutcome;exactSourceTopology:(taskId:string)=>boolean
}):Promise<NextOriginalTaskSelection>{
 if(queue.schema!=='ourstudio.admin-work-queue.v1'||new Set(queue.nodes.map(n=>n.id)).size!==queue.nodes.length||!queue.nodes.some(n=>n.id===queue.root))throw Error('Exact original private task queue unavailable.')
 const check=()=>{if(!ports.current())throw Error('Owner or task scope changed.')}
 for(const task of queue.nodes){
  check();if(!/^task-[a-f0-9-]{36}$/.test(task.id)||task.historical!==null)continue
  if(await ports.auditComplete(task.id)){check();continue}check()
  const first=await ports.readFirst(task.id);check();let resolved:OriginalTaskOutcome
  try{resolved=ports.resolve(task.id,task.id+'.1')}catch{return {kind:'blocked',task,reason:'No qualified typed source recipe for the next original task. Clarify its exact source target and requested change.'}}
  if(first&&(first.result.taskId!==task.id||first.result.leafId!==task.id+'.1'||JSON.stringify(first.result)!==JSON.stringify(resolved)))return {kind:'blocked',task,reason:'Original task input receipt changed; no candidate requested.'}
  // Conversation-only records are not source tasks; never change their historical status.
  if(resolved.requestedOutcome==='conversation-greeting')continue
  if(first){const done=await ports.readCompleted(task.id,resolved.requestedOutcome);check();if([2,3,4].every(n=>done.includes(task.id+'.'+n)))continue}
  if(!ports.exactSourceTopology(task.id))return {kind:'blocked',task,reason:'Original source-task prerequisite topology is not qualified. No worker assigned.'}
  return {kind:'ready',task,outcome:resolved.requestedOutcome,first}
 }
 return {kind:'done'}
}
