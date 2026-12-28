import { useState } from 'react'
import type { ElementGraph, ParameterInstance } from '../elementGraph'
import type { DepNode } from '../dependencyMap'
import { DOJO_RUNTIME_NODE_ID } from '../dojoCapabilities'

function Value({ value }: { value: unknown }) {
  return <code className="block whitespace-pre-wrap break-all text-[10px] leading-relaxed text-ink/90">{typeof value === 'string' ? value || '—' : JSON.stringify(value, null, 2)}</code>
}

export function GraphParameters({ graph, instances }: { graph: ElementGraph; instances: ParameterInstance[] }) {
  if (!instances.length) return <p className="text-[10px] text-muted">No rendered element linked to this structural check.</p>
  return <details data-parameter-disclosure="true" className="min-w-0 rounded border border-line bg-shell/60 p-1.5">
    <summary className="cursor-pointer text-[11px] font-medium text-muted">Parameters ({instances.length} {instances.length === 1 ? 'instance' : 'instances'})</summary>
    <div className="mt-2 space-y-2">
    {instances.map(instance => <details key={instance.id} data-graph-instance={instance.id} data-graph-recipe={instance.definitionId} className="min-w-0 rounded-lg border border-line bg-shell/60 p-2">
      <summary className="cursor-pointer text-[11px] font-medium text-ink">Parameters · {instance.elementId ?? graph.definitions[instance.definitionId].tag} · {instance.pageId}</summary>
      <div className="mt-2 space-y-2 min-w-0">
        <p className="text-[10px] text-muted">Saved site references · renderer declarations · browser layout not measured</p>
        <details className="rounded border border-line p-1.5"><summary className="cursor-pointer text-[10px] font-semibold">Reusable recipe</summary><Value value={instance.definitionId}/></details>
        <details className="rounded border border-line p-1.5"><summary className="cursor-pointer text-[10px] font-semibold">Content & attributes</summary><Value value={instance.directText}/><Value value={instance.attributes}/><Value value={instance.parameters}/></details>
        <details className="rounded border border-line p-1.5"><summary className="cursor-pointer text-[10px] font-semibold">CSS & layout</summary><p className="text-[10px] text-muted">Saved style settings</p><Value value={instance.declaredStyle}/><p className="text-[10px] text-muted">Rendered inline CSS</p><Value value={instance.inlineCss}/></details>
        <details className="rounded border border-line p-1.5"><summary className="cursor-pointer text-[10px] font-medium">Matching stylesheet declarations ({instance.ruleIds.length})</summary>
          {instance.ruleIds.map(id => {const rule = graph.rules[id]; return <div key={id} className="mt-2 border-t border-line pt-1"><Value value={rule.selector + (rule.condition ? ' @ ' + rule.condition : '')}/><Value value={rule.declarations}/></div>})}
          <p className="mt-1 text-[10px] text-muted">Declarations, not computed values. External fonts, pseudo-elements and interactive states require rendered verification.</p>
        </details>
        <details className="rounded border border-line p-1.5"><summary className="cursor-pointer text-[10px] font-semibold">References & dependencies</summary>{instance.sourceReferences.map(ref => <Value key={ref} value={ref}/>)}
        <Value value={(instance.parentId ? 'Parent ' + instance.parentId + '\n' : '') + instance.childIds.length + ' child instances'}/></details>
      </div>
    </details>)}
    </div>
  </details>
}

/** Separate, honest inventory includes every rendered DOM element, even those not in the legacy validator. */
export function GraphInventory({ graph }: { graph: ElementGraph }) {
  const [selected, setSelected] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  function branch(id: string, level = 0): React.ReactNode {
    const node = graph.instances[id]
    const open = expanded.has(id)
    const children = node.childIds.length
    return <div key={id} data-graph-tree-node={id} className="min-w-0 border-l border-line pl-2">
      <div className="flex min-w-0 flex-wrap items-center gap-1 py-1">
        {children > 0 && <button type="button" aria-label={(open ? 'Collapse ' : 'Expand ') + (node.elementId ?? graph.definitions[node.definitionId].tag)} aria-expanded={open} className="rounded border border-line px-1.5 text-xs" onClick={() => setExpanded(old => {const n = new Set(old); if (open) n.delete(id); else n.add(id); return n})}>{open ? '−' : '+'}</button>}
        <button type="button" className="min-w-0 break-all rounded px-1.5 py-1 text-left text-[11px] hover:bg-white/10" aria-pressed={selected === id} onClick={() => setSelected(selected === id ? null : id)}>{node.elementId ?? graph.definitions[node.definitionId].role}{level === 0 ? ' · ' + node.pageId : ''}</button>
        <span className="text-[9px] text-muted">{children} children</span>
      </div>
      {selected === id && <GraphParameters graph={graph} instances={[node]}/>}
      {open && node.childIds.map(child => branch(child, level + 1))}
    </div>
  }
  return <details data-graph-inventory="true" className="min-w-0 rounded-lg border border-line bg-panel p-3">
    <summary className="cursor-pointer break-words text-xs font-semibold">Rendered element graph · {Object.keys(graph.instances).length} instances / {Object.keys(graph.definitions).length} reusable definitions</summary>
    <p className="mt-2 text-[10px] text-muted">Saved site values are referenced once per version. Browser layout receipt not measured here. {graph.cssStatus === 'rules-unavailable' && 'Stylesheet declaration inspection unavailable.'}</p>
    {graph.unmatchedStyleKeys.length > 0 && <details className="mt-2"><summary className="cursor-pointer text-[10px] text-amber-200">{graph.unmatchedStyleKeys.length} stored style keys do not match current markup</summary><Value value={graph.unmatchedStyleKeys}/></details>}
    <div className="mt-2 space-y-1">{graph.roots.map(id => branch(id))}</div>
  </details>
}

/** Exact source-side operations only. This is a binding descriptor, not provider authorization. */
export function GraphBinding({ node }: { node: DepNode }) {
  const runtime = node.id === DOJO_RUNTIME_NODE_ID
  const hooks = node.id.startsWith('leaf-hook-') || node.id.startsWith('leaf-view-')
  const account = Boolean(node.accountRoute) || node.id.startsWith('leaf-account-')
  const fix = !runtime && !hooks && !account && Boolean(node.elementId)
  if (!runtime && !hooks && !account && !fix) return null
  return <details className="min-w-0 rounded border border-line p-2">
    <summary className="cursor-pointer text-[11px] font-semibold text-muted">Endpoint &amp; Dojo binding</summary>
    <div className="mt-2 space-y-1 text-[10px] text-muted [overflow-wrap:anywhere]">
      <p>Target leaf: {node.id}{node.pageId ? ' · page ' + node.pageId : ''}</p>
      {runtime || fix ? <>
        <p>Declared adapter: Axiom / Dojo. GET /api/ai/status {fix && '· POST /api/ai/fix-leaf'}</p>
        <p>{fix ? 'Required contract: exact node, page/element IDs, owned site revision and issue list; expected output: scoped patch + explanation.' : 'Required: qualified private runtime; informational compatibility status only.'}</p>
        <p>Permission: owner-scoped site edit and independently verified patch required; no provider credentials shown. Repair operation unavailable in this source.</p>
        <button type="button" disabled className="mt-1 rounded border border-line px-2 py-1 opacity-60">Attach Dojo — unavailable</button>
      </> : hooks ? <p>Demo · not connected. Logical capability: {node.label}. Local module behavior; no verified service endpoint or Dojo assignment established. Runtime evidence unavailable.</p> : <p>Logical adapter: Firebase Auth / project session. No published endpoint or Dojo binding claimed for this account leaf.</p>}
    </div>
  </details>
}
