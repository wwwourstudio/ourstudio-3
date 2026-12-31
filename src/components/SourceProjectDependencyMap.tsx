import {useState,useMemo} from 'react'
import {DependencyGraphCanvas} from './DependencyGraphCanvas'
import {sourceProjectDependencyRoot,sourceProjectElement,type SourceProjectElement} from '../sourceProjectGraph'
import type {DepNode} from '../dependencyMap'
/** The existing Admin map canvas receives source dependencies through the same
 * node contract. Selecting a leaf brings that actual element into the editor. */
export function SourceProjectDependencyMap({selected,onInspect,onTodo,renderedGraph}:{renderedGraph?:{root:DepNode;elements:SourceProjectElement[]}|null;selected:string;onInspect:(id:string)=>void;onTodo:()=>void}){
 const fallback=useMemo(sourceProjectDependencyRoot,[]),root=renderedGraph?.root??fallback,[path,setPath]=useState<string[]>([root.id]),[activeId,setActiveId]=useState<string|null>(null),[query,setQuery]=useState('')
 const find=(id:string,n:DepNode=root):DepNode|null=>n.id===id?n:n.children.map(c=>find(id,c)).find(Boolean)??null
 const focus=find(path.at(-1)??root.id)??root,active=activeId?find(activeId):null
 const element=(id:string)=>renderedGraph?.elements.find(e=>e.id===id)??sourceProjectElement(id)
 const inspect=(n:DepNode)=>{setActiveId(n.id);if(n.children.length&&n.id!==focus.id)setPath(p=>[...p,n.id])}
 return <section data-project-dependency-map data-rendered-element-count={renderedGraph?.elements.length??0} aria-label="Dependency map" className="min-w-0 rounded-xl border border-line bg-panel p-3 sm:p-4 @container">
 <div className="mb-4 flex flex-wrap items-center gap-2"><button type="button" disabled={path.length===1} onClick={()=>{setPath(p=>p.slice(0,-1));setActiveId(null)}} className="rounded-md border border-line px-2 py-1 text-xs disabled:opacity-40">Back</button><span className="flex-1 text-sm">Dependency map</span><button type="button" onClick={onTodo} className="rounded-md border border-line px-2 py-1 text-xs">To-do</button></div>
 <label className="mb-3 block text-xs text-muted">Find element<input type="search" aria-label="Find rendered element" value={query} onChange={e=>setQuery(e.target.value)} className="mt-1 w-full rounded-md border border-line bg-shell px-2 py-2 text-white"/></label>
 {query.trim()&&<div className="mb-3 space-y-1">{(renderedGraph?.elements??[]).filter(e=>e.label.toLowerCase().includes(query.trim().toLowerCase())).slice(0,12).map(e=><button key={e.id} type="button" onClick={()=>onInspect(e.id)} className="block w-full rounded border border-line px-2 py-2 text-left text-xs">{e.label}<span className="block break-all text-muted">{e.path}</span></button>)}</div>}
 <DependencyGraphCanvas focusNode={focus} selectedNodeId={active?.id??selected??focus.id} inspectNode={inspect} drillInto={inspect} customStatus={n=>n.status==='error'?(n.issues[0]?.message??'Missing source dependency'):'Rendered element · verify source before change'} executionStatus={n=>n.status==='error'?'error':'planned'} actionFor={n=>element(n.id)?{kind:'review',label:'Inspect element',detail:'Select actual source-backed visual element'}:null} handleFixLeaf={n=>{if(element(n.id))onInspect(n.id)}}/>
 {active&&element(active.id)&&<div className="mt-3 rounded-md border border-line p-3 text-xs"><p>{active.label}</p><p className="break-all text-muted">{active.sublabel}</p><button type="button" onClick={()=>onInspect(active.id)} className="mt-2 rounded-md border border-line px-3 py-2">Inspect in visual editor</button></div>}
 </section>
}
