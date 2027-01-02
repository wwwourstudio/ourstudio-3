import {ChevronRight,RotateCcw,Wrench} from 'lucide-react'
import {StatusIcon,graphLabelTitle} from '../components/DependencyGraphCanvas'
import type {DependencyMapViewProps} from './types'
import type {MapController} from './controller'

export function MapNavigation({props,controller}:{props:DependencyMapViewProps;controller:MapController}){
 const {projectGraph,neoDagRun}=props
 const {breadcrumbs,focusId,setFocusId,setSelectedNodeId,todoRootId,setTodoRootId,tree,trace,selectedNode,runtimeBlocked,actionFor,handleFixLeaf}=controller
 const traceNode=trace.focusedId?tree.nodeMap[trace.focusedId]:undefined
 const diagnosticNode=traceNode?.issues.some(issue=>issue.severity==='error')?traceNode:selectedNode.issues.some(issue=>issue.severity==='error')?selectedNode:traceNode??selectedNode
 const issues=diagnosticNode.issues,errors=issues.filter(issue=>issue.severity==='error'),red=errors.length>0
 const repair=red?actionFor(diagnosticNode):null
 const canFix=Boolean(repair&&['local','restore','responsive'].includes(repair.kind)&&!runtimeBlocked&&!trace.running&&!neoDagRun?.running)
 const evidence=neoDagRun?.nodes[diagnosticNode.id]
 const message=red?diagnosticNode.label+' · '+errors[0].message:neoDagRun?.summary??trace.message
 const normalized=(value:string|undefined)=>(value??'').normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase()
 const different=(value:string|undefined,other:string|undefined)=>Boolean(normalized(value)&&normalized(value)!==normalized(other))
 const evidenceText=evidence?.summary??evidence?.label??evidence?.status
 const extraTrace=different(trace.message,message)&&different(trace.message,evidenceText)&&!issues.some(issue=>normalized(issue.message)===normalized(trace.message))?trace.message:''
 const hasDetails=issues.length>0||Boolean(evidence)||Boolean(extraTrace)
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
        {focusId!=='site-root'&&<div className="ml-auto flex shrink-0 items-center gap-1">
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

        </div>}
      </div>

      {/* The notification owns its exact current dependency; the breadcrumb has no repair action. */}
      {(red||trace.message||neoDagRun?.summary) && (
        <div
          className={`flex shrink-0 items-start justify-between gap-2 border-b px-3 py-1.5 text-[11px] ${red?'border-red-500/30 bg-panel text-red-200':trace.direction==='down'&&diagnosticNode.status==='warning'?'border-white/15 bg-panel text-white/75':'border-line bg-panel text-white/80'}`}
        >
          <details key={diagnosticNode.id} className="group min-w-0 flex-1" data-map-trace-disclosure="true">
            <summary className="flex cursor-pointer list-none items-center gap-1 rounded-sm [&::-webkit-details-marker]:hidden">
              <span role="status" aria-live="polite" className="min-w-0 flex-1 line-clamp-1 break-words font-medium group-open:line-clamp-none">{message}</span>
              <ChevronRight aria-hidden="true" className="size-3 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none"/>
            </summary>
            {hasDetails&&<div className="mt-2 max-h-[24dvh] space-y-1 overflow-y-auto break-words text-muted">
              {(issues.length>0||evidence)&&<p>{diagnosticNode.label} · {diagnosticNode.id}</p>}
              {issues.length>0&&<ul aria-label="Exact dependency diagnostics" className="space-y-1">{issues.map(issue=><li key={issue.id}><span className={issue.severity==='error'?'text-red-200':'text-white/75'}>{issue.code}</span>{different(issue.message,message)&&<p>{issue.message}</p>}{issue.fixLabel&&<p>{issue.fixLabel}</p>}</li>)}</ul>}
              {evidence&&<div className="space-y-1">{different(evidenceText,message)&&!issues.some(issue=>normalized(issue.message)===normalized(evidenceText))&&<p>{evidenceText}</p>}{evidence.code&&<p>{evidence.code}</p>}{evidence.blockedBy?.map(id=><p key={id}>Blocked by {id}</p>)}</div>}
              {extraTrace&&<p>{extraTrace}</p>}
            </div>}
          </details>
          {canFix && (
            <button
              type="button"
              title={'Fix eligible issues in '+diagnosticNode.label}
              onClick={()=>handleFixLeaf(diagnosticNode)}
              className="shrink-0 rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-black hover:bg-white/90"
            >
              Fix
            </button>
          )}
        </div>
      )}
</>
 )
}
