import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {DependencyMapView} from '../src/DependencyMapView'
import {DiagnosticsDrawer} from '../src/components/DiagnosticsDrawer'
import {original,type LogEntry} from '../src/builderData'
import {buildMatrixGraph} from '../src/matrixGraph'
import {sourceProjectCompileResult} from '../src/sourceProjectGraph'
import '../src/index.css'
const graph=sourceProjectCompileResult(buildMatrixGraph({rendered:[],modules:null,agents:[],tasks:null,conversation:null,candidates:[]}))
const target=graph.root.children[0].children[0],entry:LogEntry={id:1,level:'warning',source:'Dependency validation',message:'Fixture diagnostic',time:'Current',depNodeId:target.id}
function Fixture(){const [selected,setSelected]=useState(''),[focus,setFocus]=useState(0),[open,setOpen]=useState(false);const inspect=(log:LogEntry)=>{setSelected(log.depNodeId??'');setFocus(n=>n+1);setOpen(false)};return <main className="flex h-dvh min-h-0 flex-col bg-panel text-white"><div data-fixture-preview className="relative flex min-h-0 flex-1 p-4"><div className="relative z-10 flex min-h-0 w-full min-w-0 flex-col overflow-hidden"><DependencyMapView site={original} projectGraph={graph} initialFocusNodeId={selected} focusRequestKey={focus} onBackToSite={()=>{throw Error('Back to site from an inspector')}} onApplySite={()=>{}} onInspectElement={()=>{}} onLog={()=>{}}/></div></div><DiagnosticsDrawer matrixWorkspace drawerOpen={open} setDrawerOpen={setOpen} logFilter="all" setLogFilter={()=>{}} onToggleFilter={()=>setOpen(v=>!v)} logs={[entry]} visibleLogs={[entry]} errorCount={0} warningCount={1} infoCount={0} onClearLogs={()=>{}} onQuickFix={inspect} getQuickActionLabel={()=>'Inspect component'} onShowMap={inspect} onOpenDependencyMap={()=>{}} dependencyView="dependencies" currentVersionNumber={1}/></main>}
createRoot(document.getElementById('root')!).render(<Fixture/>)
