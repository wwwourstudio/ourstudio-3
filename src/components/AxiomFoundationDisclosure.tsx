import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import {
  discoverAxiomFoundation,
  type AxiomFoundationStatus,
} from '../axiomFoundationClient'
import type { SiteDojoInstanceDescriptor } from '../siteDojoInstance'
import type { AxiomInstancePair } from '../axiomSiteInstance'
import { computeDeviceBudget, probeSyncDeviceSignals } from '../deviceCapabilityBudget'
import {
  buildCodropsCurriculumSummary,
  filterCodropsRecords,
  type CodropsCurriculumRecord,
  type CodropsRecordFilter,
} from '../codropsCurriculum'
import {
  runCodropsParallelHarness,
  type CodropsSplit,
  type DojoHandoffPayload,
  type ParallelHarnessProgress,
  type RejectionLedgerEntry,
} from '../codropsParallelHarness'
import { recommendedNeoConcurrency } from '../neoWorkerPool'
import type { ReceiptEnvelope } from '../receiptEnvelope'
import { getSharedRafScheduler } from '../rafScheduler'

export function AxiomFoundationDisclosure({
  active,
  instanceDescriptor,
  hostInstancePair,
  siteInstancePair,
  onReplayTour,
}: {
  active: boolean
  instanceDescriptor?: SiteDojoInstanceDescriptor | null
  hostInstancePair?: AxiomInstancePair | null
  siteInstancePair?: AxiomInstancePair | null
  onReplayTour?: () => void
}) {
  const [status, setStatus] = useState<AxiomFoundationStatus | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [stageFilter, setStageFilter] = useState<NonNullable<CodropsRecordFilter['stage']>>('all')
  const [hostFilter, setHostFilter] = useState<NonNullable<CodropsRecordFilter['hostGroup']>>('all')

  const maxConcurrency = recommendedNeoConcurrency()
  const [concurrency, setConcurrency] = useState(maxConcurrency)
  const [importedRecords, setImportedRecords] = useState<unknown[] | null>(null)
  const [importLabel, setImportLabel] = useState('')
  const [importError, setImportError] = useState('')
  const [running, setRunning] = useState(false)
  const [progressRows, setProgressRows] = useState<ParallelHarnessProgress[]>([])
  const [lastHandoff, setLastHandoff] = useState<ReceiptEnvelope<DojoHandoffPayload> | null>(null)
  const [ledger, setLedger] = useState<RejectionLedgerEntry[]>([])
  const [splitCounts, setSplitCounts] = useState<Record<CodropsSplit, number> | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    if (!active || loaded) return
    const controller = new AbortController()
    void discoverAxiomFoundation(controller.signal)
      .then(result => {
        if (controller.signal.aborted) return
        setStatus(result)
        setLoaded(true)
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoaded(true)
      })
    return () => controller.abort()
  }, [active, loaded])

  useEffect(() => () => abortRef.current?.abort(), [])

  if (!status) return null

  const pins = status.evidenceFrontier.pins
  const budget = computeDeviceBudget(probeSyncDeviceSignals())
  const rafStats = getSharedRafScheduler().getFrameStats()
  const codrops = buildCodropsCurriculumSummary()
  const activeRecords: CodropsCurriculumRecord[] = codrops.activePinnedLeaves.map((leaf, i) => ({
    cardId: leaf.id,
    pageShard: 1,
    title: i === 0 ? 'Organic Ink (MIT)' : 'Kinetic Type (MIT)',
    creator: i === 0 ? 'propagande-studio' : 'johnpolacek',
    tutorialUrl: leaf.reference,
    codeUrl: leaf.reference,
    codeHostClass: 'github',
    licenseStatus: 'mit-pinned',
    stage: 'runtime-blocked',
    prerequisiteIds: [],
    attemptNumber: 1,
    instanceId: `preview-${i + 1}`,
    heldOutCheckDigest: leaf.sourceDigest,
    evidenceNote: 'Active MIT-pinned local visual preview; canonical Neo execution blocked.',
  }))
  const filteredRecords = filterCodropsRecords(activeRecords, { stage: stageFilter, hostGroup: hostFilter }, false)

  const handleManifestFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImportError('')
    void file.text().then(text => {
      try {
        const parsed = JSON.parse(text) as unknown
        const records = Array.isArray(parsed)
          ? parsed
          : parsed && typeof parsed === 'object' && Array.isArray((parsed as { records?: unknown }).records)
            ? (parsed as { records: unknown[] }).records
            : null
        if (!records || !records.length) {
          setImportError('Manifest JSON must be an array of records or an object with a non-empty records array.')
          return
        }
        setImportedRecords(records)
        setImportLabel(`${file.name} (${records.length} record${records.length === 1 ? '' : 's'})`)
      } catch {
        setImportError('Could not parse manifest JSON file.')
      }
    }).catch(() => setImportError('Could not read manifest file.'))
  }

  const runBatch = async () => {
    if (running) return
    const source = importedRecords ?? activeRecords
    const controller = new AbortController()
    abortRef.current = controller
    setRunning(true)
    setImportError('')
    setProgressRows([])
    try {
      const result = await runCodropsParallelHarness(source, {
        scope: siteInstancePair ? `${siteInstancePair.ownerScope}/${siteInstancePair.subjectId}` : 'guest/ourstudio',
        runtimeQualified: false,
        concurrency,
        signal: controller.signal,
        onProgress: row => {
          setProgressRows(prev => {
            const idx = prev.findIndex(item => item.instanceId === row.instanceId)
            if (idx >= 0) return prev.map((item, i) => (i === idx ? row : item))
            return [...prev, row].slice(-32)
          })
        },
      })
      setLastHandoff(result.handoff)
      setSplitCounts(result.splitCounts)
      setLedger(prev => [...result.rejections, ...prev].slice(0, 120))
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Parallel Neo batch failed.')
    } finally {
      abortRef.current = null
      setRunning(false)
    }
  }

  const exportHandoff = () => {
    if (!lastHandoff) return
    const blob = new Blob([JSON.stringify(lastHandoff, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `codrops-dojo-handoff-${lastHandoff.envelopeDigest.slice(0, 10)}.json`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <details className="border-t border-line/60 bg-shell/80 px-3 py-1.5 text-[11px] text-muted sm:px-4">
      <summary className="cursor-pointer select-none font-medium text-ink/90 hover:text-white">
        Axiom foundation · {status.evidenceFrontier.enabled ? 'Pins verified' : 'Pins unverified'} · Execution: none
      </summary>
      <div className="mt-2 grid gap-1.5 pb-1 text-[11px] leading-relaxed sm:grid-cols-2">
        <div>
          <span className="text-muted">Source pin: </span>
          <code className="text-ink/90">{status.axiomSourcePin.slice(0, 12)}</code>
        </div>
        <div>
          <span className="text-muted">Evidence pins: </span>
          <span className="text-ink/90">
            plan {pins.planBlobOk ? 'ok' : 'no'} · evidence {pins.evidenceBlobOk && pins.evidenceShaOk ? 'ok' : 'no'} · templates {pins.templateShaOk ? 'ok' : 'no'}
          </span>
        </div>
        <div>
          <span className="text-muted">Frontier optimizer: </span>
          <span className="text-ink/90">
            exact ≤{status.frontierOptimizer.limits.exactUnfinished} / greedy ≤{status.frontierOptimizer.limits.nodes}
          </span>
        </div>
        <div>
          <span className="text-muted">Instance binding: </span>
          <span className="text-ink/90">
            {instanceDescriptor
              ? `${instanceDescriptor.instanceState} (${instanceDescriptor.bindingDigest.slice(0, 12)})`
              : `${status.instanceDescriptor.instanceState} · ${status.instanceDescriptor.runtime}`}
          </span>
        </div>
        <div>
          <span className="text-muted">OurStudio host pair: </span>
          <code className="text-ink/90">
            {hostInstancePair ? `${hostInstancePair.dojoInstanceId} / ${hostInstancePair.neoInstanceId}` : 'pending'}
          </code>
        </div>
        <div>
          <span className="text-muted">Active site pair (1:1): </span>
          <code className="text-ink/90">
            {siteInstancePair ? `${siteInstancePair.dojoInstanceId} / ${siteInstancePair.neoInstanceId}` : 'pending'}
          </code>
        </div>
        <div>
          <span className="text-muted">Learned chat → graph: </span>
          <span className="text-ink/90">Unavailable</span>
        </div>
        <div>
          <span className="text-muted">WASM / WebGPU bundle: </span>
          <span className="text-ink/90">Not installed</span>
        </div>
        <div className="sm:col-span-2">
          <span className="text-muted">Geometric raster experiment: </span>
          <span className="text-ink/90">
            {status.imageExperiment.enabled ? 'Opt-in enabled' : 'Off'} (weights {status.imageExperiment.weightsVerified ? 'verified' : 'unverified'}, non-photorealistic)
          </span>
        </div>
        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
          <span>
            <span className="text-muted">Device budget: </span>
            <span className="text-ink/90">
              {budget.tier} · max {budget.maxWorkers} worker{budget.maxWorkers === 1 ? '' : 's'} · WebGPU {budget.allowWebGpu ? 'confirmed' : 'unconfirmed'}
              {rafStats ? ` · frame avg ${rafStats.avgMs}ms (p95 ${rafStats.p95Ms}ms)` : ''}
            </span>
          </span>
          {onReplayTour && (
            <button
              type="button"
              onClick={onReplayTour}
              className="rounded border border-line/70 px-2 py-0.5 text-[10.5px] text-white/85 hover:bg-white/10 hover:text-white"
            >
              Replay tour
            </button>
          )}
        </div>
        <div className="sm:col-span-2">
          <details className="rounded border border-line/50 bg-black/20 px-2 py-1">
            <summary className="cursor-pointer select-none text-ink/90 hover:text-white">
              Codrops curriculum &amp; metadata graph harness · {codrops.activePinnedLeaves.length} MIT-pinned previews · Rights-gated
            </summary>
            <div className="mt-1.5 grid gap-1.5 text-[10.5px] leading-relaxed sm:grid-cols-2">
              <div>
                <span className="text-muted">Archive: </span>
                <span className="text-ink/90">
                  {codrops.archive.tutorialLinkedCards} records · {codrops.archive.pages} logical shards ({codrops.archive.distinctTutorialUrls} URLs, {codrops.archive.githubTutorialLinks} GitHub) · {codrops.archive.archiveInstalled ? 'installed' : 'awaiting upload'}
                </span>
              </div>
              <div>
                <span className="text-muted">Archive SHA: </span>
                <code className="text-ink/90">{codrops.archive.archiveZipSha256.slice(0, 12)}…</code>
              </div>
              <div>
                <span className="text-muted">v2 catalog: </span>
                <span className="text-ink/90">
                  {codrops.v2Catalog.records} records / {codrops.v2Catalog.nodes} nodes ({codrops.v2Catalog.scopedCpuKernels} CPU kernels, {codrops.v2Catalog.referenceOnlyRecords} ref-only) · <code className="text-ink/90">{codrops.v2Catalog.sha256.slice(0, 12)}…</code>
                </span>
              </div>
              <div>
                <span className="text-muted">Companion recipes: </span>
                <span className="text-ink/90">
                  Hero Scroll Reveal · Paper Peel Reveal ({codrops.companionOnlyRecipes.length} CLI-only)
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-muted">Execution rule: </span>
                <span className="text-ink/90">Metadata graph checks only, not tutorial execution. Reviewed kernels run separately through explicitly paired local Dojo. Unverified licenses remain reference-only.</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 rounded border border-line/40 bg-black/30 p-2 sm:col-span-2">
                <label className="cursor-pointer rounded border border-line/70 px-2 py-1 text-[10.5px] text-white/85 hover:bg-white/10">
                  Import manifest JSON
                  <input type="file" accept=".json,application/json" className="sr-only" onChange={handleManifestFile} />
                </label>
                <label className="flex items-center gap-1 text-[10.5px] text-muted">
                  Concurrency
                  <select
                    aria-label="Parallel Neo concurrency"
                    value={concurrency}
                    onChange={e => setConcurrency(Number(e.target.value))}
                    className="rounded border border-line/60 bg-black px-1.5 py-0.5 text-[10.5px] text-ink outline-none"
                  >
                    {[1, 2, 3, 4].filter(n => n <= Math.max(1, maxConcurrency)).map(n => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  disabled={running}
                  onClick={() => void runBatch()}
                  className="rounded bg-white px-2.5 py-1 text-[10.5px] font-semibold text-black hover:bg-white/90 disabled:opacity-45"
                >
                  {running ? 'Checking…' : 'Check manifest graphs'}
                </button>
                {running && (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="rounded border border-line px-2 py-1 text-[10.5px] text-white hover:bg-white/10"
                  >
                    Cancel
                  </button>
                )}
                {lastHandoff && (
                  <button
                    type="button"
                    onClick={exportHandoff}
                    className="rounded border border-line/70 px-2 py-1 text-[10.5px] text-white/85 hover:bg-white/10"
                  >
                    Export Dojo handoff
                  </button>
                )}
                <span className="ml-auto text-[10px] text-muted">
                  {importLabel || `Using ${activeRecords.length} MIT-pinned preview records`}
                </span>
              </div>
              {importError && <p role="alert" className="text-[10.5px] text-red-300 sm:col-span-2">{importError}</p>}
              {lastHandoff && (
                <div className="grid gap-1 rounded border border-line/40 bg-black/30 p-2 text-[10.5px] sm:col-span-2 sm:grid-cols-3">
                  <div>Accepted: <span className="text-white">{lastHandoff.payload.acceptedCount}</span> · Blocked: <span className="text-amber-200">{lastHandoff.payload.rightsBlockedCount}</span></div>
                  <div>Rejected: <span className="text-red-300">{lastHandoff.payload.rejectedCount}</span> · Neg. control: <span className="text-white">{lastHandoff.payload.negativeControlSummary.passed}/{lastHandoff.payload.negativeControlSummary.tested}</span></div>
                  <div>Splits: <span className="text-white">{splitCounts?.train ?? 0} train / {splitCounts?.test ?? 0} test / {splitCounts?.['held-out'] ?? 0} held-out</span></div>
                </div>
              )}
              {progressRows.length > 0 && (
                <div className="max-h-28 space-y-1 overflow-y-auto sm:col-span-2">
                  {progressRows.map(row => (
                    <div key={row.instanceId} className="flex items-center justify-between gap-2 rounded border border-line/30 bg-black/30 px-2 py-1 text-[10px]">
                      <span className="truncate text-ink/90">{row.cardId} <code className="text-muted">({row.instanceId})</code></span>
                      <span className={row.status === 'graph-ready' ? 'text-emerald-300' : row.status === 'rights-blocked' ? 'text-amber-200' : row.status === 'rejected' ? 'text-red-300' : 'text-muted'}>
                        {row.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {ledger.length > 0 && (
                <details className="sm:col-span-2">
                  <summary className="cursor-pointer text-[10px] text-amber-200">Rejection ledger ({ledger.length})</summary>
                  <ul className="mt-1 max-h-24 space-y-1 overflow-y-auto text-[10px] text-muted">
                    {ledger.slice(0, 20).map((entry, idx) => (
                      <li key={`${entry.instanceId}-${idx}`} className="truncate">
                        [{entry.stage}] {entry.cardId}: {entry.reason}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              <div className="flex flex-wrap items-center gap-1.5 pt-1 sm:col-span-2">
                <select
                  aria-label="Filter curriculum by stage"
                  value={stageFilter}
                  onChange={e => setStageFilter(e.target.value as NonNullable<CodropsRecordFilter['stage']>)}
                  className="rounded border border-line/60 bg-black px-1.5 py-0.5 text-[10.5px] text-ink outline-none"
                >
                  <option value="all">All stages</option>
                  <option value="reference-only">Reference only</option>
                  <option value="rights-approved">Rights approved</option>
                  <option value="runtime-blocked">Runtime blocked</option>
                  <option value="verified">Verified</option>
                </select>
                <select
                  aria-label="Filter curriculum by source host"
                  value={hostFilter}
                  onChange={e => setHostFilter(e.target.value as NonNullable<CodropsRecordFilter['hostGroup']>)}
                  className="rounded border border-line/60 bg-black px-1.5 py-0.5 text-[10.5px] text-ink outline-none"
                >
                  <option value="all">All sources</option>
                  <option value="github">GitHub</option>
                  <option value="codepen-other">CodePen / Webflow / Download</option>
                  <option value="flagged-missing">Flagged / Unavailable</option>
                </select>
                <span className="text-muted">{filteredRecords.length} pinned item{filteredRecords.length === 1 ? '' : 's'} shown</span>
              </div>
              {filteredRecords.map(({ record, lockReason }) => (
                <div key={record.cardId} className="rounded border border-line/40 bg-black/30 px-2 py-1 sm:col-span-2">
                  <div className="font-medium text-ink/90">{record.title}</div>
                  <div className="text-[10px] text-muted">{lockReason ?? 'Cleared'}</div>
                </div>
              ))}
            </div>
          </details>
        </div>
      </div>
    </details>
  )
}
