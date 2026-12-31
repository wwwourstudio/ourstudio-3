import type {DepNode} from './dependencyMap'
import type {QueueNode} from './server/adminWorkQueue'
/** Versioned reusable workflow definitions. A definition never grants authority or
 * claims execution. Only the existing typed entry point may mint its own receipt.
 * Project-specific bindings live in immutable planned task rows, not this catalog. */
export type WorkflowLeaf={id:string;label:string;kind:'leaf';component:string}
export type WorkflowGroup={id:string;label:string;kind:'group';children:readonly WorkflowNode[]}
export type WorkflowNode=WorkflowLeaf|WorkflowGroup
export type WorkflowDefinition={id:string;version:number;label:string;parameter:string;command?:string;groups:readonly WorkflowGroup[]}
const leaf=(id:string,label:string,component:string):WorkflowLeaf=>({id,label,kind:'leaf',component})
const group=(id:string,label:string,...children:WorkflowNode[]):WorkflowGroup=>({id,label,kind:'group',children})
// Shared operations are references, not independently invented copies of code.
const authority=group('authority','Authority and exact scope',leaf('owner','Verify current owner and site scope','owner-authority'),leaf('pin','Read exact current source/graph revision','revision-pin'))
const evidence=group('evidence','Independent evidence',leaf('verify','Independently verify exact output','independent-verifier'),leaf('receipt','Retain scoped receipt and roll up notes','receipt-store'))
const source=group('source','Source inventory',leaf('grant','Validate single-repository GitHub App grant','github-grant'),leaf('manifest','Read exact Git tree and file hashes','source-manifest'),leaf('regions','Index modular code regions and dependency edges','source-module-graph'))
const worker=group('neo','Neo source execution',leaf('assign','Bind a qualified recipe to exact authorized leaves','scoped-neo-dispatch'),leaf('write','Produce only assigned code candidate','neo-leaf-writer'),leaf('assemble','Assemble dependencies and compile exact candidate','candidate-compiler'))
const release=group('release','Approved release',leaf('approval','Confirm exact artifact and qualified release authority','release-approval'),leaf('publish','Publish exact approved artifact through enrolled connection','release-port'),leaf('readback','Compare public HTTPS bytes and retain rollback reference','release-readback'))
const catalogue:WorkflowDefinition[]=[
 {id:'source-audit',version:1,label:'Source audit',parameter:'Current OurStudio source',command:'Audit source code',groups:[authority,source,group('compiler','Exact compiler',leaf('typecheck','Run the existing confined TypeScript compiler','source-diagnostics')),evidence]},
 {id:'graph-audit',version:1,label:'Dependency graph audit',parameter:'Current owner graph',command:'Audit dependency graph',groups:[authority,group('topology','Independent graph checks',leaf('neo','Check topology using existing Neo worker','graph-audit-neo'),leaf('verifier','Independently check topology and match receipt','graph-audit-verifier')),evidence]},
 {id:'github-audit',version:1,label:'GitHub health',parameter:'Current OurStudio repository',command:'Audit GitHub',groups:[authority,group('checks','Repository and pull request evidence',leaf('heads','Read exact GitHub heads and checks','github-audit'),leaf('failures','Associate failed checks with affected source dependency','github-audit-receipt')),evidence]},
 {id:'source-edit',version:1,label:'Edit exact source leaves',parameter:'JSON exact leaf replacement proposal',command:'Edit source leaves:',groups:[authority,source,worker,evidence]},
 {id:'map',version:1,label:'Open dependency map',parameter:'Current owner workspace',command:'Open the dependency map',groups:[authority,group('view','Workspace navigation',leaf('open','Open actual dependency map','workspace-navigation'),leaf('observe','Observe selected view','workspace-readback'))]},
 {id:'todo',version:1,label:'Open to-do list',parameter:'Current owner workspace',command:'Open the to-do list',groups:[authority,group('view','Workspace navigation',leaf('open','Open actual to-do list','workspace-navigation'),leaf('observe','Observe selected view','workspace-readback'))]},
 {id:'preview',version:1,label:'Open live preview',parameter:'Current owner workspace',command:'Open preview',groups:[authority,group('view','Workspace navigation',leaf('open','Open actual preview','workspace-navigation'),leaf('observe','Observe rendered project','workspace-readback'))]},
 {id:'execution',version:1,label:'Dojo → Neo source execution',parameter:'Requested code change or exact source leaf',groups:[authority,source,group('plan','Dojo planning',leaf('lookup','Find existing qualified reusable workflow','workflow-library'),leaf('closure','Plan exact dependency closure and parameters','source-module-graph')),worker,evidence,release]},
 {id:'chat',version:1,label:'Conversation workflow',parameter:'Requested outcome and active project',groups:[authority,group('conversation','Conversation subgraph',leaf('turn','Persist request as immutable owner conversation turn','owner-transcript'),leaf('intent','Resolve verified intent or collect missing parameter','protected-chat-intent'),leaf('reuse','Retrieve matching workflow/version','workflow-library'),leaf('plan','Bind request to existing graph or declare missing recipe','owner-task-planner')),group('progress','Live execution projection',leaf('events','Stream actual worker transitions','worker-events'),leaf('diff','Display candidate code and graph changes','source-project-map')),evidence]},
 {id:'component-build',version:1,label:'Build reusable component',parameter:'Typed component graph JSON',command:'Create component from graph:',groups:[authority,group('component','Reusable component source',leaf('validate','Validate named modular component graph','component-graph-contract'),leaf('plan','Resolve component dependencies and exact leaves','component-graph-plan'),leaf('dispatch','Run existing scoped component Neo workers','component-worker'),leaf('retain','Retain verified modular source candidate','component-candidate')),evidence]},
 {id:'site-building',version:1,label:'Site building',parameter:'Site DNA and requested capability',groups:[authority,group('dna','Site DNA and layout',leaf('brand','Bind site DNA and content parameters','site-dna'),leaf('pages','Select page/section/component dependency graphs','site-component-graph')),group('build','Build the site',leaf('generate','Assign reusable component recipes to Neo','component-generator'),leaf('render','Assemble candidate and update preview','graph-site-compiler'),leaf('quality','Check actual responsive layout and functional dependencies','site-quality')),evidence,release]},
 {id:'firebase-spark',version:1,label:'Firebase Spark',parameter:'Existing owner Firebase project; no billing upgrade',groups:[authority,group('cloud','Free quota and cloud working cache',leaf('limits','Read official storage, reads, writes and transfer quotas','firebase-quota'),leaf('monitor','Warn 70%, throttle 85%, stop new cloud writes 95%','quota-governor'),leaf('live','Subscribe to compact owner-scoped graph and event updates','firebase-live-sync')),group('archive','Owner-local archive subgraph',leaf('export','Incrementally export exact owner history and checksums','local-archive'),leaf('encrypt','Encrypt, durably store and verify readback','archive-verifier'),leaf('restore','Verify restore in owner-scoped separate candidate','archive-restore'),leaf('overflow','Queue overflow locally; retain cloud originals until explicitly authorized','overflow-queue')),group('health','Hosting and release health',leaf('hosting','Check exact GitHub and Firebase Hosting releases','release-readback')),evidence]},
 {id:'tutorials',version:1,label:'Tutorial and design technique library',parameter:'Permitted source reference or existing original recipe',groups:[authority,group('intake','Research and rights',leaf('source','Identify reference and verify permitted use','research-intake'),leaf('reuse','Retrieve compatible original technique or qualified recipe','recipe-library')),group('qualification','Modular technique qualification',leaf('graph','Decompose original implementation into reusable leaves','skill-graph'),leaf('worker','Dispatch eligible scoped Neo leaf','skill-worker'),leaf('verify','Independently compare actual behavior and result','skill-verifier')),group('retain','Retain reusable version',leaf('version','Preserve exact recipe, parameter contract and provenance','recipe-store'),leaf('notes','Record verified outcome or negative result','receipt-store'))]},
 {id:'publish',version:1,label:'Publishing and rollback',parameter:'Exact approved site artifact and owner host',groups:[authority,worker,evidence,release]},
 {id:'account',version:1,label:'Account and owner access',parameter:'Owner identity and requested authorized operation',groups:[authority,group('account','Account operation',leaf('provider','Validate registered provider and current session','account-auth'),leaf('persist','Confirm owner-scoped persistence without granting privileges','account-store')),evidence]},
]
const freezeNode=(n:WorkflowNode):WorkflowNode=>Object.freeze(n.kind==='group'?{...n,children:Object.freeze(n.children.map(freezeNode))}:{...n})
export const WORKFLOW_LIBRARY:readonly WorkflowDefinition[]=Object.freeze(catalogue.map(w=>Object.freeze({...w,groups:Object.freeze(w.groups.map(g=>freezeNode(g) as WorkflowGroup))})))
export function getWorkflow(id:string,version=1){return WORKFLOW_LIBRARY.find(w=>w.id===id&&w.version===version)??null}
export type WorkflowBinding={workflow:WorkflowDefinition;parameter:string}
/** Explicit commands pin the version; prior tasks remain stable and are not
 * overwritten. Changing inputs means creating a separate bound instance. */
export function parseWorkflowBinding(label:string):WorkflowBinding|null{
 const q=label.trim().replace(/^add task:\s*/i,'');const m=/^workflow ([a-z-]+)@v(\d+):\s*(.+)$/i.exec(q)
 if(m){const workflow=getWorkflow(m[1].toLowerCase(),Number(m[2]));return workflow&&m[3].length<=350&&!/[\x00-\x1f]/.test(m[3])?{workflow,parameter:m[3]}:null}
 const id=/^Firebase Spark parent graph:/i.test(q)?'firebase-spark':/^Execution graph:/i.test(q)?'execution':/^Every (?:single )?workflow\b|^Chat workflow graph:/i.test(q)?'chat':null
 const workflow=id&&getWorkflow(id);return workflow?{workflow,parameter:q}:null
}
export function workflowTaskLabel(id:string,parameter:string,version=1){const workflow=getWorkflow(id,version);if(!workflow||!parameter.trim()||parameter.length>350||/[\x00-\x1f]/.test(parameter))return null;return `Workflow ${workflow.id}@v${workflow.version}: ${parameter.trim()}`}
/** Stable nested instance IDs require only the task UUID and template paths. Each
 * group rolls up its last child; siblings wait for all earlier subgraphs. No
 * fabricated verification, worker starts, or authority is minted. */
export function instantiateWorkflowTask(task:{id:string;label:string},binding:WorkflowBinding):QueueNode[]{
 const {workflow}=binding,nodes:QueueNode[]=[]
 const make=(node:WorkflowNode,id:string,prior:string|null):QueueNode=>{
  const children:string[]=[];let last=prior
  if(node.kind==='group')for(const child of node.children){const n=make(child,id+'.'+child.id,last);children.push(n.id);last=n.id}
  const dependsOn=children.length?[children[children.length-1]]:prior?[prior]:[]
  const n:QueueNode={id,label:node.label,children,dependsOn,historical:null,status:prior||children.length?'blocked':'planned',workerId:'Neo-'+id,receipt:null};nodes.push(n);return n
 }
 let prior:string|null=null;const children:string[]=[]
 for(const group of workflow.groups){const n=make(group,task.id+'.'+group.id,prior);children.push(n.id);prior=n.id}
 return [{id:task.id,label:task.label,children,dependsOn:prior?[prior]:[],historical:null,status:'planned',workerId:'Dojo-'+task.id,receipt:null},...nodes]
}
const mapId=(w:WorkflowDefinition)=>`workflow-library:${w.id}@v${w.version}`
/** Library definitions appear in the same map but are not project execution. */
export function workflowLibraryAsDependencyTree():DepNode{
 const make=(id:string,label:string,sublabel:string,children:DepNode[],requirements:string[]=[]):DepNode=>({id,label,sublabel,kind:children.length?'group':'leaf',status:'ok',ownStatus:'ok',issues:[],issueCount:0,errorCount:0,warningCount:0,children,requirementIds:requirements})
 const components=new Map<string,string>()
 const branch=(node:WorkflowNode,id:string,prior?:string):DepNode=>{
  if(node.kind==='leaf'){components.set(node.component,node.component);return make(id,node.label,'Reusable component '+node.component+' · definition only',[],['workflow-component:'+node.component,...(prior?[prior]:[])])}
  let previous:string|undefined;const children=node.children.map(n=>{const childId=id+'/'+n.id,child=branch(n,childId,previous);previous=childId;return child})
  return make(id,node.label,'Reusable subgraph · definition only',children,[...(prior?[prior]:[]),...(previous?[previous]:[])])
 }
 const workflows=WORKFLOW_LIBRARY.map(w=>{let previous:string|undefined;const groups=w.groups.map(g=>{const id=mapId(w)+'/'+g.id,n=branch(g,id,previous);previous=id;return n});return make(mapId(w),w.label+' · v'+w.version,w.command?'Existing entry point: '+w.command:'Planned recipe; execution requires qualification',groups,previous?[previous]:[])})
 const shared=make('workflow-components','Shared operation components','Single reusable component identities; definitions are not receipts',[...components.keys()].sort().map(id=>make('workflow-component:'+id,id,'Reusable component contract; run only through qualified port',[])))
 return make('workflow-library','Reusable workflows','Versioned definitions · no execution receipts inferred',[shared,...workflows])
}
export function workflowTemplateMapId(label:string){const b=parseWorkflowBinding(label);return b?mapId(b.workflow):null}

export type WorkflowChatCommand={kind:'list'}|{kind:'run'|'plan'|'revise';definition:WorkflowDefinition;parameter:string}|{kind:'unknown'}
export function parseWorkflowChatCommand(text:string):WorkflowChatCommand|null{
 const q=text.trim().replace(/^dojo[,!:]\s*/i,'');if(/^(?:show|list|open) (?:the )?(?:reusable )?workflow library[.!]?$/i.test(q))return {kind:'list'}
 const m=/^(run|plan|revise) workflow ([a-z-]+)(?:@v(\d+))?(?:\s*:\s*([\s\S]+))?$/i.exec(q);if(!m)return null
 const definition=getWorkflow(m[2].toLowerCase(),m[3]?Number(m[3]):1);if(!definition)return {kind:'unknown'}
 return {kind:m[1].toLowerCase() as 'run'|'plan'|'revise',definition,parameter:m[4]?.trim()??''}
}
