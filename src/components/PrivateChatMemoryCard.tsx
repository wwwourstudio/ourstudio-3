import {useEffect,useRef,useState} from 'react'
import type {ProjectRecord} from '../projectStorage'
import {preparePrivateChatMemory,type PrivateMemoryProjection} from '../privateChatMemory'
import {auth} from '../firebase'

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
export function PrivateChatMemoryCard({memory,open,onToggle}:{memory:PrivateMemoryProjection;open:boolean;onToggle:()=>void}){
 const artifact=memory.artifact
 return <section aria-label="Private conversation memory" className="rounded-xl border border-line bg-shell p-3 text-[11px] text-muted">
  <div className="flex items-center justify-between gap-2">
   <div><p className="font-semibold text-white">Conversation memory</p><p className="mt-1">{artifact.archive.count} earlier turns indexed · original transcript retained</p></div>
   <button type="button" aria-expanded={open} onClick={onToggle} className="shrink-0 rounded-md border border-line px-2 py-1.5 text-white">{open?'Collapse':'View history'}</button>
  </div>
  <details className="mt-2"><summary className="cursor-pointer text-white/75">Memory details</summary>
   <p className="mt-2">{artifact.facts.length} exact historical build facts · {artifact.reviewCount} turns require transcript review.</p>
   {artifact.facts.length>0&&<ul className="mt-2 space-y-1">{artifact.facts.map(f=><li key={f.field} className="break-words"><span className="capitalize text-white/70">{f.field}:</span> {f.value} <span>(recorded version {f.versionIndex+1})</span></li>)}</ul>}
   <p className="mt-2">Unstructured text and unresolved decisions require the original transcript. This is not a new build or release approval.</p>
  </details>
 </section>
}
