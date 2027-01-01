import React,{useMemo,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import type {User} from 'firebase/auth'
import {original,documentFor,type Version,type Site} from '../src/builderData'
import {privateVersionSnapshotDigest} from '../src/privateProjectManifest'
import {copyDigest} from '../src/localCopyEdit'
import {DependencyMapView} from '../src/DependencyMapView'
import {useProjectGraphWorkspace} from '../src/project-graph/useProjectGraphWorkspace'
import {ProjectGraphMapSurface,ProjectGraphChatTurns} from '../src/project-graph/ProjectGraphSurface'
import {admitProjectGraphAccess} from '../src/project-graph/identity'
import {openProjectGraphStore} from '../src/project-graph/store'
import {BlogEditor} from '../src/components/BlogEditor'
import {createSiteAdoptionPort} from '../src/project-graph/site-adoption'
import {commitWorkspaceSite} from '../src/workspaceSiteCommit'
import '../src/index.css'
const owner={uid:'fixture-owner'} as User,names:Record<string,string>={'proj-workspace-a':'Alpha Studio','proj-workspace-b':'Beta Studio'}
type Draft={versions:Version[];current:number}
const seed:Record<string,Draft>={'proj-workspace-a':{versions:[{site:structuredClone(original),label:'Alpha saved'}],current:0},'proj-workspace-b':{versions:[{site:{...structuredClone(original),title:'Beta only'},label:'Beta saved'}],current:0}}
const key='synthetic-ordinary-adoption-fixture'
const data:Record<string,Draft>=JSON.parse(localStorage.getItem(key)??JSON.stringify(seed))
const save=(id:string,versions:Version[],current:number)=>{data[id]={versions,current};localStorage.setItem(key,JSON.stringify(data))}
Object.assign(window,{syntheticDraft:(id:string)=>data[id],syntheticSiteDigest:(id:string)=>copyDigest(data[id].versions[data[id].current].site)})
const open=async(user:User,projectId:string,currentProjectId:()=>string|null)=>{
 const current=()=>user===owner&&currentProjectId()===projectId
 const grant=await admitProjectGraphAccess({current,readProof:async()=>current()?{ownerUid:user.uid,providerNamespace:'synthetic-adoption',projectId,revision:'a'.repeat(64),siteVersion:{index:data[projectId].current,digest:await privateVersionSnapshotDigest(data[projectId].versions[data[projectId].current])}}:null},projectId)
 return openProjectGraphStore(grant)
}
function Editor({id,choose}:{id:string;choose:(id:string)=>void}){
 const [versions,setVersions]=useState(data[id].versions),[index,setIndex]=useState(data[id].current),[prompt,setPrompt]=useState(''),[tamper,setTamper]=useState(false),[notice,setNotice]=useState(''),[hover,setHover]=useState<Site|null>(null),[,setWavePulse]=useState(0),[,setEditDirty]=useState(false)
 const versionsRef=useRef(versions),currentRef=useRef(index),siteRef=useRef(versions[index].site),activeProjectIdRef=useRef(id),liveManualPreviewSite=useRef<Site|null>(null),pendingWaveRef=useRef(null),editModeRef=useRef(false),currentId=useRef(id)
 versionsRef.current=versions;currentRef.current=index;siteRef.current=versions[index].site
 const descriptor=useMemo(()=>tamper?{...versions[index],site:{...versions[index].site,title:'Unsaved edit'}}:versions[index],[tamper,versions,index])
 const port=createSiteAdoptionPort(()=>({ownerUid:owner.uid,projectId:id,index:currentRef.current,version:tamper?descriptor:versionsRef.current[currentRef.current],nextIndex:versionsRef.current.length}),(site,label,leaf)=>{
  commitWorkspaceSite({versionsRef,currentRef,siteRef,activeProjectIdRef,guest:false,projects:[],messages:[],formatTime:()=>new Date().toISOString(),liveManualPreviewSite,pendingWaveRef,clearAiSkeleton:()=>{},queuePixelWave:()=>{},setHoverPreviewSite:setHover,setVersions,setCurrent:setIndex,setWavePulse,setNotice,editModeRef,setEditDirty,addLog:()=>{}},site,label,'Dojo / Neo',undefined,leaf)
  save(id,versionsRef.current,currentRef.current)
 })
 const workspace=useProjectGraphWorkspace({user:owner,projectId:id,projectName:names[id],allowed:true,currentProjectId:()=>currentId.current,savedSite:{index,version:descriptor},versions,adoptionPort:port},open)
 const history=(to:number)=>{currentRef.current=to;siteRef.current=versionsRef.current[to].site;setIndex(to);save(id,versionsRef.current,to)}
 return <main className="flex h-dvh flex-col bg-shell p-3 text-ink">
 <label>Owned site<select aria-label="Owned site" value={id} onChange={e=>{currentId.current=e.target.value;choose(e.target.value)}}>{Object.entries(names).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
 <p role="status">Draft V{index+1} of {versions.length} · {notice}</p><button type="button" onClick={()=>setTamper(v=>!v)}>Toggle unsaved change</button><button disabled={index<=0} onClick={()=>history(index-1)}>Undo draft</button><button disabled={index>=versions.length-1} onClick={()=>history(index+1)}>Redo draft</button>
 <div className="grid min-h-0 flex-1 grid-cols-3 gap-2"><div className="flex min-h-0 flex-col gap-2 overflow-auto"><ProjectGraphChatTurns workspace={workspace}/><BlogEditor site={versions[index].site} save={()=>{throw Error('Unexpected article edit in installation fixture')}}/><form onSubmit={e=>{e.preventDefault();const t=prompt;setPrompt('');void workspace.handlePrompt(t)}}><input aria-label="Dojo chat" value={prompt} onChange={e=>setPrompt(e.target.value)}/><button type="submit" disabled={workspace.busy}>Send</button></form></div>
 <div className="relative min-h-0 min-w-0"><ProjectGraphMapSurface active workspace={workspace} onPlan={()=>{}}><DependencyMapView site={versions[index].site} onApplySite={()=>{throw Error('Unexpected direct mutation')}} onInspectElement={()=>{}} onLog={()=>{}}/></ProjectGraphMapSurface></div><iframe title="Actual site preview" srcDoc={documentFor(hover??versions[index].site,Array(8).fill('data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs='))}/></div></main>
}
function Fixture(){const [id,choose]=useState('proj-workspace-a');return <Editor key={id} id={id} choose={choose}/>}
createRoot(document.getElementById('root')!).render(<Fixture/>)
