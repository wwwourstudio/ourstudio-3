import {useState} from 'react'
import type {PointerEvent} from 'react'
import {ArrowLeft,ChevronRight,GitBranch,Play,ShieldAlert,Wrench} from 'lucide-react'
import type {DependencyMapViewProps} from './types'
import type {MapController} from './controller'

/** A pointer toggle preserves an active shared search input; keyboard users
 * can still tab to, operate, and retain focus on the display mode buttons. */
function preserveSearchFocus(event:PointerEvent<HTMLButtonElement>){
 const active=document.activeElement
 if(active instanceof HTMLInputElement&&active.type==='search'&&active.closest('[data-matrix-graph-search]'))event.preventDefault()
}
export function MapToolbar({props,controller}:{props:DependencyMapViewProps;controller:MapController}){
 const {onBackToSite,projectGraph,neoDagRun,codeTools}=props
 const [codeToolsOpen,setCodeToolsOpen]=useState(false)
 const {inspectorOpen,todoRootId,setTodoRootId,focusNode,setFocusId,tree,closeInspector,trace,runCompileTrace,selectedNode,setInspectorOpen,mapTodoToggle,setInspectorMode,branchTodoCount,mapDetailsToggle,inspectorMode,inspectorReturnFocus,injectDemoCheckError}=controller
 return (<>
      <div className="os-map-toolbar flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line bg-panel px-3 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {(onBackToSite||projectGraph&&inspectorOpen&&!todoRootId) && (
            <button
              type="button"
              onClick={()=>{if(projectGraph&&inspectorOpen&&!todoRootId){setTodoRootId(null);if(!focusNode.children.length&&focusNode.id!=='site-root')setFocusId(tree.parentMap[focusNode.id]??'site-root');closeInspector(false)}else onBackToSite?.()}}
              className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md bg-white px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-white/90"
            >
              <ArrowLeft className="size-3" />
              <span>{projectGraph&&inspectorOpen&&!todoRootId?'Back to graph':'Back to site'}</span>
            </button>
          )}
          {projectGraph&&codeTools&&<button type="button" aria-controls="dependency-map-code-tools" aria-expanded={codeToolsOpen} onClick={()=>setCodeToolsOpen(open=>!open)} className={'inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-line px-2.5 text-[11px] font-medium '+(codeToolsOpen?'bg-white/10 text-white':'text-muted hover:bg-white/5 hover:text-white')}>Code tools<ChevronRight aria-hidden="true" className={'size-3 transition-transform motion-reduce:transition-none '+(codeToolsOpen?'rotate-90':'')}/></button>}
          {!projectGraph&&<><GitBranch className="size-4 shrink-0 text-white" />
          <span className="text-xs font-semibold text-white">Dependency Map</span>
          {tree.errorCount>0&&<span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-white/75"><span className="size-1.5 rounded-full bg-red-400"/>{tree.errorCount} {tree.errorCount===1?'error':'errors'}</span>}
          {tree.warningCount>0&&<span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-white/75"><span className="size-1.5 rounded-full bg-amber-400"/>{tree.warningCount} {tree.warningCount===1?'warning':'warnings'}</span>}
          {tree.errorCount===0&&tree.warningCount===0&&<span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-white/80"><span className="size-1.5 rounded-full bg-white/65"/>{projectGraph?"No observed diagnostics":"Static checks clear"}</span>}</>}
        </div>

        <div className={'flex flex-wrap items-center gap-1.5'+(projectGraph?' ml-auto justify-end':'')}>
          {!projectGraph&&<><button
            type="button"
            disabled={trace.running||Boolean(neoDagRun?.running)}
            onClick={() => runCompileTrace(false)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-3 text-[11px] font-semibold text-white hover:bg-white/10 disabled:opacity-50"
          >
            <Play className="size-3" />
            <span>{trace.running||neoDagRun?.running ? 'Checking…' : 'Compile'}</span>
          </button>
          <button type="button" data-map-fix-current="true" disabled={trace.running||Boolean(neoDagRun?.running)} title={'Fix all eligible issues in '+selectedNode.label} onClick={()=>runCompileTrace(true)} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-white px-3 text-[11px] font-semibold text-black hover:bg-white/90 disabled:opacity-50"><Wrench className="size-3"/>Fix</button>
          <button type="button" aria-pressed={!todoRootId} onClick={()=>{setTodoRootId(null);if(projectGraph)setInspectorOpen(false)}} className={`inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-[11px] ${!todoRootId?'bg-white/10 text-white':'text-muted hover:bg-white/5 hover:text-white'}`}>{projectGraph?'Graph View':'Dependencies'}</button>
          <button ref={mapTodoToggle} type="button" aria-controls={todoRootId?'dependency-map-todo-main':undefined} aria-expanded={Boolean(todoRootId)} aria-pressed={Boolean(todoRootId)}
            onClick={()=>{if(todoRootId){setTodoRootId(null)}else{setTodoRootId(projectGraph?'site-root':selectedNode.id);setInspectorMode('properties');if(projectGraph)setInspectorOpen(false)}}}
            className={`inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-[11px] ${todoRootId?'bg-white/10 text-white':'text-muted hover:bg-white/5 hover:text-white'}`}>
            {projectGraph?'Graph Navigation':<>To-do <span className="tabular-nums text-white/65">{branchTodoCount}</span></>}
          </button></>}
          {projectGraph&&<>
            <div role="group" aria-label="Graph display mode" className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-line bg-shell p-0.5">
              <button type="button" aria-pressed={!todoRootId} onPointerDown={preserveSearchFocus} onClick={()=>{setTodoRootId(null);setInspectorOpen(false)}} className={'inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-md px-2 text-[11px] font-medium '+(!todoRootId?'bg-white/10 text-white':'text-muted hover:text-white')}>Graph View</button>
              <button ref={mapTodoToggle} type="button" onPointerDown={preserveSearchFocus} aria-controls={todoRootId?'dependency-map-todo-main':undefined} aria-expanded={Boolean(todoRootId)} aria-pressed={Boolean(todoRootId)} onClick={()=>{if(!todoRootId){setTodoRootId('site-root');setInspectorMode('properties');setInspectorOpen(false)}}} className={'inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-md px-2 text-[11px] font-medium '+(todoRootId?'bg-white/10 text-white':'text-muted hover:text-white')}>Graph Navigation</button>
            </div>
            <button type="button" disabled={trace.running||Boolean(neoDagRun?.running)} onClick={()=>runCompileTrace(false)} className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-line px-3 text-[11px] font-semibold text-white hover:bg-white/10 disabled:opacity-50"><Play className="size-3"/>{trace.running||neoDagRun?.running?'Checking…':'Compile'}</button>
          </>}
          {!projectGraph&&<button ref={mapDetailsToggle} type="button" aria-controls={inspectorOpen?"dependency-map-inspector":undefined} aria-expanded={inspectorOpen&&inspectorMode==='properties'}
            onClick={() => {if(inspectorOpen&&inspectorMode==='properties')closeInspector(false);else{inspectorReturnFocus.current=mapDetailsToggle.current;setInspectorMode('properties');setInspectorOpen(true)}}}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-line bg-shell px-2.5 text-[11px] text-muted hover:text-white">
            {inspectorOpen&&inspectorMode==='properties' ? (projectGraph?'Close component':'Hide properties') : (projectGraph?'Open component':'View properties')}
          </button>}
          {!projectGraph&&tree.errorCount === 0 && tree.warningCount === 0&&<details className="relative">
            <summary className="flex h-8 cursor-pointer list-none items-center gap-1 rounded-md border border-line bg-shell px-2.5 text-[11px] text-muted hover:text-white [&::-webkit-details-marker]:hidden">Advanced <ChevronRight className="size-3" /></summary>
            <div className="absolute right-0 top-full z-20 mt-1 w-44 rounded-lg border border-line bg-panel p-1 shadow-xl">
              <button type="button" onClick={event=>{event.currentTarget.closest('details')?.removeAttribute('open');injectDemoCheckError()}} title="Introduce a test contrast error on Hero Headline" className="flex w-full items-center gap-1.5 rounded-md px-2 py-2 text-left text-[11px] text-muted hover:bg-white/10"><ShieldAlert className="size-3" /> Test Error</button>
            </div>
          </details>}
        </div>
      </div>
      {projectGraph&&codeTools&&<div id="dependency-map-code-tools" hidden={!codeToolsOpen} className="max-h-[40vh] shrink-0 overflow-auto border-b border-line bg-panel px-3 py-2 text-xs text-muted">{codeToolsOpen&&codeTools}</div>}
 </>)
}
