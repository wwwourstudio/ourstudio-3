import {workflowLibraryAsDependencyTree,workflowTemplateMapId} from './workflowLibrary'
import type {DepIssue,DepNode} from './dependencyMap'
import type {QueueView} from './server/adminWorkQueue'
import {validOwnerTaskId} from './ownerAdminGraphContract'
/** Project the actual signed-in owner's declared task subgraphs into the
 * same ordinary editor map. Historical seed claims are not promoted to work. */
export function sourceProjectTaskGraph(queue:QueueView):DepNode|null{
 const by=new Map(queue.nodes.map(n=>[n.id,n])),included=new Set<string>()
 const roots=queue.nodes.filter(n=>validOwnerTaskId(n.id))
 function include(id:string){if(included.has(id))return;const node=by.get(id);if(!node)return;included.add(id);node.children.forEach(include)}
 roots.forEach(r=>include(r.id))
 const id=(value:string)=>'owner-task:'+value
 function build(value:string,root=false):DepNode{const n=by.get(value)!,children=n.children.filter(c=>included.has(c)).map(c=>build(c)),issues:DepIssue[]=root&&n.status!=='verified'?[{id:id(value)+':declared',severity:'warning',code:'DOJO_DECLARED',message:'Owner-requested work · '+n.status+'. No completed source change is inferred.',fixLabel:'Review Dojo plan'}]:[],warningCount=issues.length+children.reduce((s,c)=>s+c.warningCount,0)
  return {id:id(value),label:n.label,sublabel:'Private Dojo plan · '+n.status,kind:children.length?'group':'leaf',requirementIds:[...n.dependsOn.filter(c=>included.has(c)).map(id),...(root&&workflowTemplateMapId(n.label)?[workflowTemplateMapId(n.label)!]:[])],status:warningCount?'warning':'ok',ownStatus:issues.length?'warning':'ok',issues,issueCount:warningCount,errorCount:0,warningCount,children}
 }
 const children=[workflowLibraryAsDependencyTree(),...roots.map(n=>build(n.id,true))],warningCount=children.reduce((s,c)=>s+c.warningCount,0)
 return {id:'owner-requested-tasks',label:'Owner-requested work',sublabel:'Private task instances and reusable versioned workflow library',kind:'group',status:warningCount?'warning':'ok',ownStatus:'ok',issues:[],issueCount:warningCount,errorCount:0,warningCount,children}
}
