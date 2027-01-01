import {ArrowUpRight,ChevronRight,Layers,XCircle} from 'lucide-react'
import {statusTone,StatusIcon,graphLabelTitle} from '../components/DependencyGraphCanvas'
import {MatrixComponentDetails} from '../components/MatrixNavigation'
import {isMatrixPlan} from '../matrixPlanPresentation'
import {BrandKitSummary} from '../components/BrandKitSummary'
import {GraphBinding,GraphParameters,GraphLeafValueEditor} from '../components/GraphParameters'
import {findGraphInstances} from '../elementGraph'
import type {DependencyMapViewProps} from './types'
import type {MapController} from './controller'
import {describeNodeRole} from './node-description'

export function MapInspector({props,controller}:{props:DependencyMapViewProps;controller:MapController}){
 const {projectGraph,onGraphAuthoring,projectLeafValue,site,accountContext,onRetryCloudSync,onRepairResponsive,onOpenAccountView,onInspectElement,neoDagRun}=props
 const {inspectorOpen,todoRoot,inspectorMode,selectedNode,closeInspector,todoRootId,setTodoRootId,setInspectorOpen,setInspectorMode,branchTodoCount,tree,drillInto,inspectNode,nodeNeoStatus,selectedAction,requirements,selectTodoNode,handleFixLeaf,shortAction,elementGraph,commitGraphStyle,focusNode}=controller
 return (
<>
        {inspectorOpen && !(projectGraph&&todoRoot) && <aside id="dependency-map-inspector" aria-label="Dependency details" onKeyDown={event=>{if(event.key==='Escape'&&!event.defaultPrevented){event.preventDefault();event.stopPropagation();closeInspector()}}} className={`os-map-inspector flex min-h-0 min-w-0 ${projectGraph?'h-full w-full':inspectorMode==='todo'?'max-h-[48vh]':'max-h-[36vh]'} flex-col overflow-hidden ${projectGraph?'bg-shell':'bg-panel border-t border-line @[760px]:max-h-none @[760px]:border-t-0 @[760px]:border-l'}`}>
          <div className="shrink-0 border-b border-line px-2.5 py-1.5">
            <div className="flex items-center gap-1.5">
              {inspectorMode==='properties'&&<StatusIcon status={selectedNode.status} />}
              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-white">{inspectorMode==='todo'?'Dependency to-do':projectGraph?graphLabelTitle(selectedNode.label):selectedNode.label}</span>
              <button type="button" aria-label="Close dependency details" onClick={() => closeInspector()} className="grid size-8 shrink-0 place-items-center rounded-md text-muted hover:bg-white/10 hover:text-white "><XCircle className="size-3.5" /></button>
            </div>
            {inspectorMode==='properties'&&<div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] tabular-nums text-muted">
              <span>{selectedNode.children.length} {selectedNode.children.length===1?'child':'children'}</span><span className={'text-muted'}>{selectedNode.errorCount} {selectedNode.errorCount===1?'error':'errors'}</span><span className={selectedNode.warningCount?'text-white/75':'text-muted'}>{selectedNode.warningCount} {selectedNode.warningCount===1?'warning':'warnings'}</span>
            </div>}
            <div className={projectGraph?"hidden":"mt-1.5 grid grid-cols-2 gap-1 rounded-md bg-black/20 p-0.5"} aria-label="Dependency sidebar view">
              {(['todo','properties'] as const).map(mode=><button key={mode} type="button" aria-pressed={mode==='todo'?Boolean(todoRootId):!todoRootId}
                onClick={()=>{if(mode==='todo'){setTodoRootId(projectGraph?'site-root':selectedNode.id);if(projectGraph)setInspectorOpen(false)}else{setTodoRootId(null);if(projectGraph)setInspectorOpen(false)}setInspectorMode('properties')}} className={`min-h-7 rounded px-1 text-[10px] font-medium ${(mode==='todo'?Boolean(todoRootId):!todoRootId)?'bg-white/10 text-white':'text-muted hover:text-white'}`}>
                {mode==='todo'?(projectGraph?'Graph Navigation':'To-do · '+branchTodoCount):(projectGraph?'Graph View':'Dependencies')}
              </button>)}
            </div>
          </div>

          <div key="properties-panel" className={`min-h-0 min-w-0 flex-1 space-y-2 overflow-y-auto [overflow-wrap:anywhere] ${projectGraph?'p-4 sm:p-6 text-sm':'p-2.5 text-[11px]'}`}>
            {projectGraph?<MatrixComponentDetails key={selectedNode.id} node={selectedNode} onGraphAuthoring={onGraphAuthoring} lookup={tree.nodeMap} onOpen={id=>{const node=tree.nodeMap[id];if(node)drillInto(node)}} onDetails={id=>{const node=tree.nodeMap[id];if(node)inspectNode(node)}} onSource={selectedNode.elementId&&/^(source-(function|region|module):|generated-code:)/.test(selectedNode.elementId)?()=>onInspectElement(selectedNode.elementId!,selectedNode.pageId):undefined}/>:<p className="break-words leading-relaxed text-muted">{selectedNode.sublabel}</p>}
            {neoDagRun?.nodes[selectedNode.id]&&<details className="rounded-md border border-line p-2 text-[10px] text-muted"><summary className="cursor-pointer text-white">Neo dependency receipt</summary><p className="mt-1">{nodeNeoStatus(selectedNode.id)}</p><p className="break-all">{neoDagRun.nodes[selectedNode.id].neoId??'Pending admission'}</p>{neoDagRun.nodes[selectedNode.id].job&&<p>Job: {neoDagRun.nodes[selectedNode.id].job}</p>}{neoDagRun.nodes[selectedNode.id].summary&&<p className="break-words">{neoDagRun.nodes[selectedNode.id].summary}</p>}{neoDagRun.nodes[selectedNode.id].receiptDigest&&<p className="break-all">Receipt: {neoDagRun.nodes[selectedNode.id].receiptDigest}</p>}{neoDagRun.nodes[selectedNode.id].childReceipts?.map(c=><p key={c.nodeId} className="break-all">Child {c.nodeId}: {c.digest.slice(0,12)}</p>)}{neoDagRun.nodes[selectedNode.id].code&&<p className="text-white/75 break-words">{neoDagRun.nodes[selectedNode.id].code}</p>}{neoDagRun.nodes[selectedNode.id].blockedBy?.map(id=><p key={id}>Blocked by {id}</p>)}</details>}
            <details key={'summary-'+selectedNode.id} className="group min-w-0 rounded-md border border-line">
              <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between rounded-md px-2 text-[11px] font-medium text-muted [&::-webkit-details-marker]:hidden">Summary <ChevronRight aria-hidden="true" className="size-3 transition-transform group-open:rotate-90 motion-reduce:transition-none"/></summary>
              <p className="px-2 pb-2 leading-relaxed text-muted">{describeNodeRole(selectedNode)}</p>
            </details>

            {selectedNode.issues.length > 0 ? (
              <div className="space-y-1.5">
                <details key={'issues-'+selectedNode.id} data-map-inspector-issues="true" className="group min-w-0 rounded-md border border-line">
                  <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-white [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 break-words"><span className={statusTone(selectedNode.status).text}>{selectedNode.issues.length} direct {selectedNode.issues.length===1?'issue':'issues'}</span>{selectedNode.issues.length===1&&!selectedNode.issues[0].code.startsWith('DOJO_')&&<span className="block break-words text-[9px] text-muted">{selectedNode.issues[0].code}</span>}</span><ChevronRight aria-hidden="true" className="size-3 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none"/>
                  </summary>
                  <div className="space-y-1.5 px-1.5 pb-1.5">
                    {selectedNode.issues.map(issue => (
                      <div key={issue.id} className={`rounded-md px-2 py-1.5 ${issue.severity==='error'?'bg-panel':'bg-panel'}`}>
                        <div className={`break-words text-[10px] font-semibold ${issue.severity==='error'?'text-red-300':'text-white/75'}`}>{issue.code}</div>
                        <p className="mt-0.5 leading-relaxed text-ink">{issue.message}</p>
                      </div>
                    ))}
                  </div>
                </details>
                {selectedAction&&<div className="flex flex-wrap items-center gap-1.5">
                  <p className="basis-full text-muted">{selectedAction.detail}</p>
                  {requirements.length > 0 && (
                    <nav aria-label="Requirements to review" className="grid w-full gap-1">
                      {requirements.map(node => (
                        <button key={node.id} type="button" onClick={() => selectTodoNode(node.id)}
                          className="flex min-h-9 items-center justify-between gap-2 rounded-lg border border-line px-2 py-1.5 text-left text-white hover:bg-white/10">
                          {node.label}<ChevronRight aria-hidden="true" className="size-3 shrink-0" />
                        </button>
                      ))}
                    </nav>
                  )}
                  {selectedAction.kind==='sync'?<>
                    {accountContext?.cloudRetryable&&onRetryCloudSync&&<button type="button" disabled={accountContext.cloudStatus==='syncing'} className="inline-flex min-h-8 items-center rounded-md bg-white px-2 text-[11px] font-semibold text-black disabled:opacity-40" onClick={()=>void onRetryCloudSync()}>{accountContext.cloudStatus==='syncing'?'Checking cloud sync…':'Retry cloud sync'}</button>}
                  </>:<button type="button" data-map-primary-action="true" className="rounded-lg border border-line px-3 py-2 text-white" onClick={()=>handleFixLeaf(selectedNode)}>{selectedAction.kind==='answer'?'Answer in chat':selectedAction.kind==='responsive'?(onRepairResponsive?'Check & fix measured layout':'Recheck rendered layout'):shortAction(selectedAction)}</button>}
                </div>}

              </div>
            ) : selectedNode.errorCount > 0 || selectedNode.warningCount > 0 ? (
              <div className="rounded-lg border border-white/15 bg-panel p-2.5 text-white/75">
                <p className="leading-relaxed">
                  Issue originates inside a lower-level dependency map. Open the sub-map or run <strong>Fix</strong> to locate the exact leaf.
                </p>
                {selectedNode.children.length > 0 && (
                  <button
                    type="button"
                    onClick={() => drillInto(selectedNode)}
                    className="mt-2 inline-flex items-center gap-1 rounded bg-white/15 px-2 py-1 text-[10px] font-semibold text-white hover:bg-white/25"
                  >
                    <span>Open sub-map</span>
                    <ChevronRight className="size-3" />
                  </button>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-line bg-panel p-2.5 text-white/80">
                {isMatrixPlan(selectedNode)?'Planned component. No implementation or verification receipt is bound yet.':'Existing static dependency checks passed. Responsive layout and rendered behavior require separate evidence.'}
              </div>
            )}

            <GraphBinding node={selectedNode}/>
            {(()=>{const edit=projectLeafValue?.(selectedNode);return edit?<GraphLeafValueEditor key={selectedNode.id} leaf={edit}/>:null})()}
            {selectedNode.id==='leaf-brand-kit'&&<BrandKitSummary site={site} detail/>}
            {elementGraph && selectedNode.elementId && <GraphParameters graph={elementGraph} instances={findGraphInstances(elementGraph, selectedNode.elementId, selectedNode.pageId)} onStyleCommit={commitGraphStyle} />}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {selectedNode.children.length > 0 && selectedNode.id !== focusNode.id && (
                <button
                  type="button"
                  onClick={() => drillInto(selectedNode)}
                  className="inline-flex min-h-8 items-center justify-center gap-1 rounded-md border border-line bg-shell px-2 text-[11px] font-medium text-white hover:border-white/35"
                >
                  <Layers className="size-3.5" />
                  <span>Open sub-map</span>
                </button>
              )}
              {selectedNode.accountRoute && onOpenAccountView && (
                <button
                  type="button"
                  onClick={() => onOpenAccountView(selectedNode.accountRoute!)}
                  className={`inline-flex min-h-8 items-center justify-center gap-1 rounded-md px-2 text-[11px] font-semibold ${selectedNode.issues.some(i=>i.code==='CLOUD_SYNC_ERROR')&&accountContext?.cloudRetryable&&onRetryCloudSync?'border border-line bg-shell text-white hover:bg-white/10':'bg-white text-black hover:bg-white/90'}`}
                >
                  <ArrowUpRight className="size-3.5" />
                  <span>Open account page</span>
                </button>
              )}
              {selectedNode.elementId && elementGraph&&findGraphInstances(elementGraph,selectedNode.elementId,selectedNode.pageId).length>0&&selectedAction?.kind!=='element' && (
                <button
                  type="button"
                  onClick={() => onInspectElement(selectedNode.elementId!, selectedNode.pageId)}
                  className="inline-flex min-h-8 items-center justify-center gap-1 rounded-md border border-line bg-shell px-2 text-[11px] font-medium text-muted hover:border-white/35 hover:text-white"
                >
                  <ArrowUpRight className="size-3.5" />
                  <span>Edit in preview</span>
                </button>
              )}
            </div>
          </div>

          <div className="shrink-0 border-t border-line px-2.5 py-1 text-[10px] text-muted/70 tabular-nums">
            {projectGraph?<> {Object.values(tree.nodeMap).filter(isMatrixPlan).length} planned architecture records · {tree.totalNodes} total mapped nodes </>:<>{tree.okCount}/{tree.totalNodes} nodes clear</>}
          </div>
        </aside>}
</>
 )
}
