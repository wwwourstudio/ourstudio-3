import {BrandKitSummary} from './components/BrandKitSummary'
import { MindMapConnectors } from './components/MindMapConnectors'
import { RESPONSIVE_LEAF_ID, type ResponsiveEvidence } from './responsiveVerification'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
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
import { applyAiPatch, requestAiLeafFix } from './aiClient'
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
} from './dependencyMap'
import type { Site } from './builderData'
import { buildElementGraph, findGraphInstances, verifyElementGraph } from './elementGraph'
import { GraphBinding, GraphInventory, GraphParameters, type GraphStyleCommit } from './components/GraphParameters'
import { canEditDeclaredStyle, checkedCssValue, cssProperty } from './graphParameterStyles'
import { DOJO_RUNTIME_NODE_ID, DOJO_UNAVAILABLE } from './dojoCapabilities'

function statusTone(status: DepStatus) {
  if (status === 'error') {
    return {
      border: 'border-red-500/60',
      bg: 'bg-red-500/10',
      text: 'text-red-300',
      dot: 'bg-red-400',
      stroke: '#f87171',
      label: 'Error',
    }
  }
  if (status === 'warning') {
    return {
      border: 'border-amber-400/55',
      bg: 'bg-amber-400/10',
      text: 'text-amber-200',
      dot: 'bg-amber-400',
      stroke: '#fbbf24',
      label: 'Warning',
    }
  }
  return {
    border: 'border-emerald-400/40',
    bg: 'bg-emerald-400/[0.08]',
    text: 'text-emerald-200',
    dot: 'bg-emerald-400',
    stroke: '#34d399',
    label: 'Compiled',
  }
}

function StatusIcon({ status, className = 'size-3.5' }: { status: DepStatus; className?: string }) {
  if (status === 'error') return <XCircle className={`${className} text-red-400 shrink-0`} />
  if (status === 'warning') return <AlertTriangle className={`${className} text-amber-400 shrink-0`} />
  return <CheckCircle2 className={`${className} text-emerald-400 shrink-0`} />
}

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
  onRestoreApprovedLeaf,
  initialFocusNodeId,
  onBackToSite,
  onApplySite,
  onInspectElement,
  onOpenAccountView,
  onLog,
}: {
  site: Site
  active?: boolean
  accountContext?: AccountDepContext
  responsiveEvidence?: ResponsiveEvidence | null
  onRecheckResponsive?: () => void
  onRestoreApprovedLeaf?: (nodeId: string) => Promise<void>
  initialFocusNodeId?: string | null
  onBackToSite?: () => void
  onApplySite: (nextSite: Site, label: string, source?: string, depNodeId?: string) => void
  onInspectElement: (elementId: string, pageId?: string) => void
  onOpenAccountView?: (view: AccountViewId) => void
  onLog: (level: 'error' | 'warning' | 'info', source: string, message: string, depNodeId?: string) => void
}) {
  const generated = site.sourceKind === 'axiom.local-text-site.v1'
  const runtimeBlocked = initialFocusNodeId === DOJO_RUNTIME_NODE_ID
  const tree = useMemo(() => runtimeBlocked ? buildDojoRuntimeDiagnostic() : buildDependencyMap(site, accountContext, responsiveEvidence), [site, accountContext, responsiveEvidence, runtimeBlocked])
  const elementGraph = useMemo(() => {
    if (!active || runtimeBlocked || site.buildPhase === 'awaiting-clarification') return null
    try { return buildElementGraph(site) } catch { return null }
  }, [site, runtimeBlocked, active])
  const commitGraphStyle: GraphStyleCommit = (instance, key, value) => {
    const current = elementGraph?.instances[instance.id]
    const target = current?.elementId
    if (!active || runtimeBlocked || !current || !target || target !== instance.elementId
      || current.definitionId !== instance.definitionId || !canEditDeclaredStyle(current, key)) return false
    const checked = checkedCssValue(key, value)
    if (!checked || site.styles[target]?.[key] !== current.declaredStyle[key]) return false
    if (site.styles[target]?.[key] === checked) return true
    onApplySite({ ...site, styles: { ...site.styles, [target]: { ...site.styles[target], [key]: checked } } },
      `Styled ${target} · ${cssProperty(key)}`, 'Dependency map')
    return true
  }
  const [focusId, setFocusId] = useState<string>('site-root')
  const [selectedNodeId, setSelectedNodeId] = useState<string>('site-root')
  const [inspectorOpen, setInspectorOpen] = useState(Boolean(initialFocusNodeId && initialFocusNodeId !== 'site-root'))
  const [aiFixingNodeId, setAiFixingNodeId] = useState<string | null>(null)
  const [trace, setTrace] = useState<TraceState>({
    running: false,
    direction: 'idle',
    message: '',
    activePath: [],
    focusedId: null,
    fixesApplied: 0,
  })
  const timersRef = useRef<number[]>([])

  // Isolate dependency map immediately when opened from a specific Error / Warning / Info log entry
  useEffect(() => {
    if (!initialFocusNodeId) return
    const target = tree.nodeMap[initialFocusNodeId]
    if (!target) return
    const parentId = target.children.length > 0 ? target.id : (tree.parentMap[target.id] ?? 'site-root')
    setFocusId(parentId)
    setSelectedNodeId(target.id)
    setInspectorOpen(target.id !== 'site-root')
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
  }, [initialFocusNodeId])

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

  function inspectNode(node: DepNode) {
    setSelectedNodeId(node.id)
    setInspectorOpen(true)
  }

  function drillInto(node: DepNode) {
    setSelectedNodeId(node.id)
    if (node.children.length > 0) {
      setFocusId(node.id)
    }
  }

  function handleFixLeaf(node: DepNode) {
    if (node.id === RESPONSIVE_LEAF_ID) { onRecheckResponsive?.(); return }
    if (runtimeBlocked || node.issues.length === 0) return
    if (generated) { setSelectedNodeId(node.id); setInspectorOpen(true); if(onRestoreApprovedLeaf && (node.elementId==='about-body'||node.elementId==='footer-tagline')) void onRestoreApprovedLeaf(node.id); return }
    if (requiresOwnerInput(node)) { setSelectedNodeId(node.id); setInspectorOpen(true); setTrace({running:false,direction:'down',message:'Owner input required for this leaf. No default or sample content applied.',activePath:getNodeAncestors(tree.parentMap,node.id),focusedId:node.id,fixesApplied:0}); return }
    const { site: repaired, summary } = fixDependencyNode(site, node)
    if(JSON.stringify(repaired)===JSON.stringify(site)){setTrace({running:false,direction:'down',message:'No verified repair was applied. Review this exact dependency.',activePath:getNodeAncestors(tree.parentMap,node.id),focusedId:node.id,fixesApplied:0});return}
    onApplySite(repaired, `Fixed ${node.label}`, 'Dependency Map', node.id)
    onLog('info', 'Dependency Map', `Fixed ${node.label}: ${summary}.`, node.id)

    // Walk back up automatically if parent now compiles cleanly
    const recompiled = buildDependencyMap(repaired)
    const ancestors = getNodeAncestors(recompiled.parentMap, node.id).reverse()
    const cleanAncestor = ancestors.find(aid => recompiled.nodeMap[aid]?.status === 'ok')
    setTrace({
      running: false,
      direction: 'up',
      message: cleanAncestor
        ? `Fixed ${node.label} — verified clean up to ${recompiled.nodeMap[cleanAncestor]?.label}.`
        : `Fixed ${node.label}: ${summary}.`,
      activePath: cleanAncestor ? getNodeAncestors(recompiled.parentMap, node.id) : [],
      focusedId: node.id,
      fixesApplied: trace.fixesApplied + 1,
    })

    // If this sub-map is now completely green, step up to parent
    const currentParentId = recompiled.parentMap[node.id]
    if (currentParentId && recompiled.nodeMap[currentParentId]?.status === 'ok') {
      const nextParent = recompiled.parentMap[currentParentId]
      if (nextParent) {
        setFocusId(nextParent)
      }
    }
  }

  async function handleAiFixLeaf(node: DepNode) {
    if (node.id === RESPONSIVE_LEAF_ID) { onRecheckResponsive?.(); return }
    if (runtimeBlocked || generated || aiFixingNodeId || requiresOwnerInput(node)) return
    setAiFixingNodeId(node.id)
    setTrace({
      running: true,
      direction: 'down',
      message: `Checking whether Dojo can fix "${node.label}"…`,
      activePath: getNodeAncestors(tree.parentMap, node.id),
      focusedId: node.id,
      fixesApplied: trace.fixesApplied,
    })
    try {
      const result = await requestAiLeafFix({
        site,
        node: {
          id: node.id,
          label: node.label,
          kind: node.kind,
          elementId: node.elementId,
          pageId: node.pageId,
        },
        issues: node.issues.map(i => ({
          code: i.code,
          severity: i.severity,
          message: i.message,
        })),
      })
      const patched = applyAiPatch(site, result.patch)
      const recompiled = buildDependencyMap(patched)
      const updatedNode = recompiled.nodeMap[node.id]
      const statusText = updatedNode?.status === 'ok' ? 'Verified clean!' : `${updatedNode?.issueCount ?? 0} issue(s) remaining.`
      onApplySite(patched, `AI fixed ${node.label}`, 'Dependency Map AI', node.id)
      onLog('info', 'AI Leaf Fix', `${node.label}: ${result.explanation} (${statusText})`, node.id)
      setTrace({
        running: false,
        direction: updatedNode?.status === 'ok' ? 'up' : 'down',
        message: `AI fix: ${result.explanation} ${statusText}`,
        activePath: getNodeAncestors(recompiled.parentMap, node.id),
        focusedId: node.id,
        fixesApplied: trace.fixesApplied + 1,
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI leaf fix failed.'
      onLog('error', 'AI Leaf Fix', msg, node.id)
      setTrace({
        running: false,
        direction: 'down',
        message: msg,
        activePath: getNodeAncestors(tree.parentMap, node.id),
        focusedId: node.id,
        fixesApplied: trace.fixesApplied,
      })
    } finally {
      setAiFixingNodeId(null)
    }
  }

  /**
   * Automatic recursive drill-down compiler & bottom-up verifier.
   * 1. Finds the deepest failing leaf (errors first, then warnings).
   * 2. Steps DOWN each dependency map level visibly so the user watches the exact sub-map open.
   * 3. If autoFix is enabled, fixes the leaf, re-compiles, and walks UP until green (or drills into next failing leaf).
   */
  function runCompileTrace(autoFix: boolean) {
    // Generated drafts use receipt-bound restoration, never the legacy default repair loop.
    autoFix = autoFix && !generated
    clearTimers()
    if (runtimeBlocked) {
      setSelectedNodeId(DOJO_RUNTIME_NODE_ID)
      setInspectorOpen(true)
      setTrace({ running: false, direction: 'down', message: DOJO_UNAVAILABLE, activePath: ['site-root', DOJO_RUNTIME_NODE_ID], focusedId: DOJO_RUNTIME_NODE_ID, fixesApplied: 0 })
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
      } else if (!autoFix) {
        setInspectorOpen(true)
        setTrace(prev => ({ ...prev, running: false }))
        onLog('warning', 'Dependency Map', `Located issue in leaf "${node.label}".`)
      } else {
        // Fix leaf, re-compile, and walk back up checking every level!
        timersRef.current.push(window.setTimeout(() => runAutoFixLoop(site, 0), 500))
      }
    }

    const runAutoFixLoop = (workingSite: Site, count: number) => {
      const compiled = buildDependencyMap(workingSite)
      const failPath = findFailingLeafPath(compiled.root, true)
      if (!failPath) {
        onApplySite(workingSite, count > 0 ? `Auto-fixed ${count} dependency ${count === 1 ? 'issue' : 'issues'}` : 'Verified dependency map', 'Dependency Map')
        setFocusId('site-root')
        setSelectedNodeId('site-root')
        setTrace({
          running: false,
          direction: 'up',
          message: count > 0
            ? `Fixed ${count} leaf ${count === 1 ? 'issue' : 'issues'} — walked back up and static checks passed; release evidence still separate.`
            : 'Static dependency checks passed; release evidence still separate.',
          activePath: ['site-root'],
          focusedId: 'site-root',
          fixesApplied: count,
        })
        onLog('info', 'Dependency Map', `Verified bottom-up after ${count} leaf ${count === 1 ? 'fix' : 'fixes'}.`)
        return
      }

      if (count >= 20) {
        onApplySite(workingSite, `Fixed ${count} dependency issues`, 'Dependency Map')
        setTrace({
          running: false,
          direction: 'idle',
          message: `Stopped after ${count} automatic fixes. Review remaining leaf issues.`,
          activePath: failPath,
          focusedId: failPath[failPath.length - 1],
          fixesApplied: count,
        })
        return
      }

      const leafId = failPath[failPath.length - 1]
      const leaf = compiled.nodeMap[leafId]
      const parentId = compiled.parentMap[leafId]
      if (leaf?.id === RESPONSIVE_LEAF_ID) {
        setTrace({running:false,direction:'idle',message:'Responsive layout requires a real browser check; no synthetic fix was applied.',activePath:failPath,focusedId:leafId,fixesApplied:count})
        if (count > 0) onApplySite(workingSite, `Fixed ${count} dependency issues; responsive check pending`, 'Dependency Map')
        onRecheckResponsive?.()
        return
      }
      if (leaf && requiresOwnerInput(leaf)) {
        setTrace({running:false,direction:'down',message:'Owner input required. No default or sample content applied.',activePath:failPath,focusedId:leafId,fixesApplied:count})
        setSelectedNodeId(leafId);setInspectorOpen(true)
        if(count>0)onApplySite(workingSite,`Fixed ${count} dependency issues; owner input pending`,'Dependency Map')
        return
      }
      if (!leaf || leaf.issues.length === 0 || leaf.accountRoute) {
        onApplySite(workingSite, `Fixed ${count} dependency issues`, 'Dependency Map')
        setTrace({
          running: false,
          direction: 'idle',
          message: leaf?.accountRoute
            ? `Action needed in ${leaf.label} — open the account page to resolve.`
            : 'Manual review needed on remaining node.',
          activePath: failPath,
          focusedId: leafId,
          fixesApplied: count,
        })
        return
      }

      if (parentId) setFocusId(parentId)
      setSelectedNodeId(leafId)
      const { site: nextSite, summary } = fixDependencyNode(workingSite, leaf)
      if(JSON.stringify(nextSite)===JSON.stringify(workingSite)){setTrace({running:false,direction:'down',message:'No verified repair was applied. Review this exact dependency.',activePath:failPath,focusedId:leafId,fixesApplied:count});setInspectorOpen(true);if(count>0)onApplySite(workingSite,`Fixed ${count} dependency issues; remaining leaf blocked`,'Dependency Map');return}
      setTrace({
        running: true,
        direction: 'up',
        message: `Fixed ${leaf.label} (${summary}). Re-compiling upward…`,
        activePath: failPath,
        focusedId: leafId,
        fixesApplied: count + 1,
      })

      timersRef.current.push(window.setTimeout(() => runAutoFixLoop(nextSite, count + 1), 460))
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
      message: 'Injected low-contrast leaf error on Hero Headline — click Check & Fix to watch the map trace down.',
      activePath: [],
      focusedId: null,
      fixesApplied: 0,
    })
  }

  const rootTone = statusTone(focusNode.status)
  const visibleChildren = focusNode.children
  const mapLayoutRef = useRef<HTMLDivElement>(null)

  return (
    <div data-dependency-map="true" className="os-fade-in relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-line bg-shell shadow-[0_12px_45px_#0007] [container-type:inline-size]">
      {/* Top toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line bg-panel px-3 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {onBackToSite && (
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md bg-white px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-white/90"
            >
              <ArrowLeft className="size-3" />
              <span>Back to site</span>
            </button>
          )}
          <GitBranch className="size-4 shrink-0 text-white" />
          <span className="text-xs font-semibold text-white">Dependency Map</span>
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            tree.errorCount > 0
              ? 'bg-red-500/15 text-red-300'
              : tree.warningCount > 0
                ? 'bg-amber-400/15 text-amber-200'
                : 'bg-emerald-400/15 text-emerald-200'
          }`}>
            <span className={`size-1.5 rounded-full ${
              tree.errorCount > 0 ? 'bg-red-400' : tree.warningCount > 0 ? 'bg-amber-400' : 'bg-emerald-400'
            }`} />
            {tree.errorCount > 0
              ? `${tree.errorCount} ${tree.errorCount === 1 ? 'error' : 'errors'}`
              : tree.warningCount > 0
                ? `${tree.warningCount} ${tree.warningCount === 1 ? 'warning' : 'warnings'}`
                : 'Static checks clear'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={trace.running}
            onClick={() => runCompileTrace(false)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-white px-3 text-[11px] font-semibold text-black hover:bg-white/90 disabled:opacity-50"
          >
            <Play className="size-3" />
            <span>{trace.running ? 'Compiling…' : 'Compile'}</span>
          </button>
          <button type="button" aria-controls="dependency-map-inspector" aria-expanded={inspectorOpen}
            onClick={() => setInspectorOpen(open => !open)}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-line bg-shell px-2.5 text-[11px] text-muted hover:text-white">
            {inspectorOpen ? 'Hide details' : 'Details'}
          </button>
          <details className="relative">
            <summary className="flex h-8 cursor-pointer list-none items-center gap-1 rounded-md border border-line bg-shell px-2.5 text-[11px] text-muted hover:text-white [&::-webkit-details-marker]:hidden">Advanced <ChevronRight className="size-3" /></summary>
            <div className="absolute right-0 top-full z-20 mt-1 w-44 space-y-1 rounded-lg border border-line bg-panel p-1 shadow-xl">
              <button type="button" disabled={trace.running} onClick={() => runCompileTrace(true)}
                className="flex w-full items-center gap-1.5 rounded-md px-2 py-2 text-left text-[11px] text-ink hover:bg-white/10 disabled:opacity-50">
                <Sparkles className="size-3" /> Check &amp; Fix
              </button>
              {tree.errorCount === 0 && tree.warningCount === 0 && (
                <button type="button" onClick={injectDemoCheckError} title="Introduce a test contrast error on Hero Headline"
                  className="flex w-full items-center gap-1.5 rounded-md px-2 py-2 text-left text-[11px] text-muted hover:bg-white/10">
                  <ShieldAlert className="size-3" /> Test Error
                </button>
              )}
            </div>
          </details>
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
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] transition-colors ${
                    isLast ? 'bg-white/[0.1] font-semibold text-white' : 'text-muted hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <StatusIcon status={crumb.status} className="size-3" />
                  <span>{crumb.label}</span>
                </button>
              </div>
            )
          })}
        </nav>
        {focusId !== 'site-root' && (
          <button
            type="button"
            onClick={() => {
              const parentId = tree.parentMap[focusId] || 'site-root'
              setFocusId(parentId)
              setSelectedNodeId(parentId)
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-muted transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <RotateCcw className="size-3" />
            <span>Up one level</span>
          </button>
        )}
      </div>

      {/* Live compiler trace banner */}
      {trace.message && (
        <div
          className={`flex shrink-0 items-center justify-between gap-2 border-b px-3 py-1.5 text-[11px] ${
            trace.direction === 'down'
              ? 'border-red-500/30 bg-red-500/10 text-red-200'
              : 'border-emerald-400/25 bg-emerald-400/10 text-emerald-200'
          }`}
        >
          <span role="status" aria-live="polite" className="min-w-0 break-words font-medium">{trace.message}</span>
          {!runtimeBlocked && trace.direction === 'down' && !trace.running && selectedNode.issues.length > 0 && (
            <button
              type="button"
              onClick={() => handleFixLeaf(selectedNode)}
              className="shrink-0 rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-black hover:bg-white/90"
            >
              Fix leaf
            </button>
          )}
        </div>
      )}

      {/* Main nested mindmap canvas + right inspector */}
      <div className={`grid min-h-0 min-w-0 flex-1 grid-cols-1 ${inspectorOpen ? 'grid-rows-[minmax(0,1fr)_minmax(0,auto)] @[760px]:grid-cols-[minmax(0,1fr)_240px] @[760px]:grid-rows-[minmax(0,1fr)]' : 'grid-rows-[minmax(0,1fr)]'}`}>
        {/* Mindmap hierarchy area */}
        <div key={focusId} className="os-fade-up relative min-h-0 min-w-0 overflow-auto p-3 @[760px]:p-4 [container-type:inline-size]">
          {/* Root of current dependency map */}
          <div ref={mapLayoutRef} className="relative isolate mx-auto flex w-full max-w-4xl flex-col items-center">
            <MindMapConnectors container={mapLayoutRef} layoutId={focusId + ':' + visibleChildren.map(child=>child.id).join('|')} traceIds={trace.activePath}/>
            <button
              type="button"
              data-map-root="true"
              onClick={() => inspectNode(focusNode)}
              className={`group relative z-10 flex w-full min-w-0 max-w-[280px] flex-col items-center rounded-xl border px-3 py-2 text-center transition-all ${rootTone.border} ${rootTone.bg} ${
                selectedNodeId === focusNode.id ? 'ring-2 ring-white/40' : 'hover:border-white/50'
              }`}
            >
              <div className="flex items-center gap-2">
                <StatusIcon status={focusNode.status} className="size-4" />
                <span className="text-[10px] font-bold tracking-wider text-muted uppercase">
                  {focusNode.kind} map
                </span>
              </div>
              <div className="mt-1 text-sm font-bold text-white">{focusNode.label}</div>
              <div className="mt-0.5 text-[11px] text-muted/80">{focusNode.sublabel}</div>
              <div className="mt-2 flex items-center gap-2 text-[10px]">
                <span className="rounded-full bg-black/35 px-2 py-0.5 text-emerald-300 tabular-nums">
                  {focusNode.children.filter(c => c.status === 'ok').length} ok
                </span>
                {focusNode.errorCount > 0 && (
                  <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-red-300 tabular-nums">
                    {focusNode.errorCount} err
                  </span>
                )}
                {focusNode.warningCount > 0 && (
                  <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-amber-200 tabular-nums">
                    {focusNode.warningCount} warn
                  </span>
                )}
              </div>
            </button>

            {/* A measured trunk and branches join parent and cards behind the interactive content. */}
            {visibleChildren.length > 0 && (
              <>
                <div className="relative z-10 mt-8 w-full max-w-4xl">
                  <div data-map-children="true" className="grid items-start grid-cols-1 gap-y-5 pl-6 @[580px]:grid-cols-2 @[580px]:gap-x-5 @[580px]:gap-y-7 @[580px]:pl-0">
                    {visibleChildren.map(child => {
                      const tone = statusTone(child.status)
                      const isSelected = selectedNodeId === child.id
                      const isOnTrace = trace.activePath.includes(child.id)
                      const hasSubMap = child.children.length > 0
                      return (
                        <div key={child.id} data-dep-card={child.id} className="relative flex min-w-0 flex-col">
                          <button
                            type="button"
                            data-map-child={child.id}
                            onClick={() => inspectNode(child)}
                            onDoubleClick={() => drillInto(child)}
                            className={`flex min-w-0 flex-col rounded-lg border p-2.5 text-left transition-all ${tone.border} ${
                              isSelected
                                ? 'bg-white/[0.09] ring-1 ring-white/45'
                                : 'bg-panel/90 hover:bg-panel hover:border-white/35'
                            } ${isOnTrace ? 'shadow-[0_0_24px_rgba(248,113,113,0.22)]' : ''}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-1.5">
                                <StatusIcon status={child.status} />
                                <span className="break-words text-xs font-semibold text-white">
                                  {child.label}
                                </span>
                              </div>
                              <span className="shrink-0 rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-muted uppercase">
                                {child.kind}
                              </span>
                            </div>
                            {(child.id.startsWith('leaf-hook-') || child.id.startsWith('leaf-view-')) && <span className="mt-1 self-start rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-200">Demo · not connected</span>}
                            <p className="mt-1 line-clamp-1 text-[11px] text-muted/75">
                              {child.sublabel}
                            </p>
                            {child.status !== 'ok' && (() => {
                              const reason = getFailureSummary(child)
                              if (!reason) return null
                              return (
                                <div
                                  className={`mt-2 rounded-lg border px-2 py-1.5 text-[10px] leading-snug ${
                                    child.status === 'error'
                                      ? 'border-red-500/35 bg-red-500/10 text-red-200'
                                      : 'border-amber-400/35 bg-amber-400/10 text-amber-100'
                                  }`}
                                >
                                  <span className="font-semibold">
                                    {child.status === 'error' ? 'Failing: ' : 'Warning: '}
                                  </span>
                                  <span>{reason}</span>
                                </div>
                              )
                            })()}

                            {/* Action row */}
                            <div className="mt-2.5 flex items-center justify-between gap-2 pt-1 text-[10px]">
                              {hasSubMap ? (
                                <span className="text-muted">{child.children.length} dependencies</span>
                              ) : (
                                <span className={tone.text}>
                                  {child.issues.length > 0
                                    ? `${child.issues.length} ${child.issues.length === 1 ? 'issue' : 'issues'}`
                                    : 'Static checks clear'}
                                </span>
                              )}

                            </div>
                          </button>
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            {hasSubMap && <button type="button" onClick={() => drillInto(child)} className="inline-flex items-center gap-1 rounded border border-line px-2 py-1 text-[10px]">Open sub-map <ChevronRight className="size-3"/></button>}
                            {!runtimeBlocked && child.issues.length > 0 && <button type="button" onClick={() => handleFixLeaf(child)} className="inline-flex items-center gap-1 rounded border border-line px-2 py-1 text-[10px]"><Wrench className="size-3"/>Fix</button>}
                          </div>
                          {!hasSubMap && <button type="button" onClick={() => inspectNode(child)} className="mt-1 self-start rounded border border-line px-2 py-1 text-[10px] text-muted hover:text-ink">Details</button>}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
          {focusId === 'site-root' && !runtimeBlocked && <div className="mx-auto mt-3 w-full max-w-4xl min-w-0">
            {elementGraph ? <GraphInventory graph={elementGraph} onStyleCommit={commitGraphStyle}/> : <p className="text-xs text-amber-300">Rendered parameter graph unavailable; no verification inferred.</p>}
          </div>}
        </div>

        {/* Selected node inspector panel */}
        {inspectorOpen && <aside id="dependency-map-inspector" aria-label="Dependency details" className="flex min-h-0 min-w-0 max-h-[36vh] flex-col overflow-auto border-t border-line bg-panel @[760px]:max-h-none @[760px]:border-t-0 @[760px]:border-l">
          <div className="border-b border-line px-3.5 py-2.5">
            <div className="flex items-center gap-1.5">
              <StatusIcon status={selectedNode.status} />
              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-white">{selectedNode.label}</span>
              <button type="button" aria-label="Close dependency details" onClick={() => setInspectorOpen(false)} className="shrink-0 rounded px-1 text-muted hover:text-white"><XCircle className="size-3.5" /></button>
            </div>
            <div className="mt-0.5 text-[10px] text-muted/75 uppercase tracking-wide">
              {selectedNode.kind} · {selectedNode.status === 'ok' ? 'Static checks clear' : statusTone(selectedNode.status).label}
            </div>
          </div>

          <div className="min-h-0 min-w-0 flex-1 space-y-2 overflow-y-auto p-2.5 text-[11px] [overflow-wrap:anywhere]">
            <div>
              <div className="text-[10px] font-semibold tracking-wider text-muted/70 uppercase">Summary</div>
              <p className="mt-1 leading-relaxed text-ink/90">{selectedNode.sublabel}</p>
              <p className="mt-1 leading-relaxed text-muted">{describeNodeRole(selectedNode)}</p>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <div className="rounded-lg border border-line bg-shell p-2 text-center">
                <div className="text-sm font-bold text-white tabular-nums">{selectedNode.children.length}</div>
                <div className="text-[9px] text-muted uppercase">Child</div>
              </div>
              <div className="rounded-lg border border-line bg-shell p-2 text-center">
                <div className={`text-sm font-bold tabular-nums ${selectedNode.errorCount > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                  {selectedNode.errorCount}
                </div>
                <div className="text-[9px] text-muted uppercase">Errors</div>
              </div>
              <div className="rounded-lg border border-line bg-shell p-2 text-center">
                <div className={`text-sm font-bold tabular-nums ${selectedNode.warningCount > 0 ? 'text-amber-300' : 'text-muted'}`}>
                  {selectedNode.warningCount}
                </div>
                <div className="text-[9px] text-muted uppercase">Warns</div>
              </div>
            </div>

            {selectedNode.issues.length > 0 ? (
              <div className="space-y-2">
                <div className="text-[10px] font-semibold tracking-wider text-muted/70 uppercase">
                  Direct issues
                </div>
                {selectedNode.issues.map(issue => (
                  <div
                    key={issue.id}
                    className={`rounded-lg border p-2.5 ${
                      issue.severity === 'error'
                        ? 'border-red-500/40 bg-red-500/10'
                        : 'border-amber-400/35 bg-amber-400/10'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide">
                      <span className={issue.severity === 'error' ? 'text-red-300' : 'text-amber-200'}>
                        {issue.code}
                      </span>
                    </div>
                    <p className="mt-1 leading-relaxed text-ink">{issue.message}</p>
                  </div>
                ))}
                {runtimeBlocked ? <p className="text-muted">Connect a qualified private Dojo runtime before attempting a repair.</p> : selectedNode.id === RESPONSIVE_LEAF_ID ? <button type="button" className="rounded-lg border border-line p-2 text-ink" onClick={onRecheckResponsive}>Recheck rendered layout</button> : generated ? onRestoreApprovedLeaf && (selectedNode.elementId==='about-body'||selectedNode.elementId==='footer-tagline') ? <button type="button" className="rounded-lg bg-white px-3 py-2 font-semibold text-black" onClick={()=>handleFixLeaf(selectedNode)}>Restore approved value</button> : <p className="text-amber-200">This graph leaf needs exact owner input or an independently verified repair. No sample values will be substituted.</p> : requiresOwnerInput(selectedNode) ? <p className="text-amber-200">Owner input required. Edit this exact element or provide the missing value; no sample values assumed.</p> : <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    disabled={Boolean(aiFixingNodeId)}
                    onClick={() => void handleAiFixLeaf(selectedNode)}
                    className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-white text-[11px] font-semibold text-black hover:bg-white/90 disabled:opacity-60"
                  >
                    {aiFixingNodeId === selectedNode.id ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="size-3.5" />
                    )}
                    <span>{aiFixingNodeId === selectedNode.id ? 'AI fixing…' : 'AI Fix Leaf'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(aiFixingNodeId)}
                    onClick={() => handleFixLeaf(selectedNode)}
                    className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-white text-[11px] font-semibold text-black hover:bg-white/90 disabled:opacity-60"
                  >
                    <Wrench className="size-3.5" />
                    <span>Quick fix</span>
                  </button>
                </div>}
              </div>
            ) : selectedNode.errorCount > 0 || selectedNode.warningCount > 0 ? (
              <div className="rounded-lg border border-amber-400/30 bg-amber-400/[0.08] p-2.5 text-amber-100">
                <p className="leading-relaxed">
                  Issue originates inside a lower-level dependency map. Open the sub-map or run <strong>Check &amp; Fix</strong> to locate the exact leaf.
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
              <div className="rounded-lg border border-emerald-400/25 bg-emerald-400/[0.07] p-2.5 text-emerald-200">
                Existing static dependency checks passed. Responsive layout and rendered behavior require separate evidence.
              </div>
            )}

            <GraphBinding node={selectedNode}/>
            {selectedNode.id==='leaf-brand-kit'&&<BrandKitSummary site={site} detail/>}
            {elementGraph && selectedNode.elementId && <GraphParameters graph={elementGraph} instances={findGraphInstances(elementGraph, selectedNode.elementId, selectedNode.pageId)} onStyleCommit={commitGraphStyle} />}
            <div className="space-y-1.5 pt-1">
              {selectedNode.children.length > 0 && selectedNode.id !== focusNode.id && (
                <button
                  type="button"
                  onClick={() => drillInto(selectedNode)}
                  className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-shell text-[11px] font-medium text-white hover:border-white/35"
                >
                  <Layers className="size-3.5" />
                  <span>Open sub-map</span>
                </button>
              )}
              {selectedNode.accountRoute && onOpenAccountView && (
                <button
                  type="button"
                  onClick={() => onOpenAccountView(selectedNode.accountRoute!)}
                  className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-white text-[11px] font-semibold text-black hover:bg-white/90"
                >
                  <ArrowUpRight className="size-3.5" />
                  <span>Open account page</span>
                </button>
              )}
              {selectedNode.elementId && (
                <button
                  type="button"
                  onClick={() => onInspectElement(selectedNode.elementId!, selectedNode.pageId)}
                  className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-shell text-[11px] font-medium text-muted hover:border-white/35 hover:text-white"
                >
                  <ArrowUpRight className="size-3.5" />
                  <span>Edit in preview</span>
                </button>
              )}
            </div>
          </div>

          <div className="border-t border-line px-3.5 py-2 text-[10px] text-muted/70 tabular-nums">
            {tree.okCount}/{tree.totalNodes} nodes green
          </div>
        </aside>}
      </div>
    </div>
  )
}
