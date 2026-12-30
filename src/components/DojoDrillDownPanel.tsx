import { useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import {
  applyAiPatch,
  requestAiLeafFix,
  requestDojoDrillDown,
  requestDojoForecast,
  type DojoDrillDownResponse,
  type DojoForecastResponse,
} from '../aiClient'
import type { Site } from '../builderData'
import type { DepNode } from '../dependencyMap'
import { createSiteDojoInstance } from '../siteDojoInstance'

type Props = {
  site: Site
  node: DepNode
  onApplySite: (nextSite: Site, label: string, source?: string, depNodeId?: string) => void
  onLog?: (level: 'error' | 'warning' | 'info', message: string, nodeId?: string) => void
}

/** Compact monochrome Tri-Layer JEPA drill-down, blast-radius forecast,
 * monotone decomposition trace, and one-click verified leaf fix inside the Map inspector. */
export function DojoDrillDownPanel({ site, node, onApplySite, onLog }: Props) {
  const siteInstance = createSiteDojoInstance(site)
  const [drill, setDrill] = useState<DojoDrillDownResponse | null>(null)
  const [forecast, setForecast] = useState<DojoForecastResponse | null>(null)
  const [busy, setBusy] = useState<null | 'drill' | 'forecast' | 'fix'>(null)
  const [error, setError] = useState('')
  const [fixReceipt, setFixReceipt] = useState<string>('')

  useEffect(() => {
    setDrill(null)
    setForecast(null)
    setError('')
    setFixReceipt('')
  }, [node.id])

  async function runDrill() {
    setBusy('drill')
    setError('')
    try {
      const res = await requestDojoDrillDown({
        site,
        nodeId: node.elementId || node.id,
        activePageId: node.pageId || site.activePageId,
      })
      setDrill(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Drill-down unavailable.')
    } finally {
      setBusy(null)
    }
  }

  async function runForecast() {
    setBusy('forecast')
    setError('')
    try {
      const res = await requestDojoForecast({
        site,
        targetNodeId: node.id,
        activePageId: node.pageId || site.activePageId,
      })
      setForecast(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Forecast unavailable.')
    } finally {
      setBusy(null)
    }
  }

  async function runLeafFix() {
    setBusy('fix')
    setError('')
    try {
      const res = await requestAiLeafFix({
        site,
        node: {
          id: node.id,
          label: node.label,
          kind: node.kind,
          elementId: node.elementId,
          pageId: node.pageId,
        },
        issues: node.issues.map(i => ({ code: i.code, severity: i.severity, message: i.message })),
      })
      const nextSite = applyAiPatch(site, res.patch)
      onApplySite(nextSite, `AI fix: ${node.label}`, 'axiom-dojo-fix-leaf', node.id)
      const digest = res.dojoReceipt?.digest ?? ''
      setFixReceipt(digest)
      onLog?.('info', res.explanation, node.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI leaf fix unavailable.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <details
      open={node.issues.length > 0 || Boolean(drill) || Boolean(forecast)}
      data-dojo-drilldown="true"
      className="group min-w-0 rounded-md border border-line bg-shell/50"
    >
      <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-1 rounded-md px-2 text-[11px] font-medium text-white/85 [&::-webkit-details-marker]:hidden">
        <span>Graph drill-down &amp; forecast</span>
        <ChevronRight aria-hidden="true" className="size-3 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" />
      </summary>
      <div className="space-y-2 px-2 pb-2 pt-1 text-[10px] text-muted">
        <div className="rounded border border-line bg-panel/50 px-2 py-1 font-mono text-[9.5px] text-white/70">
          Site copy: {siteInstance.dojoId} · {siteInstance.baseNeoId}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void runDrill()}
            className="min-h-7 rounded-md border border-line bg-panel px-2 text-[10.5px] font-medium text-white/85 hover:border-white/35 hover:text-white disabled:opacity-45"
          >
            {busy === 'drill' ? 'Tracing…' : 'Trace graph'}
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void runForecast()}
            className="min-h-7 rounded-md border border-line bg-panel px-2 text-[10.5px] font-medium text-white/85 hover:border-white/35 hover:text-white disabled:opacity-45"
          >
            {busy === 'forecast' ? 'Simulating…' : 'What-if forecast'}
          </button>
          {node.issues.length > 0 && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void runLeafFix()}
              className="min-h-7 rounded-md bg-white px-2 text-[10.5px] font-semibold text-black hover:bg-white/90 disabled:opacity-45"
            >
              {busy === 'fix' ? 'Fixing…' : 'AI fix leaf'}
            </button>
          )}
        </div>

        {error && <p role="alert" className="text-red-300">{error}</p>}
        {fixReceipt && (
          <p className="font-mono text-white/75">Verified leaf fix receipt: {fixReceipt.slice(0, 12)}</p>
        )}

        {forecast && (
          <div className="space-y-1 rounded-md border border-line bg-panel/70 p-2 tabular-nums">
            <div className="flex items-center justify-between gap-2 text-white/85">
              <span className="font-medium">Counterfactual fork</span>
              <code className="text-[9.5px] text-white/65">{forecast.forkId.slice(-8)}</code>
            </div>
            <p className="leading-snug text-white/75">{forecast.summary}</p>
            <div>
              Rebuilt: {forecast.metrics.rebuilt} · Cache hit: {forecast.metrics.cacheHit} · Mode: {forecast.metrics.lookaheadMode}
            </div>
            {forecast.vetoes.length > 0 && (
              <p className="text-amber-200">{forecast.vetoes[0].reason}</p>
            )}
          </div>
        )}

        {drill && (
          <div className="space-y-1.5 rounded-md border border-line bg-panel/70 p-2 tabular-nums">
            <div className="flex items-center justify-between gap-2 text-white/85">
              <span className="font-medium">Tri-layer path</span>
              <code className="text-[9.5px] text-white/60">rcpt {drill.dojoReceipt.digest.slice(0, 8)}</code>
            </div>
            <div className="break-words text-white/70">{drill.layerPath.join(' → ')}</div>
            <div className="grid grid-cols-2 gap-1 pt-0.5">
              <div>Upstream: <span className="text-white/85">{drill.upstreamPrerequisites.length}</span></div>
              <div>Blast radius: <span className="text-white/85">{drill.downstreamBlastRadius.length}</span></div>
              <div>CSS rules: <span className="text-white/85">{drill.elementBindings.matchedRuleCount}</span></div>
              <div>Lookahead: <span className="text-white/85">{drill.predictedMetrics.lookaheadMode}</span></div>
            </div>
            {drill.elementBindings.unmatchedStyleKeys.length > 0 && (
              <div className="text-amber-200">
                Unmatched style keys: {drill.elementBindings.unmatchedStyleKeys.join(', ')}
              </div>
            )}
            {drill.heldContradictions.length > 0 && (
              <div className="text-red-300">
                Quarantined contradiction(s): {drill.heldContradictions.map(c => c.fact).join(', ')}
              </div>
            )}
            {drill.decomposition && (
              <div className="rounded border border-amber-400/25 bg-black/25 p-1.5 text-amber-100">
                <div className="font-medium">Recursive split (rev {drill.decomposition.parentRevision} → {drill.decomposition.childRevision})</div>
                <div>Children: {drill.decomposition.children.join(', ')}</div>
                <div className="text-white/65">Passing siblings preserved: {drill.decomposition.siblingNodesPreserved ? 'yes' : 'no'}</div>
              </div>
            )}
          </div>
        )}
      </div>
    </details>
  )
}
