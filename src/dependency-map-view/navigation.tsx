import {ChevronRight,RotateCcw,Wrench} from 'lucide-react'
import {StatusIcon,graphLabelTitle} from '../components/DependencyGraphCanvas'
import type {DependencyMapViewProps} from './types'
import type {MapController} from './controller'

export function MapNavigation({props,controller}:{props:DependencyMapViewProps;controller:MapController}){
 const {projectGraph,neoDagRun}=props
 const {breadcrumbs,focusId,setFocusId,setSelectedNodeId,todoRootId,setTodoRootId,tree,trace,selectedNode,runCompileTrace,runtimeBlocked,selectedAction,handleFixLeaf,shortAction}=controller
 return (
<>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line/70 bg-shell/90 px-3 py-1.5">
        <nav aria-label="Dependency map hierarchy" className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1
            return (
              <div key={crumb.id} className="flex shrink-0 items-center gap-1">
                {idx > 0 && <ChevronRight className="size-3 text-muted/45" />}
                <button
                  type="button"
                  onClick={() => {
                    setFocusId(crumb.id)
                    setSelectedNodeId(crumb.id)
                    if(todoRootId)setTodoRootId(crumb.id)
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] transition-colors ${
                    isLast ? 'bg-white/[0.1] font-semibold text-white' : 'text-muted hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <StatusIcon status={crumb.status} className="size-3" />
                  <span title={projectGraph?crumb.label:undefined}>{projectGraph?graphLabelTitle(crumb.label,48):crumb.label}</span>
                </button>
              </div>
            )
          })}
        </nav>
        {(projectGraph||focusId!=='site-root')&&<div className="ml-auto flex shrink-0 items-center gap-1">
        {focusId !== 'site-root' && (
          <button
            type="button"
            onClick={() => {
              const parentId = tree.parentMap[focusId] || 'site-root'
              setFocusId(parentId)
              setSelectedNodeId(parentId)
              if(todoRootId)setTodoRootId(parentId)
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-muted transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <RotateCcw className="size-3" />
            <span>Up one level</span>
          </button>
        )}
        {projectGraph&&<button type="button" data-map-fix-current="true" disabled={trace.running||Boolean(neoDagRun?.running)} title={'Fix all eligible issues in '+selectedNode.label} onClick={()=>runCompileTrace(true)} className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md bg-white px-2.5 text-[11px] font-semibold text-black hover:bg-white/90 disabled:opacity-50"><Wrench className="size-3"/>Fix</button>}
        </div>}
      </div>

      {/* Live compiler trace banner */}
      {(trace.message||neoDagRun?.summary) && (
        <div
          className={`flex shrink-0 items-center justify-between gap-2 border-b px-3 py-1.5 text-[11px] ${
            trace.direction === 'down'&&selectedNode.status!=='ok'
              ? selectedNode.status==='warning'?'border-white/15 bg-panel text-white/75':'border-red-500/30 bg-panel text-red-200'
              : 'border-line bg-panel text-white/80'
          }`}
        >
          <details className="group min-w-0 flex-1" data-map-trace-disclosure="true">
            <summary className="flex cursor-pointer list-none items-center gap-1 rounded-sm [&::-webkit-details-marker]:hidden">
              <span role="status" aria-live="polite" className="min-w-0 flex-1 line-clamp-1 break-words font-medium group-open:line-clamp-none">{neoDagRun?.summary??trace.message}</span>
              <ChevronRight aria-hidden="true" className="size-3 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none"/>
            </summary>
          </details>
          {!runtimeBlocked && trace.direction === 'down' && !trace.running && selectedAction && (
            <button
              type="button"
              onClick={() => handleFixLeaf(selectedNode)}
              className="shrink-0 rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-black hover:bg-white/90"
            >
              {shortAction(selectedAction)}
            </button>
          )}
        </div>
      )}
</>
 )
}
