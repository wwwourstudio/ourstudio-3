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
  if(r.reply)leaves.push(make(id+'/response',short(r.reply,160),`${r.speaker??'Dojo'} · observed message, not inferred execution`,[],leaves.length?[leaves[leaves.length-1].id]:[]))
  if(!r.reply)leaves.push(make(id+'/pending','Awaiting actual response','No completed receipt reported',[],leaves.length?[leaves[leaves.length-1].id]:[]))
  const node=make(id,`Turn ${i+1} · ${r.question?'Request':r.speaker??'Dojo'}`,short(r.question||r.reply||'Pending',180),leaves,previous?[previous]:[]);previous=id;return node
 })
 return make('dojo-conversation','Dojo conversation graph','Observed owner transcript · ordered turns and workflow references',children)
}
