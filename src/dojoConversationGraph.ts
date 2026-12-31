import type {DepNode} from './dependencyMap'
import type {OwnerDojoTranscriptRow} from './ownerDojoTranscript'
import {WORKFLOW_LIBRARY,parseWorkflowBinding,parseWorkflowChatCommand} from './workflowLibrary'
/** Every observed transcript entry becomes an ordered, nested conversation node.
 * A visible message is evidence of a message, never evidence of code execution. */
const short=(s:string,max:number)=>s.length>max?s.slice(0,max-1)+'…':s
function reference(q:string){const text=q.replace(/^\[Dot\]\s+/i,'').trim();const command=parseWorkflowChatCommand(text),binding=parseWorkflowBinding(text);const workflow=command&&'definition'in command?command.definition:binding?.workflow??WORKFLOW_LIBRARY.find(w=>w.command&&text.toLowerCase()===w.command.toLowerCase());return workflow?`workflow-library:${workflow.id}@v${workflow.version}`:null}
export function dojoConversationGraph(rows:readonly OwnerDojoTranscriptRow[],pending?:string):DepNode{
 const make=(id:string,label:string,sublabel:string,children:DepNode[],deps:string[]=[]):DepNode=>({id,label,sublabel,kind:children.length?'group':'leaf',status:'ok',ownStatus:'ok',issues:[],issueCount:0,errorCount:0,warningCount:0,children,requirementIds:deps})
 const entries=[...rows,...(pending&&!rows.some(r=>r.question===pending)?[{question:pending,reply:'',speaker:'Dojo'}]:[])]
 let previous:string|null=null
 const children=entries.map((r,i)=>{const id='dojo-turn:'+i,leaves:DepNode[]=[],ref=r.question?reference(r.question):null
  if(r.question)leaves.push(make(id+'/request',short(r.question,160),'Observed user request · transcript',[],[]))
  if(ref)leaves.push(make(id+'/route','Selected workflow','Recorded reusable workflow reference, not a worker receipt',[],[ref,...(r.question?[id+'/request']:[])]))
  if(r.reply)leaves.push(make(id+'/response',short(r.reply,160),String(r.speaker??'Dojo')+' · observed message, not inferred execution',[],leaves.length?[leaves[leaves.length-1].id]:[]))
  if(!r.reply)leaves.push(make(id+'/pending','Awaiting actual response','No completed receipt reported',[],leaves.length?[leaves[leaves.length-1].id]:[]))
  const node=make(id,'Turn '+(i+1)+' · '+(r.question?'Request':r.speaker??'Dojo'),short(r.question||r.reply||'Pending',180),leaves,previous?[previous]:[]);previous=id;return node
 })
 const branch=(root:string,key:string,label:string,steps:string[])=>{const id=root+'/'+key;return make(id,label,'Reusable workflow definition · execution requires qualified evidence',steps.map((step,i)=>make(id+'/'+i,step,'Definition only · no worker start or completion inferred',[],i?[id+'/'+(i-1)]:[])))}
 const observed=(root:string,filter:(r:OwnerDojoTranscriptRow)=>boolean)=>entries.flatMap((r,i)=>r.reply&&filter(r)?[make(root+'/note-'+i,short(r.reply,160),String(r.speaker??'Dojo')+' · observed transcript note; full message in conversation',[],['dojo-turn:'+i+'/response'])]:[])
 const runNotes=make('dojo-execution-map/notes','Dojo notes','Observed Dojo and verifier messages; not inferred reasoning',observed('dojo-execution-map/notes',r=>!/^Neo(?:\s|$)/i.test(r.speaker??'Dojo')))
 const speakers=[...new Set(entries.filter(r=>r.reply&&/^Neo(?:\s|$)/i.test(r.speaker??'')).map(r=>r.speaker!))]
 const neoNotes=make('neo-execution-map/notes','Neo worker notes','Observed notes grouped by reported speaker, not inferred worker instance IDs',speakers.map((speaker,i)=>make('neo-execution-map/notes/speaker-'+i,speaker,'Observed speaker records',observed('neo-execution-map/notes/speaker-'+i,r=>r.speaker===speaker))))
 const dojo=make('dojo-execution-map','Dojo','Independent dependency graph · reusable definitions and observed notes',[
 branch('dojo-execution-map','intake','Chat and project understanding',['Receive request','Resolve owner and project scope','Read source revision and dependencies','Select reusable workflow']),
 branch('dojo-execution-map','plan','Planning',['Identify affected leaves','Reuse existing components','Create missing dependencies','Bind acceptance criteria']),
 branch('dojo-execution-map','dispatch','Dispatch',['Select ready leaves','Assign scoped worker instances','Observe actual status','Handle blockers']),
 runNotes,
 branch('dojo-execution-map','rollup','Rollup execution',['Collect scoped Neo results','Validate revision and receipts','Resolve conflicts','Assemble bottom-up','Retain verified reusable findings']),
 branch('dojo-execution-map','verify','Verification',['Compile assembled candidate','Independent verification','Link diagnostics and receipts']),
 branch('dojo-execution-map','release','Release',['Review exact artifact','Confirm authorization','Publish exact approved version','Verify HTTPS and rollback'])])
 const neo=make('neo-execution-map','Neo','Independent dependency graph · scoped worker definitions and observed notes',[
 branch('neo-execution-map','assignment','Assignment',['Dojo run reference','Assigned source leaf IDs','Bind source revision','Enforce writable boundaries']),
 branch('neo-execution-map','execution','Leaf execution',['Read exact source and prerequisites','Generate or edit assigned component','Record exact diff and result','Validate write scope']),
 neoNotes,
 branch('neo-execution-map','evidence','Evidence',['Record actual result or failure','Bind source and candidate digest','Retain independently checked receipt']),
 branch('neo-execution-map','rollup','Worker rollup',['Return completed leaves','Report blockers and new prerequisites','Return candidate and notes to Dojo']),
 branch('neo-execution-map','resources','Local compute',['Use qualified CPU or GPU','Bound parallel worker assignments','Split stalled dependencies'])])
 return make('dojo-conversation','Dojo conversation graph','Observed owner transcript · ordered turns and workflow references',[...children,dojo,neo])
}
