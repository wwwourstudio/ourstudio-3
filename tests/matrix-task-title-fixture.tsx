import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {DependencyMapView} from '../src/DependencyMapView'
import {DiagnosticsDrawer} from '../src/components/DiagnosticsDrawer'
import {original,type LogEntry} from '../src/builderData'
import {buildMatrixGraph} from '../src/matrixGraph'
import {sourceProjectCompileResult} from '../src/sourceProjectGraph'
import {sourceProjectTaskGraph} from '../src/sourceProjectTaskGraph'
import type {QueueNode,QueueView} from '../src/server/adminWorkQueue'
import '../src/index.css'
export const longLabel='Build the complete owner requested project improvement workflow for all connected services without altering approved source revisions, then verify each exact dependency receipt and inspect the isolated candidate before publication with a final unique tail keyword searchable'
const longId='task-11111111-1111-4111-8111-111111111111',shortId='task-22222222-2222-4222-8222-222222222222',childId=longId+'.1'
const node=(id:string,label:string,children:string[]):QueueNode=>({id,label,children,dependsOn:[],status:'planned',historical:null,workerId:'fixture',receipt:null})
const tasks:QueueView={schema:'ourstudio.admin-work-queue.v1',root:'root',seedDigest:'a'.repeat(64),sourceRunner:'not-configured',planner:'deterministic-scaffold',nodes:[node('root','Work',[longId,shortId]),node(longId,longLabel,[childId]),node(shortId,'Update footer',[]),node(childId,'Verify owner requirements',[])]}
const graph=sourceProjectCompileResult(buildMatrixGraph({rendered:[],modules:null,agents:[],tasks:sourceProjectTaskGraph(tasks),conversation:null,candidates:[]}))
const entry:LogEntry={id:1,level:'warning',source:'Dependency validation',message:'Fixture diagnostic',time:'Current',depNodeId:'owner-task:'+longId}
function Fixture(){
 const [selected,setSelected]=useState(''),[focus,setFocus]=useState(0),[open,setOpen]=useState(false),[map,setMap]=useState(true),[name,setName]=useState<string|null>(null)
 const inspect=(log:LogEntry)=>{setSelected(log.depNodeId??'');setFocus(n=>n+1);setOpen(false);setMap(true)}
 return <main className="flex h-dvh min-h-0 flex-col bg-panel text-white"><div data-fixture-preview className="relative flex min-h-0 flex-1 p-4"><div className="relative z-10 flex min-h-0 w-full min-w-0 flex-col overflow-hidden">{map?<DependencyMapView site={original} projectGraph={graph} onFocusedGraphChange={setName} initialFocusNodeId={selected} focusRequestKey={focus} onBackToSite={()=>setMap(false)} onApplySite={()=>{}} onInspectElement={()=>{}} onLog={()=>{}}/>:<p>Site preview</p>}</div></div><DiagnosticsDrawer matrixWorkspace drawerOpen={open} setDrawerOpen={setOpen} logFilter="all" setLogFilter={()=>{}} onToggleFilter={()=>setOpen(v=>!v)} logs={[entry]} visibleLogs={[entry]} errorCount={0} warningCount={1} infoCount={0} onClearLogs={()=>{}} onQuickFix={inspect} getQuickActionLabel={()=>'Inspect component'} onShowMap={inspect} onOpenDependencyMap={()=>{setSelected('');setMap(true)}} dependencyView={map?'dependencies':undefined} focusedGraphName={name??graph.root.label} currentVersionNumber={1}/></main>
}
createRoot(document.getElementById('root')!).render(<Fixture/>)
