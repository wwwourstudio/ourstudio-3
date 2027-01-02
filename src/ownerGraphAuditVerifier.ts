import {OWNER_PLAN_TASK_STEPS,type OwnerPlanningIntent,type Topology,type TopologyResult,type TaskInput,type StaticTaskSourceLabel} from './ownerGraphAuditContract'
import type {QueueView} from './server/adminWorkQueue'
import {validSourceLabelRequest} from './dojoSourceLabelRequest'
import {validSourceStyleQuery,type SourceStyleIntent} from './sourceStyleSynthesis'
import {parseSourceStyleValue} from './sourceStyleRegistry'
import {SOURCE_LEAF_OPERATION_TARGET} from './sourceLeafOperationDescriptor'
/** Independent depth-first verifier. Unlike Neo's in-degree elimination, this
 * visits the hierarchy from its root and checks dependency DFS colours. */
export function independentlyAuditTopology(t:Topology):TopologyResult{
 const by=Object.create(null) as Record<string,Topology['nodes'][number]>,treeSeen=new Set<string>()
 for(const n of t.nodes){if(by[n.id])throw Error('Duplicate graph node.');by[n.id]=n}
 if(!by[t.root])throw Error('Missing root.')
 let leaves=0,parentEdges=0,prerequisites=0
 const stack=[t.root];while(stack.length){const id=stack.pop()!,n=by[id];if(!n||treeSeen.has(id))throw Error('Missing, shared or cyclic child.');treeSeen.add(id);if(!n.children.length)leaves++;for(const ref of n.children){parentEdges++;stack.push(ref)}}
 if(treeSeen.size!==t.nodes.length)throw Error('Disconnected hierarchy.')
 const complete=new Set<string>(),visiting=new Set<string>()
 for(const n of t.nodes){
  if(new Set(n.dependsOn).size!==n.dependsOn.length)throw Error('Duplicate dependency.');prerequisites+=n.dependsOn.length
  const work:[string,boolean][]=[[n.id,false]]
  while(work.length){const [id,exit]=work.pop()!;if(!by[id])throw Error('Missing prerequisite.');if(exit){visiting.delete(id);complete.add(id);continue}if(complete.has(id))continue;if(visiting.has(id))throw Error('Cyclic prerequisite.');visiting.add(id);work.push([id,true]);for(const ref of by[id].dependsOn)work.push([ref,false])}
 }
 return {nodes:treeSeen.size,leaves,parentEdges,prerequisites}
}

/** Independent grammar check: separate the exact quoted fields from surrounding
 * syntax and match both supported word orders, without calling Neo's parser. */
function verifyStaticTaskRequest(raw:string,label:StaticTaskSourceLabel){
 if(!validSourceLabelRequest(label)||Object.keys(label).sort().join(',')!=='after,before,path')return false
 const text=raw.trim().replace(/[“”]/g,'"').replace(/^(?:(?:hey|hi|hello)\s+)?dojo[ ,!:]+/i,'').replace(/^(?:(?:please|(?:can|could|would|will) you|i (?:want|need) you to)\s+){1,2}/i,'').trim().replace(/[.!?]$/,'')
 const parts=text.split('"')
 if(parts.length!==5||parts[1]!==label.before||parts[3]!==label.after||parts[2].trim().toLowerCase()!=='to')return false
 const prefix=parts[0].trim(),tail=parts[4].trim()
 const lead=/^(?:change|replace|rename)\s+(?:the\s+)?(?:(?:UI|account menu|menu|button|heading|navigation|visible|accessibility|page|site)\s+)?label(?:\s+(.*))?$/i.exec(prefix)
 if(!lead)return false
 const suffix=lead[1]??''
 if(suffix===''||suffix.toLowerCase()==='from'){const pathLast=/^in\s+(\S+)$/i.exec(tail);return !!pathLast&&pathLast[1]===label.path}
 const pathFirst=/^in\s+(\S+)\s+from$/i.exec(suffix)
 return !!pathFirst&&pathFirst[1]===label.path&&tail===''
}
/** Independent quoted selector grammar; this does not invoke Neo's parser. */
function verifyStyleTaskRequest(raw:string,value:SourceStyleIntent){
 const normalized=raw.trim().replace(/^dojo[ ,!:]+/i,'').replace(/^please\s+/i,'').replace(/[.!?]$/,'')
 const parts=normalized.split('"')
 if(parts.length!==3||parts[1]!==value?.value)return false
 const lead=/^(?:set|change) (?:the )?(font size|text colou?r|background colou?r|gap) of \[(aria-label|data-el)=$/i.exec(parts[0]),tail=/^\] to (#[A-Fa-f0-9]{6}|(?:0|[1-9][0-9]?)px) in (src\/components\/[A-Za-z0-9_/-]+\.tsx)$/.exec(parts[2])
 if(!lead||!tail||lead[2].toLowerCase()!==value.attribute||tail[2]!==value.path||!validSourceStyleQuery({...value,revision:'0'.repeat(40),tree:'0'.repeat(40)}))return false
 const m=parseSourceStyleValue(lead[1],tail[1]);return !!m&&(m.property==='fontSize'?'fontSize' in value&&value.fontSize===m.value:!('fontSize' in value)&&value.property===m.property&&value.styleValue===m.value)
}

/** Independent plan-only grammar checks exact clauses, not Neo's parser. */
function independentlyVerifyPlanIntent(request:string,value:OwnerPlanningIntent){
 if(!value||Object.keys(value).sort().join(',')!=='constraints,effect,goal'||value.effect!=='plan-only'||typeof value.goal!=='string'||!Array.isArray(value.constraints))return false
 const parts=request.trim().split(/[;.!?]+/).map(s=>s.trim()).filter(Boolean),head=parts.shift()??'',prefix=/^Add task:\s*(?:Dot asks Dojo to\s+)?plan\s+(?:the\s+)?/i.exec(head);if(!prefix||head.slice(prefix[0].length).trim()!==value.goal||value.goal.length<1||value.goal.length>160||/[^\p{L}\p{N} ,()'&/-]/u.test(value.goal)||/\b(?:publish|deploy|push|delete|purchase|send|write|execute|implement)\b/i.test(value.goal))return false
 const clauses:Record<string,OwnerPlanningIntent['constraints']>={'every component is a reusable dependency subgraph':['component-reuse'],'neo may write only the leaves dojo assigns':['neo-assigned-leaves'],'resolve missing graph branches and show each actual worker action in the chat':['resolve-missing-branches','show-worker-actions'],'resolve missing graph branches':['resolve-missing-branches'],'show each actual worker action in the chat':['show-worker-actions']},expected:OwnerPlanningIntent['constraints']=[]
 if(!/[.!?]/.test(request)||!parts.length)return false;for(const p of parts){const known=clauses[p.toLowerCase()];if(!known)return false;expected.push(...known)}return new Set(expected).size===expected.length&&JSON.stringify(expected)===JSON.stringify(value.constraints)
}
export function verifyOwnerTaskInput(queue:QueueView,result:TaskInput):boolean{
 if(queue.schema!=='ourstudio.admin-work-queue.v1'||!result||result.schema!=='ourstudio.owner-task-input.v1'||!/^task-[a-f0-9-]{36}$/.test(result.taskId)||result.graphSeed!==queue.seedDigest||result.leafId!==result.taskId+'.1'||typeof result.request!=='string')return false
 const original=queue.nodes.filter(n=>n.id===result.taskId&&n.historical===null),leaf=queue.nodes.filter(n=>n.id===result.leafId&&n.historical===null)
 if(original.length!==1||leaf.length!==1||original[0].label!==result.request||original[0].children[0]!==result.leafId||leaf[0].children.length)return false
 if(result.requestedOutcome==='conversation-greeting'){
  if(leaf[0].dependsOn.length||original[0].scope==='account')return false
  if(Object.keys(result).sort().join(',')!=='affectedPrivateDependency,graphSeed,leafId,reply,request,requestedOutcome,schema,taskId'||result.affectedPrivateDependency!==null)return false
  const words=result.request.trim().replace(/[?!.]+$/,'').toLowerCase().trim().split(/[ ,]+/),greeting=words.length===1&&['dojo','hi','hello','hey'].includes(words[0])||words.length===2&&['hi','hello','hey'].includes(words[0])&&words[1]==='dojo'
  return greeting&&result.reply==='Hi! I’m Dojo. What would you like to work on in OurStudio?'
 }
 if(result.requestedOutcome==='graph-plan')return (original[0].scope===undefined||original[0].scope==='dojo')&&leaf[0].label===OWNER_PLAN_TASK_STEPS[0]&&!leaf[0].dependsOn.length&&original[0].children.length===4&&original[0].children.every((id,i)=>id===result.taskId+'.'+(i+1))&&Object.keys(result).sort().join(',')==='affectedPrivateDependency,graphSeed,leafId,planIntent,reply,request,requestedOutcome,schema,taskId'&&result.affectedPrivateDependency===null&&result.reply==='Exact plan-only request verified. Existing graph references, missing branches and an actual reviewed Neo graph proposal are still required. No source changed.'&&independentlyVerifyPlanIntent(result.request,result.planIntent)
 if(result.requestedOutcome==='static-source-style')return !original[0].scope&&!leaf[0].dependsOn.length&&Object.keys(result).sort().join(',')==='affectedPrivateDependency,graphSeed,leafId,reply,request,requestedOutcome,schema,sourceStyle,taskId'&&result.affectedPrivateDependency===SOURCE_LEAF_OPERATION_TARGET&&result.reply==='Exact typed source style request resolved. Source binding and candidate execution are still pending; no source changed.'&&verifyStyleTaskRequest(result.request,result.sourceStyle)
 const refs=leaf[0].dependsOn
 if(original[0].scope==='account'){
  if(refs.length!==1||refs[0]!=='6.2')return false
  const account=queue.nodes.filter(n=>n.id==='6.2')
  if(account.length!==1||account[0].scope!=='account'||!['L','C','W','O'].includes(account[0].historical??'')||!(/\baccount\b|owner project|identity/i.test(account[0].label))||account[0].children.filter(x=>x===result.taskId).length!==1)return false
 }else if(refs.length!==0)return false
 return result.requestedOutcome==='static-source-label'&&Object.keys(result).sort().join(',')==='affectedPrivateDependency,graphSeed,leafId,reply,request,requestedOutcome,schema,sourceLabel,taskId'&&result.affectedPrivateDependency===SOURCE_LEAF_OPERATION_TARGET&&result.reply==='Exact static label request resolved. Source binding and candidate execution are still pending; no source changed.'&&verifyStaticTaskRequest(result.request,result.sourceLabel)
}
