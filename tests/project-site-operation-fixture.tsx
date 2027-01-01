import React,{useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import type {User} from 'firebase/auth'
import {original,type Version} from '../src/builderData'
import {privateVersionSnapshotDigest} from '../src/privateProjectManifest'
import {copyDigest} from '../src/localCopyEdit'
import {DependencyMapView} from '../src/DependencyMapView'
import {useProjectGraphWorkspace} from '../src/project-graph/useProjectGraphWorkspace'
import {ProjectGraphMapSurface,ProjectGraphChatTurns} from '../src/project-graph/ProjectGraphSurface'
import {admitProjectGraphAccess} from '../src/project-graph/identity'
import {openProjectGraphStore} from '../src/project-graph/store'
import '../src/index.css'

// Explicit synthetic authority; actual same store, worker and shared editor surfaces.
const owner={uid:'fixture-owner'} as User
const names:Record<string,string>={'proj-workspace-a':'Alpha Studio','proj-workspace-b':'Beta Studio','proj-guest':'Guest'}
const versions:Record<string,Version>={'proj-workspace-a':{site:structuredClone(original),label:'Alpha saved'},'proj-workspace-b':{site:{...structuredClone(original),title:'Beta only'},label:'Beta saved'}}
const tamperedVersions=Object.fromEntries(Object.entries(versions).map(([id,v])=>[id,{...v,site:{...v.site,title:'Unsaved changed'}}]))
Object.assign(window,{syntheticSites:versions,syntheticSiteDigest:async(id:string)=>copyDigest(versions[id].site)})
const open=async(user:User,projectId:string,currentProjectId:()=>string|null)=>{
 const current=()=>user===owner&&currentProjectId()===projectId
 const grant=await admitProjectGraphAccess({current,readProof:async()=>current()?{ownerUid:user.uid,providerNamespace:'synthetic-workspace',projectId,revision:'a'.repeat(64),...(versions[projectId]?{siteVersion:{index:0,digest:await privateVersionSnapshotDigest(versions[projectId])}}:{})}:null},projectId)
 return openProjectGraphStore(grant)
}
function Fixture(){
 const [id,setId]=useState('proj-workspace-a'),[prompt,setPrompt]=useState(''),[tamper,setTamper]=useState(false),ref=useRef(id)
 ref.current=id
 const workspace=useProjectGraphWorkspace({user:id==='proj-guest'?null:owner,projectId:id,projectName:names[id],allowed:id!=='proj-guest',currentProjectId:()=>ref.current,savedSite:versions[id]?{index:0,version:tamper?tamperedVersions[id]:versions[id]}:undefined},open)
 return <main className="flex h-dvh flex-col bg-shell p-3 text-ink">
  <button type="button" onClick={()=>setTamper(v=>!v)}>Toggle unsaved change</button><label>Site<select aria-label="Owned site" value={id} onChange={e=>setId(e.target.value)}>{Object.entries(names).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
  <div className="grid min-h-0 flex-1 grid-cols-2 gap-2"><div className="flex min-h-0 flex-col gap-2 overflow-auto"><ProjectGraphChatTurns workspace={workspace}/><form onSubmit={e=>{e.preventDefault();const text=prompt;setPrompt('');void workspace.handlePrompt(text)}}><label>Dojo<input aria-label="Dojo chat" value={prompt} onChange={e=>setPrompt(e.target.value)}/></label><button type="submit" disabled={workspace.busy}>Send</button></form></div>
  <div className="relative min-h-0 min-w-0"><ProjectGraphMapSurface active workspace={workspace} onPlan={parent=>setPrompt('Plan a workflow for [name] under '+parent)}><DependencyMapView site={versions[id]?.site??original} onApplySite={()=>{throw Error('Unexpected site mutation')}} onInspectElement={()=>{}} onLog={()=>{}}/></ProjectGraphMapSurface></div></div>
 </main>
}
createRoot(document.getElementById('root')!).render(<Fixture/>)
