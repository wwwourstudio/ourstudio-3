import React from 'react'
import {createRoot} from 'react-dom/client'
import {DependencyGraphCanvas} from '../src/components/DependencyGraphCanvas'
import type {DepNode,DepStatus} from '../src/dependencyMap'
import '../src/index.css'
const node=(id:string,status:DepStatus):DepNode=>({id,label:id,sublabel:'Dependency fixture',kind:'leaf',status,ownStatus:status,issues:[],issueCount:status==='ok'?0:1,errorCount:status==='error'?1:0,warningCount:status==='warning'?1:0,children:[]})
const root:DepNode={...node('fixture-root','warning'),kind:'group',children:Array.from({length:16},(_,i)=>node('fixture-leaf-'+i,i===15?'error':i===14?'warning':'ok'))}
createRoot(document.getElementById('root')!).render(<div className="bg-shell p-3 text-white"><div data-map-main-view="properties" className="h-[280px] w-full overflow-auto p-3 [container-type:inline-size]"><DependencyGraphCanvas focusNode={root} selectedNodeId={root.id} inspectNode={()=>{}} drillInto={()=>{}}/></div></div>)
