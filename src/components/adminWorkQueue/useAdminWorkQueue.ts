import {useEffect,useRef,useState,type FormEvent} from 'react'
import {addedAdminTask} from '../../adminTaskSelection'
import {isSystemTodoLocation} from '../../workspaceRoute'
import type {QueueView,QueueScope} from '../../server/adminWorkQueue'
import {requestAdminWorkQueue} from './adminQueueTransport'
import {projectQueue} from './queuePresentation'
import {useOwnerQueueHistory} from './useOwnerQueueHistory'
import type {AdminWorkQueueProps} from './adminQueueTypes'

/** Task graph retrieval, polling, addition and existing navigation transitions. */
export function useAdminWorkQueue({getToken,onUnavailable,initialView,view,onViewChange,ownerGraphUser}:AdminWorkQueueProps){
 const [graph,setGraph]=useState<QueueView|null>(null),[path,setPath]=useState<string[]>([]),[task,setTask]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[history,setHistory]=useState(false),[localTodo,setLocalTodo]=useState(()=>initialView?initialView==='todo':isSystemTodoLocation(window.location))
 const todo=view===undefined?localTodo:view==='todo';const setTodo=(value:boolean)=>{if(view===undefined)setLocalTodo(value);onViewChange?.(value?'todo':'map')}
 const active=useRef<AbortController|null>(null),mounted=useRef(false),sourceRunning=useRef(false),working=useRef(false),[scope,setScope]=useState<QueueScope|null>(null),[notesId,setNotesId]=useState<string|null>(null)

 const request=(signal:AbortSignal,text?:string)=>requestAdminWorkQueue({ownerGraphUser,getToken,onDenied:()=>{setGraph(null);onUnavailable()}},signal,text)
 useEffect(()=>{mounted.current=true;const c=new AbortController();active.current=c;setGraph(null);setError('');void request(c.signal).then(g=>{if(!c.signal.aborted){setGraph(g);working.current=g.nodes.some(n=>n.status==='working');setPath([g.root])}}).catch(e=>{if(!c.signal.aborted)setError(e.message)});return()=>{mounted.current=false;active.current?.abort()}},[getToken,onUnavailable,ownerGraphUser])
 useEffect(()=>{const c=new AbortController();let sequence=0;const refresh=()=>{const seq=++sequence;void request(c.signal).then(g=>{if(!c.signal.aborted&&seq===sequence){working.current=g.nodes.some(n=>n.status==='working');setGraph(g);setPath(old=>old.length&&old.every(id=>g.nodes.some(n=>n.id===id))?old:[g.root])}}).catch(()=>{})};const changed=(e:Event)=>{const running=(e as CustomEvent).detail?.running;if(typeof running==='boolean')sourceRunning.current=running;refresh()};window.addEventListener('ourstudio-private-queue-changed',changed);if(ownerGraphUser)window.addEventListener('focus',refresh);const timer=window.setInterval(()=>{if(!ownerGraphUser&&(sourceRunning.current||working.current))refresh()},1000);return()=>{c.abort();window.clearInterval(timer);window.removeEventListener('ourstudio-private-queue-changed',changed);window.removeEventListener('focus',refresh)}},[getToken,onUnavailable,ownerGraphUser])

 const {historyRequest,setHistoryRequest,historyRecoveryStatus,localCandidates}=useOwnerQueueHistory(ownerGraphUser,graph,history,mounted)
 async function add(e:FormEvent){e.preventDefault();if(!task.trim()||busy||!graph)return;setBusy(true);setError('');const c=new AbortController();active.current=c;try{const next=await request(c.signal,task.trim());if(c.signal.aborted||!mounted.current)return;const created=addedAdminTask(graph,next,task);setGraph(next);if(created){setPath(created.path);setScope(created.node.scope??null)}else setPath([next.root]);setTask('')}catch(e){if(mounted.current&&!c.signal.aborted)setError(e instanceof Error?e.message:'Task failed.')}finally{if(mounted.current&&!c.signal.aborted)setBusy(false)}}

 const projection=projectQueue(graph,path,todo,history),{current,state,pathTo,by}=projection
 const openScope=(next:QueueScope|null,id?:string)=>{if(!graph)return;setScope(next);setTodo(next===null);if(next)setHistory(true);const target=id??(next?graph.nodes.find(n=>n.scope===next)?.id:graph.root);if(target){const scoped=pathTo(by.get(graph.root)!,[graph.root],target);if(scoped)setPath(scoped)}}

 return {graph,path,setPath,task,setTask,busy,error,scope,setScope,todo,setTodo,history,setHistory,historyRequest,setHistoryRequest,historyRecoveryStatus,localCandidates,notesId,setNotesId,request,add,openScope,...projection}
}
export type AdminQueueModel=ReturnType<typeof useAdminWorkQueue>
