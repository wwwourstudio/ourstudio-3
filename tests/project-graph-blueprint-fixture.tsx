import React,{useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import type {User} from 'firebase/auth'
import {original} from '../src/builderData'
import {DependencyMapView} from '../src/DependencyMapView'
import {useProjectGraphWorkspace} from '../src/project-graph/useProjectGraphWorkspace'
import {ProjectGraphMapSurface,ProjectGraphChatTurns} from '../src/project-graph/ProjectGraphSurface'
import {admitProjectGraphAccess} from '../src/project-graph/identity'
import {openProjectGraphStore} from '../src/project-graph/store'
import '../src/index.css'

// Explicit synthetic authority; actual same store, worker and shared editor surfaces.
const owner={uid:'fixture-owner'} as User
const names:Record<string,string>={'proj-workspace-a':'Alpha Studio','proj-workspace-b':'Beta Studio','proj-guest':'Guest'}
const open=async(user:User,projectId:string,currentProjectId:()=>string|null)=>{
 const current=()=>user===owner&&currentProjectId()===projectId
 const grant=await admitProjectGraphAccess({current,readProof:async()=>current()?{ownerUid:user.uid,providerNamespace:'synthetic-workspace',projectId,revision:'a'.repeat(64)}:null},projectId)
 return openProjectGraphStore(grant)
}
function Fixture(){
 const [id,setId]=useState('proj-workspace-a'),[prompt,setPrompt]=useState(''),ref=useRef(id)
 ref.current=id
 const workspace=useProjectGraphWorkspace({user:id==='proj-guest'?null:owner,projectId:id,projectName:names[id],allowed:id!=='proj-guest',currentProjectId:()=>ref.current,blueprintSite:{...original,dojoIntent:{kind:'website',requested:id==='proj-workspace-a'?['booking']:['contact-form'],installed:[],reviewIntent:false}}},open)
 return <main className="flex h-dvh flex-col bg-shell p-3 text-ink">
  <label>Site<select aria-label="Owned site" value={id} onChange={e=>setId(e.target.value)}>{Object.entries(names).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
  <div className="grid min-h-0 flex-1 grid-cols-2 gap-2"><div className="flex min-h-0 flex-col gap-2 overflow-auto"><ProjectGraphChatTurns workspace={workspace}/><form onSubmit={e=>{e.preventDefault();const text=prompt;setPrompt('');void workspace.handlePrompt(text)}}><label>Dojo<input aria-label="Dojo chat" value={prompt} onChange={e=>setPrompt(e.target.value)}/></label><button type="submit" disabled={workspace.busy}>Send</button></form></div>
  <div className="relative min-h-0 min-w-0"><ProjectGraphMapSurface active workspace={workspace} onPlan={parent=>setPrompt('Plan a workflow for [name] under '+parent)}><DependencyMapView site={original} onApplySite={()=>{throw Error('Unexpected site mutation')}} onInspectElement={()=>{}} onLog={()=>{}}/></ProjectGraphMapSurface></div></div>
 </main>
}
createRoot(document.getElementById('root')!).render(<Fixture/>)
