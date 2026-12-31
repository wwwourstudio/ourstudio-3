import { useEffect, useState } from 'react'
import type { ElementGraph, ParameterInstance } from '../elementGraph'
import type { DepNode } from '../dependencyMap'
import { DOJO_RUNTIME_NODE_ID } from '../dojoCapabilities'
import { canEditDeclaredStyle, checkedCssValue, cssProperty, displayCssValue, parseCssDeclarations, type CssValue, type WritableCssKey } from '../graphParameterStyles'

export type GraphStyleCommit = (instance: ParameterInstance, key: WritableCssKey, value: string) => boolean|Promise<boolean>
export type GraphLeafValue={value:string;label:string;actionLabel:string;onCommit:(value:string)=>boolean|Promise<boolean>}
/** A single leaf editor for saved site values and source-backed component data. */
export function GraphLeafValueEditor({leaf}:{leaf:GraphLeafValue}){
 const [draft,setDraft]=useState(leaf.value),[pending,setPending]=useState(false),[error,setError]=useState('');useEffect(()=>{setDraft(leaf.value);setError('')},[leaf.value,leaf.label]);async function submit(event:React.FormEvent){event.preventDefault();if(pending||draft===leaf.value)return;setPending(true);setError('');try{if(!await leaf.onCommit(draft))setError('The leaf changed or the proposed value is not admitted. Nothing saved.')}catch{setError('Dojo could not admit the exact leaf change. Nothing saved.')}finally{setPending(false)}}
 return <form onSubmit={submit} className="min-w-0 space-y-1"><label className="block text-[10px] text-muted">{leaf.label}<input aria-label={leaf.label} value={draft} disabled={pending} onChange={e=>setDraft(e.target.value)} className="mt-1 w-full min-w-0 rounded border border-line bg-shell px-2 py-1.5 text-[11px] text-ink"/></label>{draft!==leaf.value&&<button type="submit" disabled={pending} className="min-h-8 rounded border border-line px-2 text-xs disabled:opacity-40">{pending?'Checking leaf…':leaf.actionLabel}</button>}{error&&<p role="alert" className="text-[10px] text-amber-200">{error}</p>}</form>
}
type ParameterMode = 'simple' | 'code'

function CodeRows({ rows }: { rows: CssValue[] }) {
  if (!rows.length) return <p className="text-[10px] text-muted">No declarations.</p>
  return <pre className="min-w-0 whitespace-pre-wrap break-words rounded border border-line bg-shell/70 p-2 text-[10px] leading-relaxed text-ink [overflow-wrap:anywhere]">{rows.map(row => `${row.property}: ${row.value};`).join('\n')}</pre>
}

function ReadOnlyRows({ rows }: { rows: CssValue[] }) {
  if (!rows.length) return <p className="text-[10px] text-muted">No declarations.</p>
  return <div className="space-y-2">{rows.map(row => <label key={row.property} className="block min-w-0 space-y-0.5">
    <span className="block break-words text-[10px] text-muted [overflow-wrap:anywhere]">{row.property}:</span>
    <input type="text" readOnly value={row.value} aria-label={row.property + ' · read only'} className="block min-w-0 w-full rounded border border-line bg-shell/70 px-2 py-1.5 text-[11px] text-ink/80" />
  </label>)}</div>
}

function StyleInput({ instance, styleKey, value, onCommit }: { instance: ParameterInstance; styleKey: WritableCssKey; value: string; onCommit: GraphStyleCommit }) {
  const property=cssProperty(styleKey)
  return <div data-writable-css={property}><GraphLeafValueEditor leaf={{value,label:property,actionLabel:'Save '+property,onCommit:async draft=>{const checked=checkedCssValue(styleKey,draft);return checked===null?false:await onCommit(instance,styleKey,checked)}}}/></div>
}

function InstanceStyles({ instance, graph, onStyleCommit }: { instance: ParameterInstance; graph: ElementGraph; onStyleCommit?: GraphStyleCommit }) {
  const [mode, setMode] = useState<ParameterMode>('simple')
  const declared = Object.entries(instance.declaredStyle).filter(([,value]) => typeof value === 'string')
  const rows = declared.map(([key,value]) => ({property:cssProperty(key),value:displayCssValue(value as string)}))
  const extra = Object.entries(instance.declaredStyle).filter(([,value]) => typeof value !== 'string')
  const rendered = parseCssDeclarations(instance.inlineCss)
  const renderRows = (values: CssValue[]) => mode === 'simple' ? <ReadOnlyRows rows={values}/> : <CodeRows rows={values}/>
  return <>
    <details className="rounded border border-line p-1.5"><summary className="cursor-pointer text-[10px] font-semibold">CSS &amp; layout</summary>
      <div role="group" aria-label="Parameter view" className="my-2 grid grid-cols-2 rounded-md border border-line bg-shell/60 p-0.5">
        {(['simple','code'] as const).map(choice => <button key={choice} type="button" aria-pressed={mode === choice} onClick={() => setMode(choice)} className={`min-h-9 rounded px-2 text-[11px] font-medium ${mode === choice ? 'bg-white/10 text-ink' : 'text-muted'}`}>{choice === 'simple' ? 'Simple' : 'Code'}</button>)}
      </div>
      <p className="mb-1 text-[10px] text-muted">Saved style settings · mapped element values only</p>
      {onStyleCommit && declared.some(([key]) => canEditDeclaredStyle(instance,key)) && <p className="mb-2 text-[10px] text-muted">Edits update this saved element ID wherever it appears. Other declarations are read-only.</p>}
      {mode === 'code' ? <CodeRows rows={rows}/> : declared.length ? <div className="space-y-2">{declared.map(([key,value]) =>
        onStyleCommit && canEditDeclaredStyle(instance,key) ? <StyleInput key={key} instance={instance} styleKey={key} value={value as string} onCommit={onStyleCommit}/> : <ReadOnlyRows key={key} rows={[{property:cssProperty(key),value:displayCssValue(value as string)}]}/>
      )}</div> : <p className="text-[10px] text-muted">No saved style overrides.</p>}
      {extra.length > 0 && <details className="mt-2"><summary className="cursor-pointer text-[10px] text-muted">Non-CSS saved settings (read only)</summary><Value value={Object.fromEntries(extra)}/></details>}
      <p className="mb-1 mt-3 text-[10px] text-muted"><span>Rendered inline CSS</span> · read only</p>{renderRows(rendered)}
    </details>
    <details className="rounded border border-line p-1.5"><summary className="cursor-pointer text-[10px] font-medium">Matching stylesheet declarations ({instance.ruleIds.length})</summary>
      {instance.ruleIds.map(id => {const rule = graph.rules[id]; return <div key={id} className="mt-2 border-t border-line pt-1"><Value value={rule.selector + (rule.condition ? ' @ ' + rule.condition : '')}/>{renderRows(parseCssDeclarations(rule.declarations))}</div>})}
      <p className="mt-1 text-[10px] text-muted">Declarations, not computed values. External fonts, pseudo-elements and interactive states require rendered verification.</p>
    </details>
  </>
}


function Value({ value }: { value: unknown }) {
  return <code className="block whitespace-pre-wrap break-all text-[10px] leading-relaxed text-ink/90">{typeof value === 'string' ? value || '—' : JSON.stringify(value, null, 2)}</code>
}

export function GraphParameters({ graph, instances, onStyleCommit }: { graph: ElementGraph; instances: ParameterInstance[]; onStyleCommit?: GraphStyleCommit }) {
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
        <InstanceStyles instance={instance} graph={graph} onStyleCommit={onStyleCommit}/>
        <details className="rounded border border-line p-1.5"><summary className="cursor-pointer text-[10px] font-semibold">References & dependencies</summary>{instance.sourceReferences.map(ref => <Value key={ref} value={ref}/>)}
        <Value value={(instance.parentId ? 'Parent ' + instance.parentId + '\n' : '') + instance.childIds.length + ' child instances'}/></details>
      </div>
    </details>)}
    </div>
  </details>
}

/** Separate, honest inventory includes every rendered DOM element, even those not in the legacy validator. */
export function GraphInventory({ graph, onStyleCommit }: { graph: ElementGraph; onStyleCommit?: GraphStyleCommit }) {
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
      {selected === id && <GraphParameters graph={graph} instances={[node]} onStyleCommit={onStyleCommit}/>}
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
