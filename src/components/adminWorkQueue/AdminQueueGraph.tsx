import {MapTodoTimeline} from '../MapTodoTimeline'
import {DependencyGraphCanvas} from '../DependencyGraphCanvas'
import {workerName} from './queuePresentation'
import type {AdminQueueModel} from './useAdminWorkQueue'
export function AdminQueueGraph({model}:{model:AdminQueueModel}){
 const {graph,current,todo,adapt,by,timelineStatus,pathTo,setPath,setNotesId,scope,setScope,setTodo,stateLabel,state,execution,worker,path}=model
 if(!graph||!current)return null
 return <>
  {todo?<MapTodoTimeline receiptMode root={adapt(current)} lookupRoot={adapt(by.get(graph.root)!)} customStatus={timelineStatus(graph)} onSelect={id=>{const next=pathTo(by.get(graph.root)!,[graph.root],id);if(next){setPath(next);setNotesId(id);setScope(by.get(id)?.scope??scope);setTodo(false)}}}/>:<DependencyGraphCanvas focusNode={adapt(current)} selectedNodeId={current.id} inspectNode={node=>{if(node.id!==current.id){setPath([...path,node.id]);setScope(by.get(node.id)?.scope??scope)}}} drillInto={node=>{if(node.id!==current.id){setPath([...path,node.id]);setScope(by.get(node.id)?.scope??scope)}}} customStatus={node=>stateLabel(by.get(node.id)!)} executionStatus={node=>state(by.get(node.id)!)} executionChildStates={current.children.map(id=>execution.get(id)??'planned')} renderNodeStatus={id=>{const node=by.get(id)!;return <p className="my-1 text-muted">Worker {workerName(node.workerId)} · {worker(node)}</p>}} actionFor={()=>({kind:'review',label:'View notes',detail:'Open this task’s factual work log'})} handleFixLeaf={node=>{const next=pathTo(by.get(graph.root)!,[graph.root],node.id);if(next){setPath(next);setNotesId(node.id)}}}/>}

 </>
}
