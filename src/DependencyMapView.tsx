import {mapLeafAction,type LeafAction} from './mapLeafAction'
import {resolveTodoContext} from './todoContext'
import type {NeoDagExecution,NeoDagMapRun} from './neoDagPresentation'
import {neoDagSummary} from './neoDagPresentation'
import type {SiteNeoMode} from './siteNeoDependencyDag'
import type {ContextMenuTab,ContextMenuMediaTab} from './PreviewContextMenu'
import {BrandKitSummary} from './components/BrandKitSummary'
import { DependencyGraphCanvas, statusTone, StatusIcon, graphLabelTitle } from './components/DependencyGraphCanvas'
import { MapTodoTimeline } from './components/MapTodoTimeline'
import { MatrixNavigation, MatrixComponentDetails, MatrixGraphSearch } from './components/MatrixNavigation'
import {matrixPlanLabel,isMatrixPlan} from './matrixGraph'
import { projectFeatureTodo } from './mapTodo'
import {isOwnerAssumption} from './humanDependencyWork'
import type { HumanWorkOptions } from './humanDependencyWork'
import { RESPONSIVE_LEAF_ID, type ResponsiveEvidence } from './responsiveVerification'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  GitBranch,
  Layers,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Wrench,
  XCircle,
} from 'lucide-react'
import { autoCompileSite,canRequestOwnerAnswer } from './dependencyMap'
import {
  buildDependencyMap,
  buildDojoRuntimeDiagnostic,
  findFailingLeafPath,
  fixDependencyNode,
  requiresOwnerInput,
  getNodeAncestors,
  type AccountDepContext,
  type AccountViewId,
  type DepNode,
  type DepStatus,
  type DependencyCompileResult,
} from './dependencyMap'
import type { Site } from './builderData'
import { buildElementGraph, findGraphInstances, verifyElementGraph } from './elementGraph'
import { GraphBinding, GraphInventory, GraphParameters, GraphLeafValueEditor, type GraphStyleCommit,type GraphLeafValue } from './components/GraphParameters'
import { canEditDeclaredStyle, checkedCssValue, cssProperty } from './graphParameterStyles'
import { DOJO_RUNTIME_NODE_ID, DOJO_UNAVAILABLE } from './dojoCapabilities'


type TraceState = {
  running: boolean
  direction: 'down' | 'up' | 'idle'
  message: string
  activePath: string[]
  focusedId: string | null
  fixesApplied: number
}

function describeNodeRole(node: DepNode): string {
  const id = (node.elementId ?? node.id).toLowerCase()
  if (node.id==='site-root'&&node.label==='Matrix') return 'Matrix is the sole broker between the protected Super Admin graph and isolated Admin projects.'
  if (isMatrixPlan(node)) return node.sublabel
  if (node.kind === 'site') return 'Root graph branching into App Core, Account & Auth, and each top-level page.'
  if (node.id === 'group-app-core') return 'Shared site shell: brand theme, nav sync, footer, and route registry.'
  if (node.id === 'group-account') return 'All account pages, login/signup flows, email verification, providers, and sync state.'
  if (node.id === 'leaf-account-signin') return 'Email/password, Google, and GitHub sign-in screen with wave burst feedback.'
  if (node.id === 'leaf-account-signup') return 'Account creation page with live password strength meter and verification dispatch.'
  if (node.id === 'leaf-account-reset') return 'Self-service password recovery email flow.'
  if (node.id === 'leaf-account-verify') return 'Checks email verification status and resends confirmation links.'
  if (node.id === 'leaf-account-profile') return 'Edits display name and shows linked identity metadata.'
  if (node.id === 'leaf-account-security') return 'Manages linked providers, password changes, sign out, and account deletion.'
  if (node.id === 'leaf-account-providers') return 'Tracks Google, GitHub, and Email/Password Firebase Auth providers.'
  if (node.id === 'leaf-account-session') return 'Monitors authenticated session and Firestore cloud project sync.'
  if (node.id === 'group-routes') return 'Validates active URL slugs and prevents duplicate or dangling routes.'
  if (node.id.startsWith('mod-data-')) return 'Owns domain data records (products, posts, services, or items) for this module.'
  if (node.id.startsWith('mod-views-')) return 'Interactive sub-views and drawers mounted inside this module page.'
  if (node.id.startsWith('mod-hooks-')) return 'Client-side state hooks and validation capabilities owned by this module.'
  if (node.id.startsWith('mod-route-')) return 'Route slug, scoped style tokens, and cascade-delete ownership manifest.'
  if (node.id.startsWith('leaf-owned-manifest-')) return 'Tracks every dependency pruned atomically if this module is deleted.'
  if (node.kind === 'theme') return 'Controls global palette, accent contrast, and brand identity.'
  if (node.kind === 'page') return 'Top-level page or self-contained module owning its full nested graph.'
  if (node.kind === 'section') return 'Groups layout grid, styles, and child content leaves for this band.'
  if (node.kind === 'card') return 'Displays a repeatable card item with media, title, and metadata.'
  if (node.kind === 'asset') return 'Loads and validates the image or video source for this slot.'
  if (node.kind === 'group') return 'Organizes related child dependencies inside this branch.'
  if (id.includes('accent')) return 'Sets primary button & highlight color and checks text readability.'
  if (id.includes('logo') || id.includes('brand')) return 'Renders brand wordmark or custom SVG logo in site chrome.'
  if (id.includes('slug')) return 'Defines the unique URL hash slug for page navigation.'
  if (id.includes('cta')) return 'Renders the primary action button and checks label/contrast.'
  if (id.includes('title') || id.includes('heading')) return 'Displays headline copy and validates readable typography.'
  if (id.includes('subtitle') || id.includes('intro')) return 'Displays supporting summary copy beneath the headline.'
  if (id.includes('price')) return 'Displays pricing rate figure and validates it is not empty.'
  if (id.includes('quote')) return 'Renders testimonial quote copy inside this card.'
  if (id.includes('faq') || id.includes('answer')) return 'Renders FAQ question/answer disclosure content.'
  if (id.includes('style') || id.includes('color')) return 'Applies custom style overrides and checks WCAG contrast.'
  if (id.includes('footer')) return 'Renders bottom site footer metadata and return-to-top link.'
  return 'Validates content, styling, and render safety for this leaf.'
}

function getFailureSummary(node: DepNode): string | null {
  if (node.issues.length > 0) {
    const extra = node.issues.length > 1 ? ` (+${node.issues.length - 1} more)` : ''
    return `${node.issues[0].message}${extra}`
  }
  for (const child of node.children) {
    if (child.status !== 'ok') {
      const sub = getFailureSummary(child)
      if (sub) return child.issues.length > 0 ? `${child.label}: ${sub}` : sub
    }
  }
  return null
}

export function DependencyMapView({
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
}: {
  site: Site
  projectGraph?:DependencyCompileResult
  projectGraphCommand?:(mode:'audit'|'repair',nodeId:string)=>void
  projectLeafValue?:(node:DepNode)=>GraphLeafValue|null
  onGraphAuthoring?: (prompt:string)=>void
  onFocusedGraphChange?: (label:string|null)=>void
  onEditGraphLeaf?:(plan:import('./dojoGraphEdit').GraphEditPlan,expectedBefore:string)=>Promise<boolean>
  active?: boolean
  accountContext?: AccountDepContext
  responsiveEvidence?: ResponsiveEvidence | null
  onRecheckResponsive?: () => void
  onRepairResponsive?: () => Promise<void>
  onRetryCloudSync?: () => Promise<void>
  onRestoreApprovedLeaf?: (nodeId: string) => Promise<void>
  onRequestOwnerInput?: (nodeId:string)=>void
  onReviewBrand?: (nodeId:string)=>void
  onReviewPage?: (pageId:string)=>void
  localRepairAvailable?: boolean
  humanWork?: HumanWorkOptions
  onApplyVerifiedRepair?: (site:Site,label:string,nodeIds:string[])=>boolean
  neoDagRun?:NeoDagMapRun|null
  neoBindings?:Record<string,string>
  onRunNeoDag?:(mode:SiteNeoMode,nodeIds?:readonly string[])=>Promise<NeoDagExecution|null>
  onAskDojoLeaf?:(nodeId:string)=>void
  initialFocusNodeId?: string | null
  focusRequestKey?:number
  initialTodo?:boolean
  onBackToSite?: () => void
  onApplySite: (nextSite: Site, label: string, source?: string, depNodeId?: string) => void
  onInspectElement: (elementId: string, pageId?: string, tab?:ContextMenuTab,mediaTab?:ContextMenuMediaTab) => void
  onOpenAccountView?: (view: AccountViewId) => void
  onLog: (level: 'error' | 'warning' | 'info', source: string, message: string, depNodeId?: string) => void
}) {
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
  const [focusId, setFocusId] = useState<string>('site-root')
  const [selectedNodeId, setSelectedNodeId] = useState<string>('site-root')
  const [inspectorOpen, setInspectorOpen] = useState(Boolean(initialFocusNodeId && initialFocusNodeId !== 'site-root'))
  const [inspectorMode, setInspectorMode] = useState<'todo'|'properties'>('properties')
  const [todoRootId,setTodoRootId]=useState<string|null>(initialTodo?initialFocusNodeId??'site-root':null)
  const todo = useMemo(()=>projectGraph?{open:[],clear:[],automatic:[],featureIds:[],assumptions:0,approvals:0,errors:0,warnings:0}:projectFeatureTodo(tree, accountContext?.signedIn && accountContext.cloudStatus==='syncing'?'leaf-account-session':null,{...humanWork,site}),[tree,projectGraph,accountContext?.signedIn,accountContext?.cloudStatus,humanWork,site])
  const [trace, setTrace] = useState<TraceState>({
    running: false,
    direction: 'idle',
    message: '',
    activePath: [],
    focusedId: null,
    fixesApplied: 0,
  })
  const timersRef = useRef<number[]>([])
  const inspectorReturnFocus = useRef<HTMLElement | null>(null)
  const mapDetailsToggle = useRef<HTMLButtonElement>(null)
  const mapTodoToggle = useRef<HTMLButtonElement>(null)

  // Isolate dependency map immediately when opened from a specific Error / Warning / Info log entry
  useEffect(() => {
    if (!initialFocusNodeId) return
    const target = tree.nodeMap[initialFocusNodeId]
    if (!target) return
    const parentId = target.children.length > 0 ? target.id : (tree.parentMap[target.id] ?? 'site-root')
    setFocusId(parentId)
    setSelectedNodeId(target.id)
    setInspectorOpen(target.id !== 'site-root'||Boolean(projectGraph&&focusRequestKey))
    if(projectGraph&&focusRequestKey)setTodoRootId(null)
    setInspectorMode('properties')
    const ancestors = getNodeAncestors(tree.parentMap, target.id)
    setTrace({
      running: false,
      direction: target.status === 'ok' ? 'up' : 'down',
      message: target.id === 'site-root' ? '' : target.issues[0]
        ? `Isolated ${target.label}: ${target.issues[0].message}`
        : `Isolated dependency map for ${target.label}.`,
      activePath: ancestors,
      focusedId: target.id,
      fixesApplied: 0,
    })
  }, [initialFocusNodeId,focusRequestKey])

  // This account trace follows observed cloud status; a retry never clears
  // the failure banner until the corresponding operation is confirmed.
  useEffect(()=>{
    if(selectedNodeId!=='leaf-account-session'||!accountContext?.signedIn)return
    const node=tree.nodeMap[selectedNodeId];if(!node)return
    setTrace({running:false,direction:node.issues.length?'down':'up',
      message:node.issues[0]?.message??(accountContext.cloudStatus==='synced'?'Cloud sync confirmed.':'Cloud connection status: '+accountContext.cloudStatus),
      activePath:getNodeAncestors(tree.parentMap,node.id),focusedId:node.id,fixesApplied:0})
  },[selectedNodeId,accountContext?.cloudStatus,accountContext?.cloudFailureReason])

  useEffect(()=>{
    if(selectedNodeId!==RESPONSIVE_LEAF_ID||!responsiveEvidence)return
    const node=tree.nodeMap[RESPONSIVE_LEAF_ID]
    if(!node)return
    setTrace({running:false,direction:node.issues.length?'down':'up',message:node.issues[0]?.message??'Current rendered layout receipt passed.',activePath:getNodeAncestors(tree.parentMap,node.id),focusedId:node.id,fixesApplied:0})
  },[selectedNodeId,responsiveEvidence])

  // Keep focus/selection valid if pages/sections are removed
  useEffect(() => {
    if (!tree.nodeMap[focusId]) {
      setFocusId('site-root')
    }
    if (!tree.nodeMap[selectedNodeId]) {
      setSelectedNodeId(tree.nodeMap[focusId] ? focusId : 'site-root')
    }
  }, [tree, focusId, selectedNodeId])

  useEffect(() => {
    return () => {
      timersRef.current.forEach(t => window.clearTimeout(t))
      timersRef.current = []
    }
  }, [])

  const focusNode: DepNode = tree.nodeMap[focusId] ?? tree.root
  const selectedNode: DepNode = tree.nodeMap[selectedNodeId] ?? focusNode
  const breadcrumbs = getNodeAncestors(tree.parentMap, focusNode.id)
    .map(id => tree.nodeMap[id])
    .filter(Boolean)

  function clearTimers() {
    timersRef.current.forEach(t => window.clearTimeout(t))
    timersRef.current = []
  }

  function inspectNode(node: DepNode,opener?:HTMLElement) {
    if(opener)inspectorReturnFocus.current=opener
    else if(document.activeElement instanceof HTMLElement)inspectorReturnFocus.current=document.activeElement
    setSelectedNodeId(node.id)
    setInspectorOpen(true)
    setInspectorMode('properties')
    requestAnimationFrame(()=>document.getElementById('dependency-map-inspector')?.querySelector<HTMLButtonElement>('button[aria-label="Close dependency details"]')?.focus({preventScroll:true}))
  }

  function closeInspector(restoreFocus=true) {
    setInspectorOpen(false)
    if(!restoreFocus)return
    requestAnimationFrame(()=>{
      const opener=inspectorReturnFocus.current
      if(opener?.isConnected&&!opener.closest('[inert],[aria-hidden="true"]')&&opener.getClientRects().length){
        opener.focus({preventScroll:true})
        if(document.activeElement===opener)return
      }
      const cardOpener=document.querySelector<HTMLElement>('[data-map-card-inspect="'+CSS.escape(selectedNodeId)+'"]');if(cardOpener?.getClientRects().length){cardOpener.focus({preventScroll:true});if(document.activeElement===cardOpener)return}
      (inspectorMode==='todo'||projectGraph?mapTodoToggle.current:mapDetailsToggle.current)?.focus({preventScroll:true})
    })
  }

  function selectTodoNode(id: string) {
    const live = tree.nodeMap[id]
    if (!live) return
    // Selecting a task navigates the exact current tree, never calls a repair.
    clearTimers()
    setTrace({running:false,direction:'idle',message:'',activePath:[],focusedId:null,fixesApplied:0})
    setTodoRootId(null)
    setFocusId(live.id)
    setSelectedNodeId(id)
    setInspectorMode('properties')
    setInspectorOpen(true)
    requestAnimationFrame(()=>document.getElementById('dependency-map-inspector')?.querySelector<HTMLButtonElement>('button[aria-label="Close dependency details"]')?.focus({preventScroll:true}))
  }

  function drillInto(node: DepNode) {
    setTodoRootId(null)
    if(projectGraph)setInspectorOpen(false)
    setSelectedNodeId(node.id)
    if (node.children.length > 0) {
      setFocusId(node.id)
    }
  }

  function openMatrixNode(id: string) {
    const node=tree.nodeMap[id]
    if(!node)return
    clearTimers()
    setTrace({running:false,direction:'idle',message:'',activePath:[],focusedId:null,fixesApplied:0})
    setTodoRootId(null)
    if(node.children.length){drillInto(node)}
    else{setFocusId(tree.parentMap[id]??'site-root');inspectNode(node)}
  }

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
  async function runNeoTrace(mode:SiteNeoMode,nodeIds?:readonly string[]){
    if(!onRunNeoDag||neoDagRun?.running||trace.running)return
    const id=nodeIds?.[0]??'site-root';clearTimers();setTrace({running:true,direction:'down',message:'Dojo is admitting ready Neo nodes. Parents wait for verified child receipts.',activePath:getNodeAncestors(tree.parentMap,id),focusedId:id,fixesApplied:0})
    const execution=await onRunNeoDag(mode,nodeIds)
    if(!execution){setTrace(prev=>({...prev,running:false,message:'The current graph was not completed. Review the exact Dojo notice.'}));return}
    const remaining=execution.escalations[0]?.dependencyId,focus=remaining&&tree.nodeMap[remaining]?remaining:id
    setTrace({running:false,direction:execution.fixedNodeIds.length?'up':'down',message:neoDagSummary(execution),activePath:getNodeAncestors(tree.parentMap,focus),focusedId:focus,fixesApplied:execution.fixedNodeIds.length})
    if(remaining&&tree.nodeMap[remaining]){setSelectedNodeId(remaining);setFocusId(tree.parentMap[remaining]??'site-root');setInspectorOpen(true);setInspectorMode('properties')}
    if(mode==='repair'&&(!nodeIds||nodeIds.includes(RESPONSIVE_LEAF_ID))&&tree.nodeMap[RESPONSIVE_LEAF_ID]?.issues.length){if(onRepairResponsive&&!execution.fixedNodeIds.length)void onRepairResponsive();else onRecheckResponsive?.()}
  }
  function handleFixLeaf(node:DepNode){
    if(projectGraph){if(node.issues.some(i=>i.severity==='error'))projectGraphCommand?.('repair',node.id);else if(node.elementId)onInspectElement(node.elementId,node.pageId);return}
    if(document.activeElement instanceof HTMLElement)inspectorReturnFocus.current=document.activeElement
    const live=tree.nodeMap[node.id],action=live&&actionFor(live)
    if(!live||!action)return
    setSelectedNodeId(live.id)
    setInspectorMode('properties')
    switch(action.kind){
      case 'local':{
        if(onRunNeoDag){void runNeoTrace('repair',[live.id]);return}
        const result=fixDependencyNode(site,live)
        if(result.site!==site&&onApplyVerifiedRepair?.(result.site,'Verified local repair: '+live.label,[live.id])){
          setTrace({running:false,direction:'up',message:result.summary,activePath:getNodeAncestors(tree.parentMap,live.id),focusedId:live.id,fixesApplied:trace.fixesApplied+1});return
        }
        setInspectorOpen(true);setTrace({running:false,direction:'down',message:'Exact repair could not be committed or read back. The leaf remains unresolved.',activePath:getNodeAncestors(tree.parentMap,live.id),focusedId:live.id,fixesApplied:0});return
      }
      case 'restore':if(onRestoreApprovedLeaf){void onRestoreApprovedLeaf(live.id);return}break
      case 'answer':if(onRequestOwnerInput){onRequestOwnerInput(live.id);return}break
      case 'brand':if(onReviewBrand){onReviewBrand(live.id);return}break
      case 'element':if(action.elementId){onInspectElement(action.elementId,live.pageId,action.tab,action.mediaTab);return}break
      case 'page':if(live.pageId&&onReviewPage){onReviewPage(live.pageId);return}break
      case 'responsive':if(onRepairResponsive){void onRepairResponsive();setTrace({running:false,direction:'down',message:'Testing bounded affected geometry; original retained unless all independent rendered checks pass.',activePath:getNodeAncestors(tree.parentMap,live.id),focusedId:live.id,fixesApplied:0});return}if(onRecheckResponsive){onRecheckResponsive();setInspectorOpen(true);setTrace({running:false,direction:'down',message:'Checking the exact rendered layout. Verification is pending until the browser receipt arrives.',activePath:getNodeAncestors(tree.parentMap,live.id),focusedId:live.id,fixesApplied:0});return}break
      case 'account':if(live.accountRoute&&onOpenAccountView){onOpenAccountView(live.accountRoute);return}break
      case 'review':if(onAskDojoLeaf){onAskDojoLeaf(live.id);return}break
    }
    // Connection review or a dependency without a qualified action: inspect evidence,
    // not a generic fix, and never silently retry a provider.
    setInspectorOpen(true)
    setTrace({running:false,direction:'down',message:action.detail,activePath:getNodeAncestors(tree.parentMap,live.id),focusedId:live.id,fixesApplied:0})
  }

  /**
   * Automatic recursive drill-down compiler & bottom-up verifier.
   * 1. Finds the deepest failing leaf (errors first, then warnings).
   * 2. Steps DOWN each dependency map level visibly so the user watches the exact sub-map open.
   * 3. If autoFix is enabled, fixes the leaf, re-compiles, and walks UP until green (or drills into next failing leaf).
   */
  function runCompileTrace(autoFix: boolean) {
    if(projectGraph){projectGraphCommand?.(autoFix?'repair':'audit',selectedNode.id);setTrace({running:false,direction:'down',message:'Dojo is checking the current source-backed project. Await its evidence in chat.',activePath:getNodeAncestors(tree.parentMap,selectedNode.id),focusedId:selectedNode.id,fixesApplied:0});return}
    clearTimers()
    if (runtimeBlocked) {
      setSelectedNodeId(DOJO_RUNTIME_NODE_ID)
      setInspectorOpen(true)
      setInspectorMode('properties')
      setTrace({ running: false, direction: 'down', message: DOJO_UNAVAILABLE, activePath: ['site-root', DOJO_RUNTIME_NODE_ID], focusedId: DOJO_RUNTIME_NODE_ID, fixesApplied: 0 })
      return
    }
    if(onRunNeoDag){const scope=selectedNode.id,ids=Object.values(tree.nodeMap).filter(n=>n.issues.length&&!n.accountRoute&&getNodeAncestors(tree.parentMap,n.id).includes(scope)).map(n=>n.id);void runNeoTrace(autoFix?'repair':'audit',ids.length?ids:[scope]);return}
    if(autoFix){
      const report=autoCompileSite(site),ids=report.fixedNodeIds
      const saved=localRepairAvailable&&ids.length?Boolean(onApplyVerifiedRepair?.(report.site,'Verified local repair ('+ids.length+' leaves)',ids)):false
      const compiled=saved?report.compiled:tree
      const remaining=report.remainingErrorNodeId??report.remainingWarningNodeId
      if(remaining&&compiled.nodeMap[remaining]){setSelectedNodeId(remaining);setFocusId(compiled.parentMap[remaining]??'site-root');setInspectorOpen(true);setInspectorMode('properties')}
      setTrace({running:false,direction:saved?'up':'down',message:saved?'Verified '+ids.length+' local leaves. Remaining browser or owner checks are separate.':'No new qualified local repairs. Review unresolved leaves.',activePath:remaining?getNodeAncestors(compiled.parentMap,remaining):['site-root'],focusedId:remaining??'site-root',fixesApplied:saved?ids.length:0})
      if(remaining===RESPONSIVE_LEAF_ID){if(onRepairResponsive&&!saved)void onRepairResponsive();else onRecheckResponsive?.()}
      return
    }
    const initialPath = findFailingLeafPath(tree.root, autoFix) ?? findFailingLeafPath(tree.root, true)
    if (!initialPath || initialPath.length === 0) {
      setFocusId('site-root')
      setSelectedNodeId('site-root')
      const structural = elementGraph ? verifyElementGraph(elementGraph) : null
      const verified = Boolean(structural?.structuralVerified)
      const message = structural?.structuralVerified
        ? `Static checks and ${structural.checked} element references verified. Browser / endpoint evidence is separate; not a production build.`
        : structural?.errors[0]
          ? `Element reference failed: ${structural.errors[0].id} — ${structural.errors[0].reason}.`
          : 'Static checks clear; element graph unavailable. Release verification is incomplete.'
      setTrace({
        running: false,
        direction: verified ? 'up' : 'down',
        message,
        activePath: ['site-root'],
        focusedId: 'site-root',
        fixesApplied: 0,
      })
      onLog(verified ? 'info' : 'warning', 'Dependency Map', message)
      return
    }

    let step = 0
    const stepDown = () => {
      const id = initialPath[step]
      const node = tree.nodeMap[id]
      if (!node) return
      const isLast = step === initialPath.length - 1
      setSelectedNodeId(id)
      if (!isLast && node.children.length > 0) {
        setFocusId(id)
      } else {
        const parent = tree.parentMap[id]
        if (parent) setFocusId(parent)
      }
      setTrace({
        running: true,
        direction: 'down',
        message: isLast
          ? `Found failing leaf: ${node.label}${node.issues[0] ? ` — ${node.issues[0].message}` : ''}`
          : `Opening sub-map: ${node.label} (${node.errorCount} err, ${node.warningCount} warn)…`,
        activePath: initialPath.slice(0, step + 1),
        focusedId: id,
        fixesApplied: 0,
      })

      if (!isLast) {
        step += 1
        timersRef.current.push(window.setTimeout(stepDown, 420))
      } else {
        setInspectorOpen(true)
        setInspectorMode('properties')
        setTrace(prev=>({...prev,running:false}))
        onLog('warning','Dependency Map','Located issue in leaf "'+node.label+'".')
      }
    }

    stepDown()
  }

  function injectDemoCheckError() {
    const nextStyles = { ...site.styles }
    nextStyles['hero-title'] = {
      ...(nextStyles['hero-title'] ?? {}),
      color: '#202e29',
      backgroundColor: '#202e29',
    }
    onApplySite(
      { ...site, styles: nextStyles },
      'Simulated contrast error on Hero Headline',
      'Dependency Map',
    )
    setTrace({
      running: false,
      direction: 'idle',
      message: 'Injected low-contrast leaf error on Hero Headline — click Fix to execute the exact eligible dependency repairs.',
      activePath: [],
      focusedId: null,
      fixesApplied: 0,
    })
  }


  return (
    <div data-dependency-map="true" className="os-fade-in relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-line bg-shell shadow-[0_12px_45px_#0007] [container-type:inline-size]">
      {/* Top toolbar */}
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
              <button type="button" aria-pressed={!todoRootId} onClick={()=>{setTodoRootId(null);setInspectorOpen(false)}} className={'inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-md px-2 text-[11px] font-medium '+(!todoRootId?'bg-white/10 text-white':'text-muted hover:text-white')}>Graph View</button>
              <button ref={mapTodoToggle} type="button" aria-controls={todoRootId?'dependency-map-todo-main':undefined} aria-expanded={Boolean(todoRootId)} aria-pressed={Boolean(todoRootId)} onClick={()=>{if(!todoRootId){setTodoRootId('site-root');setInspectorMode('properties');setInspectorOpen(false)}}} className={'inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-md px-2 text-[11px] font-medium '+(todoRootId?'bg-white/10 text-white':'text-muted hover:text-white')}>Graph Navigation</button>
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

      {/* Breadcrumb bar */}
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

      {/* Main nested mindmap canvas + right inspector */}
      <div data-map-inspector-open={inspectorOpen?"true":"false"} data-map-project={projectGraph?"true":"false"} className={`os-map-main grid min-h-0 min-w-0 flex-1 grid-cols-1 ${inspectorOpen&&!projectGraph ? 'grid-rows-[minmax(0,1fr)_minmax(0,auto)] @[760px]:grid-cols-[minmax(0,1fr)_224px] @[760px]:grid-rows-[minmax(0,1fr)]' : 'grid-rows-[minmax(0,1fr)]'}`}>
        {/* Mindmap hierarchy area */}
        {projectGraph&&todoRoot?<div id="dependency-map-todo-main" data-map-main-view="todo" className="min-h-0 min-w-0 overflow-auto p-3 @[760px]:p-6"><MatrixNavigation root={tree.root} selectedId={selectedNodeId} onOpen={openMatrixNode} onDetails={selectTodoNode}/></div>:projectGraph&&inspectorOpen?null:todoRoot?<div id="dependency-map-todo-main" data-map-main-view="todo" key={'todo-'+todoRoot.id} className="os-fade-up min-h-0 min-w-0 overflow-auto p-3 @[760px]:p-6"><div className="w-full min-w-0"><MapTodoTimeline root={todoRoot} lookupRoot={tree.root} todo={todo} customStatus={{...Object.fromEntries(Object.entries(neoBindings??{}).map(([id,neoId])=>[id,{neoId,status:'not-admitted',label:'Assigned · idle',summary:'Logical site dependency assignment. No worker has started for this node.'}])),...Object.fromEntries(Object.entries(neoDagRun?.nodes??{}).map(([id,status])=>[id,{...status,repair:actualError(tree.nodeMap[id]??tree.root)}]))}} onSelect={selectTodoNode} onAction={todoAction} actionLabel={todoActionLabel}/></div></div>:<div data-map-main-view="properties" key={focusId} className="os-fade-up relative min-h-0 min-w-0 overflow-auto p-3 @[760px]:p-4 [container-type:inline-size]">
          {/* Root of current dependency map */}
          {projectGraph&&focusNode.id===tree.root.id&&<div className="mx-auto w-full max-w-4xl min-w-0"><MatrixGraphSearch root={tree.root} onOpen={openMatrixNode} onDetails={selectTodoNode}/></div>}
          <DependencyGraphCanvas focusNode={focusNode} selectedNodeId={selectedNodeId} inspectorOpen={inspectorOpen} inspectorMode="properties" traceIds={selectedNode.status!=='ok'?getNodeAncestors(tree.parentMap,selectedNode.id):trace.running?trace.activePath:[]} traceStatus={selectedNode.status==='ok'?undefined:selectedNode.status} inspectNode={inspectNode} drillInto={drillInto} actionFor={runtimeBlocked?()=>null:node=>actualError(node)?{kind:'local',label:'Fix',detail:'Check eligible failing leaves in this branch.'}:actionFor(node)} handleFixLeaf={node=>actualError(node)?fixBranch(node):handleFixLeaf(node)} shortAction={shortAction} customStatus={projectGraph?matrixPlanLabel:undefined} renderNodeStatus={nodeNeoStatus}/>
          {focusId === 'site-root' && !runtimeBlocked && !projectGraph&&<div className="mx-auto mt-3 w-full max-w-4xl min-w-0">
            {elementGraph ? <GraphInventory graph={elementGraph} onStyleCommit={commitGraphStyle}/> : <p className="text-xs text-white/75">Rendered parameter graph unavailable; no verification inferred.</p>}
          </div>}
        </div>}

        {/* Selected node inspector panel */}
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
      </div>
    </div>
  )
}
