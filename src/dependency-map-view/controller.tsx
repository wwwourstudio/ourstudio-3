import {mapLeafAction,type LeafAction} from '../mapLeafAction'
import {resolveTodoContext} from '../todoContext'
import {isOwnerAssumption} from '../humanDependencyWork'
import {useEffect,useMemo} from 'react'
import {Loader2} from 'lucide-react'
import {buildDependencyMap,buildDojoRuntimeDiagnostic,getNodeAncestors,type DepNode} from '../dependencyMap'
import {buildElementGraph,findGraphInstances} from '../elementGraph'
import type {GraphStyleCommit} from '../components/GraphParameters'
import {canEditDeclaredStyle,checkedCssValue,cssProperty} from '../graphParameterStyles'
import {DOJO_RUNTIME_NODE_ID} from '../dojoCapabilities'
import type {DependencyMapViewProps} from './types'
import {createMapExecution} from './execution'
import {useMapNavigationState} from './navigation-state'
export function useDependencyMapController(props:DependencyMapViewProps){
 const {
  site,
  active = true,
  accountContext,
  responsiveEvidence,
  onRecheckResponsive,
  onRepairResponsive,
  onRetryCloudSync,
  onRestoreApprovedLeaf,
  onRequestOwnerInput,
  onReviewBrand,
  onReviewPage,
  localRepairAvailable = true,
  humanWork,
  onApplyVerifiedRepair,
  neoDagRun,neoBindings,onRunNeoDag,onAskDojoLeaf,
  initialFocusNodeId,
  focusRequestKey,
  initialTodo=false,
  onBackToSite,
  onApplySite,
  onInspectElement,
  onOpenAccountView,
  onLog,
  projectGraph,
  projectGraphCommand,
  projectLeafValue,onGraphAuthoring,onFocusedGraphChange,
  onEditGraphLeaf,
 }=props
  const generated = site.sourceKind === 'axiom.local-text-site.v1'
  const runtimeBlocked = initialFocusNodeId === DOJO_RUNTIME_NODE_ID
  const tree = useMemo(() => projectGraph??(runtimeBlocked ? buildDojoRuntimeDiagnostic() : buildDependencyMap(site, accountContext, responsiveEvidence)), [site, accountContext, responsiveEvidence, runtimeBlocked,projectGraph])
  const elementGraph = useMemo(() => {
    if (projectGraph||!active || runtimeBlocked || site.buildPhase === 'awaiting-clarification') return null
    try { return buildElementGraph(site) } catch { return null }
  }, [site, runtimeBlocked, active,projectGraph])
  const commitGraphStyle: GraphStyleCommit = (instance, key, value) => {
    const current = elementGraph?.instances[instance.id]
    const target = current?.elementId
    if (!active || runtimeBlocked || !current || !target || target !== instance.elementId
      || current.definitionId !== instance.definitionId || !canEditDeclaredStyle(current, key)) return false
    const checked = checkedCssValue(key, value)
    if (!checked || site.styles[target]?.[key] !== current.declaredStyle[key]) return false
    if (site.styles[target]?.[key] === checked) return true
    if(onEditGraphLeaf)return onEditGraphLeaf({kind:'style',id:target,key,value:checked,shared:findGraphInstances(elementGraph,target).length>1},String(current.declaredStyle[key]))
    // Legacy callers without the Neo adapter keep their existing explicit edit path.
    onApplySite({ ...site, styles: { ...site.styles, [target]: { ...site.styles[target], [key]: checked } } },
      `Styled ${target} · ${cssProperty(key)}`, 'Dependency map')
    return true
  }
  const {focusId,setFocusId,selectedNodeId,setSelectedNodeId,inspectorOpen,setInspectorOpen,inspectorMode,setInspectorMode,todoRootId,setTodoRootId,todo,trace,setTrace,timersRef,inspectorReturnFocus,mapDetailsToggle,mapTodoToggle,focusNode,selectedNode,breadcrumbs,clearTimers,inspectNode,closeInspector,selectTodoNode,drillInto,openMatrixNode}=useMapNavigationState(props,tree)

  const actionFor=(node:DepNode):LeafAction|null=>{if(projectGraph){if(node.issues.some(i=>i.severity==='error'))return {kind:'local',label:'Fix',detail:'Dojo handles the exact recorded source dependency.'};if(node.elementId)return {kind:'element',label:'Edit in preview',detail:'Select the actual rendered source element; only independently qualified changes are writable.',elementId:node.elementId};return null}const action=mapLeafAction(site,node,{
    local:localRepairAvailable&&Boolean(onRunNeoDag||onApplyVerifiedRepair),
    approved:generated&&Boolean(onRestoreApprovedLeaf),
    rendered:(id,pageId)=>Boolean(elementGraph&&findGraphInstances(elementGraph,id,pageId).length),
  });return action?.kind==='responsive'&&onRepairResponsive?{...action,label:'Check & fix layout',detail:'Test the exact measured geometry; apply only a candidate passing every required rendered check.'}:action}
  const selectedAction=actionFor(selectedNode)
  const todoRoot=todoRootId?(projectGraph?tree.root:tree.nodeMap[todoRootId]??tree.root):null
  const focusedGraphName=projectGraph?(todoRoot?.label??focusNode.label):null
  useEffect(()=>{onFocusedGraphChange?.(focusedGraphName);return()=>onFocusedGraphChange?.(null)},[focusedGraphName,onFocusedGraphChange])
  const branchTodoCount=todo.open.filter(row=>getNodeAncestors(tree.parentMap,row.nodeId).includes((todoRoot??selectedNode).id)).length
  const requirements = (selectedNode.requirementIds ?? []).map(id => tree.nodeMap[id]).filter(Boolean)
  function shortAction(action:LeafAction){return action.kind==='restore'?'Restore':action.kind==='local'?'Fix':action.kind==='brand'?'Brand Kit':action.kind==='review'?'Ask Dojo':action.label}
  function todoActionLabel(id:string){const n=tree.nodeMap[id];if(!n||neoDagRun?.running)return undefined;if(projectGraph)return n.issues.some(i=>i.severity==='error')?'Fix in Dojo':n.elementId?'View in site':undefined;const action=actionFor(n);if(resolveTodoContext(site,elementGraph,n,action))return 'View in site';if(n.accountRoute&&action&&onOpenAccountView)return action.label;return n.issues.length&&onAskDojoLeaf?'Ask Dojo':undefined}
  function actualError(node:DepNode):boolean{return !node.accountRoute&&(node.issues.some(issue=>issue.severity==='error'&&!isOwnerAssumption(issue,node))||node.children.some(actualError))}
  function fixBranch(node:DepNode){if(projectGraph){projectGraphCommand?.('repair',node.id);return}const ids=Object.values(tree.nodeMap).filter(n=>n.issues.length&&!n.accountRoute&&getNodeAncestors(tree.parentMap,n.id).includes(node.id)).map(n=>n.id);if(onRunNeoDag)void runNeoTrace('repair',ids.length?ids:[node.id]);else handleFixLeaf(node)}
  function todoAction(id:string){const n=tree.nodeMap[id];if(!n||neoDagRun?.running)return;if(projectGraph){if(n.issues.some(i=>i.severity==='error'))projectGraphCommand?.('repair',id);else if(n.elementId)onInspectElement(n.elementId,n.pageId);return}const action=actionFor(n),target=resolveTodoContext(site,elementGraph,n,action);if(target?.kind==='element'){onInspectElement(target.elementId,target.pageId,target.tab,target.mediaTab);return}if(target?.kind==='page'&&onReviewPage){onReviewPage(target.pageId);return}if(n.accountRoute&&action&&onOpenAccountView){handleFixLeaf(n);return}if(n.issues.length)onAskDojoLeaf?.(id)}
  function nodeNeoStatus(id:string){const n=neoDagRun?.nodes[id];return n?<span data-neo-node={id} data-neo-status={n.status} className={`inline-flex items-center gap-1 text-[9px] ${n.status==='failed'||n.status==='blocked'?'text-white/75':n.status==='running'?'text-white':'text-muted'}`}>{n.status==='running'&&<Loader2 className="size-2.5 animate-spin"/>}Neo · {n.label??n.status}</span>:null}
  const {runNeoTrace,handleFixLeaf,runCompileTrace,injectDemoCheckError}=createMapExecution(props,{runtimeBlocked,tree,elementGraph,selectedNode,trace,timersRef,inspectorReturnFocus,clearTimers,actionFor,setTrace,setSelectedNodeId,setFocusId,setInspectorOpen,setInspectorMode})
  return {runtimeBlocked,tree,elementGraph,commitGraphStyle,focusId,setFocusId,selectedNodeId,setSelectedNodeId,inspectorOpen,setInspectorOpen,inspectorMode,setInspectorMode,todoRootId,setTodoRootId,todo,trace,setTrace,timersRef,inspectorReturnFocus,mapDetailsToggle,mapTodoToggle,focusNode,selectedNode,breadcrumbs,clearTimers,inspectNode,closeInspector,selectTodoNode,drillInto,openMatrixNode,actionFor,selectedAction,todoRoot,branchTodoCount,requirements,shortAction,todoActionLabel,actualError,fixBranch,todoAction,nodeNeoStatus,runNeoTrace,handleFixLeaf,runCompileTrace,injectDemoCheckError}
}
export type MapController=ReturnType<typeof useDependencyMapController>
