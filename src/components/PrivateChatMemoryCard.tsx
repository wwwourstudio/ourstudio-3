import {useEffect,useMemo,useRef,useState} from 'react'
import type {ProjectRecord} from '../projectStorage'
import {preparePrivateChatMemory,type PrivateMemoryProjection} from '../privateChatMemory'
import {auth} from '../firebase'
import {ChatHistoryRollup} from './ChatHistoryRollup'
import {siteChatRollup,type ChatRollup} from '../chatHistoryRollup'

/** Derived from the currently mounted owner workspace. Never saved to another account or sent to a provider. */
export function usePrivateChatMemory(project:ProjectRecord,ownerId:string|null,paused:boolean){
 const [record,setRecord]=useState<{project:ProjectRecord;ownerId:string|null;projection:PrivateMemoryProjection}|null>(null)
 const session=useRef(crypto.randomUUID())
 useEffect(()=>{
  let active=true
  if(paused)return
  const isCurrent=()=>active&&(auth.currentUser?.uid??null)===ownerId
  // Delay expensive indexing until the current conversation update has settled.
  const timer=setTimeout(()=>void preparePrivateChatMemory(project,{ownerScope:ownerId??'local-editor',projectId:project.id,sessionId:session.current},isCurrent).then(projection=>{
   if(isCurrent())setRecord(projection?{project,ownerId,projection}:null)
  }).catch(()=>{if(isCurrent())setRecord(null)}),350)
  return()=>{active=false;clearTimeout(timer)}
 },[project,ownerId,paused])
 return !paused&&record?.project===project&&record.ownerId===ownerId?record.projection:null
}
export function useProjectChatRollup(project:ProjectRecord,ownerId:string|null){
 const memory=usePrivateChatMemory(project,ownerId,false),rollup=useMemo(()=>siteChatRollup(project.messages,memory),[project.messages,memory])
 const [expanded,setExpanded]=useState(false)
 useEffect(()=>setExpanded(false),[project.id,ownerId])
 return {memory,rollup,expanded,setExpanded}
}
export function PrivateChatMemoryCard({memory,rollup,scope,open,onToggle}:{memory:PrivateMemoryProjection;rollup:ChatRollup;scope:string;open:boolean;onToggle:()=>void}){
 const artifact=memory.artifact
 return <ChatHistoryRollup key={scope} rollup={rollup} scope={scope} expanded={open} onToggle={onToggle}><details className="mt-2"><summary className="cursor-pointer text-white/75">Memory details</summary><p className="mt-2">{artifact.facts.length} exact historical build facts · {artifact.reviewCount} turns require transcript review.</p><p className="mt-2">Unstructured text and unresolved decisions require the original transcript. This is not a new build or release approval.</p></details></ChatHistoryRollup>
}
