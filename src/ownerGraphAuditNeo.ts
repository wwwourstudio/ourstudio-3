import {parseOwnerPlanningIntent,OWNER_PLAN_TASK_STEPS,type Topology,type TopologyResult,type TaskInput} from './ownerGraphAuditContract'
import type {QueueView} from './server/adminWorkQueue'
import {parseSourceLabelRequest} from './dojoSourceLabelRequest'
import {parseSourceStyleIntent} from './sourceStyleSynthesis'
import {SOURCE_LEAF_OPERATION_TARGET} from './sourceLeafOperationDescriptor'

/** Neo checks all edges using queue-based topological elimination, and each
 * non-root node must have precisely one parent. No source mutation. */
export function neoAuditTopology(t:Topology):TopologyResult{
 const nodes=t.nodes,by=new Map(nodes.map(n=>[n.id,n]));if(by.size!==nodes.length||!by.has(t.root))throw Error('Missing or duplicate graph node.')
 let parentEdges=0,prerequisites=0,leaves=0
 const ensure=(kind:'children'|'dependsOn')=>{
  const incoming=new Map(nodes.map(n=>[n.id,0]));for(const n of nodes){const links=n[kind];if(new Set(links).size!==links.length)throw Error('Duplicate edge.');for(const id of links){if(!by.has(id))throw Error('Missing dependency.');incoming.set(id,incoming.get(id)!+1)}}
  if(kind==='children'){if(incoming.get(t.root)!==0||[...incoming].some(([id,n])=>id!==t.root&&n!==1))throw Error('Graph hierarchy is not a rooted tree.')}
  const ready=[...incoming].filter(([,n])=>n===0).map(([id])=>id);let count=0;for(let i=0;i<ready.length;i++){const n=by.get(ready[i])!;count++;for(const id of n[kind]){const d=incoming.get(id)!-1;incoming.set(id,d);if(d===0)ready.push(id)}}
  if(count!==nodes.length)throw Error('Graph cycle detected.')
 }
 ensure('children');ensure('dependsOn')
 for(const n of nodes){if(!n.children.length)leaves++;parentEdges+=n.children.length;prerequisites+=n.dependsOn.length}
 return {nodes:nodes.length,leaves,parentEdges,prerequisites}
}

/** Only an exact greeting or the installed static label grammar is admitted.
 * A source request cannot manufacture a source location, candidate or compile. */
export function supportsOwnerTaskInput(request:string){
 const normalized=request.trim().replace(/[?!.]+$/,'').trim().toLowerCase().replace(/\s+/g,' '),label=parseSourceLabelRequest(request)
 return /^(?:dojo|(?:hi|hello|hey)(?:[ ,]+dojo)?)$/.test(normalized)||Boolean(label&&!label.kind)||Boolean(parseSourceStyleIntent(request))||Boolean(parseOwnerPlanningIntent(request))
}
export function plannedSourceTaskSteps(request:string){
 const style=parseSourceStyleIntent(request),label=parseSourceLabelRequest(request)
 if(!style&&(!label||label.kind))return null
 return {style:Boolean(style),labels:[style?'Bind exact typed source style to existing style synthesis recipe':'Bind exact static source label to existing source replacement recipe','Execute and independently verify exact Neo source candidate','Retain exact successful candidate compiler receipt; no publication']}
}

export function resolveOwnerTaskInput(queue:QueueView,taskId:string,leafId:string):TaskInput{
 if(queue.schema!=='ourstudio.admin-work-queue.v1'||!/^task-[a-f0-9-]{36}$/.test(taskId)||leafId!==taskId+'.1')throw Error('Exact owner task and first leaf are required.')
 const task=queue.nodes.filter(n=>n.id===taskId),leaf=queue.nodes.filter(n=>n.id===leafId)
 if(task.length!==1||leaf.length!==1||task[0].historical!==null||leaf[0].historical!==null||task[0].children[0]!==leafId||leaf[0].children.length)throw Error('Task input leaf unavailable.')
 const request=task[0].label,normalized=request.trim().replace(/[?!.]+$/,'').trim().toLowerCase().replace(/\s+/g,' ')
 if(/^(?:dojo|(?:hi|hello|hey)(?:[ ,]+dojo)?)$/.test(normalized)&&leaf[0].dependsOn.length===0&&task[0].scope!=='account')return {schema:'ourstudio.owner-task-input.v1',taskId,leafId,requestedOutcome:'conversation-greeting',affectedPrivateDependency:null,request,graphSeed:queue.seedDigest,reply:'Hi! I’m Dojo. What would you like to work on in OurStudio?'}
 const planning=parseOwnerPlanningIntent(request)
 if(planning){if(leaf[0].label!==OWNER_PLAN_TASK_STEPS[0]||leaf[0].dependsOn.length||task[0].children.length!==4||task[0].children.some((id,i)=>id!==taskId+'.'+(i+1))||task[0].scope!==undefined&&task[0].scope!=='dojo')throw Error('Exact original plan-only task topology required.');return {schema:'ourstudio.owner-task-input.v1',taskId,leafId,requestedOutcome:'graph-plan',affectedPrivateDependency:null,request,graphSeed:queue.seedDigest,planIntent:planning,reply:'Exact plan-only request verified. Existing graph references, missing branches and an actual reviewed Neo graph proposal are still required. No source changed.'}}
 const style=parseSourceStyleIntent(request)
 if(style){if(leaf[0].dependsOn.length||task[0].scope)throw Error('Unsupported style task prerequisite.');return {schema:'ourstudio.owner-task-input.v1',taskId,leafId,requestedOutcome:'static-source-style',affectedPrivateDependency:SOURCE_LEAF_OPERATION_TARGET,request,graphSeed:queue.seedDigest,sourceStyle:style,reply:'Exact typed source style request resolved. Source binding and candidate execution are still pending; no source changed.'}}
 const label=parseSourceLabelRequest(request)
 if(!label||label.kind)throw Error('Unsupported exact task input.')
 const refs=leaf[0].dependsOn
 if(task[0].scope==='account'){
  const account=queue.nodes.filter(n=>n.id===refs[0])
  if(refs.length!==1||account.length!==1||refs[0]!=='6.2'||account[0].scope!=='account'||!['L','C','W','O'].includes(account[0].historical??'')||!/\baccount\b|owner project|identity/i.test(account[0].label)||account[0].children.filter(x=>x===taskId).length!==1)throw Error('Exact historical Account reference required.')
 }else if(refs.length)throw Error('Unsupported task input prerequisite.')
 const sourceLabel={path:label.path,before:label.before,after:label.after}
 return {schema:'ourstudio.owner-task-input.v1',taskId,leafId,requestedOutcome:'static-source-label',affectedPrivateDependency:SOURCE_LEAF_OPERATION_TARGET,request,graphSeed:queue.seedDigest,sourceLabel,reply:'Exact static label request resolved. Source binding and candidate execution are still pending; no source changed.'}
}
