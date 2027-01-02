import {useEffect,useRef,useState,type UIEvent} from 'react'
import {DependencyGraphCanvas} from '../components/DependencyGraphCanvas'
import {MapTodoTimeline} from '../components/MapTodoTimeline'
import {MatrixDirectory,MatrixGraphSearch} from '../components/MatrixNavigation'
import {matrixPlanLabel} from '../matrixPlanPresentation'
import {GraphInventory} from '../components/GraphParameters'
import {getNodeAncestors} from '../dependencyMap'
import type {DependencyMapViewProps} from './types'
import type {MapController} from './controller'
import {MapInspector} from './inspector'

export function MapBody({props,controller}:{props:DependencyMapViewProps;controller:MapController}){
 const {projectGraph,neoBindings,neoDagRun}=props
 const {inspectorOpen,inspectorMode,todoRoot,tree,selectedNodeId,openMatrixNode,selectTodoNode,todo,todoAction,todoActionLabel,actualError,focusId,focusNode,selectedNode,trace,inspectNode,drillInto,runtimeBlocked,actionFor,fixBranch,handleFixLeaf,shortAction,nodeNeoStatus,elementGraph,commitGraphStyle}=controller
 const [searchHidden,setSearchHidden]=useState(false)
 const searchRegion=useRef<HTMLDivElement>(null)
 const previousScroll=useRef<{element:HTMLElement;top:number;range:number}|null>(null)
 useEffect(()=>{previousScroll.current=null;setSearchHidden(false)},[focusId,Boolean(todoRoot),inspectorOpen])
 function handleMapScroll(event:UIEvent<HTMLDivElement>){
  const target=event.target
  if(!(target instanceof HTMLElement)||!target.hasAttribute('data-map-main-view'))return
  const range=Math.max(0,target.scrollHeight-target.clientHeight),top=Math.min(range,Math.max(0,target.scrollTop)),previous=previousScroll.current
  if(!previous||previous.element!==target){previousScroll.current={element:target,top,range};if(top>12&&!searchRegion.current?.contains(document.activeElement))setSearchHidden(true);return}
  // The search area's collapse/expand changes viewport height and can clamp
  // scrollTop at the end. Geometry-induced movement is not upward scroll intent.
  if(Math.abs(range-previous.range)>1&&Math.abs(top-Math.min(previous.top,range))<=1){previousScroll.current={element:target,top,range};return}
  const delta=top-previous.top
  if(Math.abs(delta)<8){if(top<=4&&delta<0){setSearchHidden(false);previousScroll.current={element:target,top,range}}return}
  previousScroll.current={element:target,top,range}
  if(delta<0||searchRegion.current?.contains(document.activeElement)){setSearchHidden(false);return}
  setSearchHidden(true)
 }
 const graphCanvas=<DependencyGraphCanvas focusNode={focusNode} selectedNodeId={selectedNodeId} inspectorOpen={inspectorOpen} inspectorMode="properties" traceIds={selectedNode.status!=='ok'?getNodeAncestors(tree.parentMap,selectedNode.id):trace.running?trace.activePath:[]} traceStatus={selectedNode.status==='ok'?undefined:selectedNode.status} inspectNode={inspectNode} drillInto={drillInto} actionFor={runtimeBlocked?()=>null:node=>actualError(node)?{kind:'local',label:'Fix',detail:'Check eligible failing leaves in this branch.'}:actionFor(node)} handleFixLeaf={node=>actualError(node)?fixBranch(node):handleFixLeaf(node)} shortAction={shortAction} customStatus={projectGraph?matrixPlanLabel:undefined} renderNodeStatus={nodeNeoStatus}/>
 return (
      <div data-map-inspector-open={inspectorOpen?"true":"false"} data-map-project={projectGraph?"true":"false"} className={`os-map-main grid min-h-0 min-w-0 flex-1 grid-cols-1 ${inspectorOpen&&!projectGraph ? 'grid-rows-[minmax(0,1fr)_minmax(0,auto)] @[760px]:grid-cols-[minmax(0,1fr)_224px] @[760px]:grid-rows-[minmax(0,1fr)]' : 'grid-rows-[minmax(0,1fr)]'}`}>
        {/* The authorized Matrix search stays mounted above either lower view. */}
        {projectGraph?<div className={(inspectorOpen&&!todoRoot?'hidden':'flex')+' min-h-0 min-w-0 flex-col overflow-hidden'} inert={inspectorOpen&&!todoRoot} aria-hidden={inspectorOpen&&!todoRoot} onScrollCapture={handleMapScroll}>
          <div ref={searchRegion} data-map-search-hidden={searchHidden?'true':'false'} onFocusCapture={()=>setSearchHidden(false)} className={`grid shrink-0 transition-[grid-template-rows,opacity] duration-200 motion-reduce:transition-none focus-within:grid-rows-[1fr] focus-within:opacity-100 ${searchHidden?'grid-rows-[0fr] opacity-0':'grid-rows-[1fr] opacity-100'}`}><div className="min-h-0 overflow-hidden"><div className="px-3 py-3 @[760px]:px-4"><MatrixGraphSearch root={tree.root} onOpen={openMatrixNode} onDetails={selectTodoNode}/></div></div></div>
          {inspectorOpen&&!todoRoot?null:todoRoot?<div id="dependency-map-todo-main" data-map-main-view="todo" className="min-h-0 min-w-0 flex-1 overflow-auto px-3 pb-3 @[760px]:px-4 @[760px]:pb-4"><MatrixDirectory root={tree.root} selectedId={selectedNodeId} onOpen={openMatrixNode} onDetails={selectTodoNode}/></div>:<div data-map-main-view="properties" key={focusId} className="os-fade-up relative min-h-0 min-w-0 flex-1 overflow-auto px-3 pb-3 @[760px]:px-4 @[760px]:pb-4 [container-type:inline-size]">
            {graphCanvas}
          </div>}
        </div>:todoRoot?<div id="dependency-map-todo-main" data-map-main-view="todo" key={'todo-'+todoRoot.id} className="os-fade-up min-h-0 min-w-0 overflow-auto p-3 @[760px]:p-6"><div className="w-full min-w-0"><MapTodoTimeline root={todoRoot} lookupRoot={tree.root} todo={todo} customStatus={{...Object.fromEntries(Object.entries(neoBindings??{}).map(([id,neoId])=>[id,{neoId,status:'not-admitted',label:'Assigned · idle',summary:'Logical site dependency assignment. No worker has started for this node.'}])),...Object.fromEntries(Object.entries(neoDagRun?.nodes??{}).map(([id,status])=>[id,{...status,repair:actualError(tree.nodeMap[id]??tree.root)}]))}} onSelect={selectTodoNode} onAction={todoAction} actionLabel={todoActionLabel}/></div></div>:<div data-map-main-view="properties" key={focusId} className="os-fade-up relative min-h-0 min-w-0 overflow-auto p-3 @[760px]:p-4 [container-type:inline-size]">
          {graphCanvas}
          {focusId === 'site-root' && !runtimeBlocked&&<div className="mx-auto mt-3 w-full max-w-4xl min-w-0">
            {elementGraph ? <GraphInventory graph={elementGraph} onStyleCommit={commitGraphStyle}/> : <p className="text-xs text-white/75">Rendered parameter graph unavailable; no verification inferred.</p>}
          </div>}
        </div>}

<MapInspector props={props} controller={controller}/>
      </div>
 )
}
