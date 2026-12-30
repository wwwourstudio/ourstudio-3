/** Bounded parallel Neo instance harness for rights-cleared Codrops records.
 * Reconstructs structural dependency graphs and structured engineering notes per
 * card attempt inside isolated slots, applies a deterministic train/test/held-out
 * split and negative controls, preserves an append-only rejection ledger, and
 * emits a tamper-evident Dojo handoff receipt. Never scrapes live sites and never
 * reproduces copyrighted tutorial bodies, media, or unlicensed source code. */

import {
  canExecuteCodropsRecord,
  evaluateCodropsBatch,
  type CodropsCurriculumRecord,
} from './codropsCurriculum'
import { verifyDag } from './dagKernel'
import { runParallelNeoPool, recommendedNeoConcurrency } from './neoWorkerPool'
import { createReceiptEnvelope, type ReceiptEnvelope } from './receiptEnvelope'
import { sha256 } from './releaseProtocol'

export type CodropsSplit = 'train' | 'test' | 'held-out'

export type ReconstructedGraphNode = Readonly<{
  id: string
  role: 'metadata' | 'rights-gate' | 'prerequisite' | 'structure' | 'verification'
  deps: readonly string[]
}>

export type NeoReconstructionNote = Readonly<{
  cardId: string
  instanceId: string
  split: CodropsSplit
  graphNodes: readonly ReconstructedGraphNode[]
  criticalPathUnits: number
  notes: readonly string[]
  negativeControlPassed: boolean
  graphDigest: string
}>

export type RejectionLedgerEntry = Readonly<{
  cardId: string
  instanceId: string
  stage: 'validation' | 'rights-gate' | 'dag-cycle' | 'negative-control' | 'runtime' | 'cancelled'
  reason: string
  recordedAt: string
}>

export type DojoHandoffPayload = Readonly<{
  policy: 'ourstudio.codrops-parallel-neo.v1'
  runtimeQualified: boolean
  concurrency: number
  peakActiveInstances: number
  totalSubmitted: number
  acceptedCount: number
  rejectedCount: number
  cancelledCount: number
  rightsBlockedCount: number
  splitCounts: Readonly<Record<CodropsSplit, number>>
  notes: readonly NeoReconstructionNote[]
  rejections: readonly RejectionLedgerEntry[]
  negativeControlSummary: Readonly<{ tested: number; passed: number; failed: number }>
}>

export type ParallelHarnessProgress = {
  instanceId: string
  cardId: string
  status: 'queued' | 'instancing' | 'graph-ready' | 'rejected' | 'rights-blocked' | 'cancelled'
  slot?: number
  completed: number
  total: number
  reason?: string
}

/** Deterministic split assignment using SHA-256 of `cardId` so held-out sets never drift. */
export async function assignDeterministicSplit(cardId: string): Promise<CodropsSplit> {
  const digest = await sha256(`codrops-split-v1:${cardId}`)
  const bucket = parseInt(digest.slice(0, 8), 16) % 10
  if (bucket < 7) return 'train'
  if (bucket < 9) return 'test'
  return 'held-out'
}

/** Builds a pure structural dependency graph (no copyrighted code or prose) from
 * a rights-cleared metadata record and validates it with the shared DAG kernel. */
export function buildStructuralGraph(record: CodropsCurriculumRecord): {
  nodes: ReconstructedGraphNode[]
  criticalPathUnits: number
  ok: boolean
  reason?: string
} {
  const prereqNodes: ReconstructedGraphNode[] = record.prerequisiteIds.map((prereqId, idx) => ({
    id: `prereq:${prereqId}:${idx}`,
    role: 'prerequisite',
    deps: ['meta'],
  }))
  const prereqIds = prereqNodes.map(n => n.id)
  const nodes: ReconstructedGraphNode[] = [
    { id: 'meta', role: 'metadata', deps: [] },
    { id: 'rights', role: 'rights-gate', deps: ['meta'] },
    ...prereqNodes,
    { id: 'structure', role: 'structure', deps: ['rights', ...prereqIds] },
    { id: 'verify', role: 'verification', deps: ['structure'] },
  ]
  const dag = verifyDag(nodes)
  if (!dag.ok) {
    return {
      nodes,
      criticalPathUnits: 0,
      ok: false,
      reason: 'Reconstructed tutorial dependency graph failed DAG acyclicity check.',
    }
  }
  return { nodes, criticalPathUnits: dag.criticalPathUnits, ok: true }
}

/** Runs a negative control asserting that a deliberately cyclic dependency graph
 * is always rejected by the shared verifier (guards against silent rubber-stamping). */
function runNegativeControl(): boolean {
  const cyclic = verifyDag([
    { id: 'a', deps: ['b'] },
    { id: 'b', deps: ['a'] },
  ])
  return !cyclic.ok && cyclic.cycles.length > 0
}

export async function runCodropsParallelHarness(
  rawRecords: readonly unknown[],
  options: {
    scope: string
    runtimeQualified: boolean
    concurrency?: number
    deadlineMs?: number
    signal?: AbortSignal
    onProgress?: (progress: ParallelHarnessProgress) => void
  },
): Promise<{
  handoff: ReceiptEnvelope<DojoHandoffPayload>
  notes: NeoReconstructionNote[]
  rejections: RejectionLedgerEntry[]
  splitCounts: Record<CodropsSplit, number>
  concurrency: number
  peakActive: number
}> {
  const nowIso = () => new Date().toISOString()
  const rejections: RejectionLedgerEntry[] = []
  const notes: NeoReconstructionNote[] = []
  const splitCounts: Record<CodropsSplit, number> = { train: 0, test: 0, 'held-out': 0 }
  let rightsBlockedCount = 0

  const batch = evaluateCodropsBatch(rawRecords)
  for (const err of batch.errors) {
    rejections.push({
      cardId: 'batch-validation',
      instanceId: `validation-${rejections.length + 1}`,
      stage: batch.cycles.length > 0 && /cycle/i.test(err) ? 'dag-cycle' : 'validation',
      reason: err,
      recordedAt: nowIso(),
    })
  }

  const eligible: CodropsCurriculumRecord[] = []
  for (const record of batch.records) {
    const gate = canExecuteCodropsRecord(record, options.runtimeQualified)
    if (!gate.allowed) {
      rightsBlockedCount += 1
      rejections.push({
        cardId: record.cardId,
        instanceId: record.instanceId,
        stage: 'rights-gate',
        reason: gate.reason,
        recordedAt: nowIso(),
      })
      options.onProgress?.({
        instanceId: record.instanceId,
        cardId: record.cardId,
        status: 'rights-blocked',
        completed: rejections.length,
        total: batch.records.length,
        reason: gate.reason,
      })
      continue
    }
    eligible.push(record)
  }

  const cycleCardIds = new Set(batch.cycles.flat())
  const filteredEligible = eligible.filter(record => {
    if (cycleCardIds.has(record.cardId)) {
      rejections.push({
        cardId: record.cardId,
        instanceId: record.instanceId,
        stage: 'dag-cycle',
        reason: 'Card participates in a prerequisite cycle and was excluded from instancing.',
        recordedAt: nowIso(),
      })
      return false
    }
    return true
  })

  const poolResult = await runParallelNeoPool(
    filteredEligible.map(record => ({ instanceId: record.instanceId, input: record })),
    {
      concurrency: options.concurrency ?? recommendedNeoConcurrency(),
      deadlineMs: options.deadlineMs ?? 10_000,
      signal: options.signal,
      onStart: (instanceId, slot) => {
        const rec = filteredEligible.find(r => r.instanceId === instanceId)
        if (!rec) return
        options.onProgress?.({
          instanceId,
          cardId: rec.cardId,
          status: 'instancing',
          slot,
          completed: notes.length,
          total: filteredEligible.length,
        })
      },
      runInstance: async (item, { signal }) => {
        if (signal.aborted) throw new Error('Instance cancelled.')
        const record = item.input
        const split = await assignDeterministicSplit(record.cardId)
        const graph = buildStructuralGraph(record)
        if (!graph.ok) {
          throw new Error(graph.reason ?? 'Dependency graph check failed.')
        }
        const negativeControlPassed = runNegativeControl()
        if (!negativeControlPassed) {
          throw new Error('Negative control failed: cyclic graph was not rejected.')
        }
        const graphDigest = await sha256(
          JSON.stringify({
            cardId: record.cardId,
            instanceId: record.instanceId,
            nodes: graph.nodes,
            license: record.licenseStatus,
          }),
        )
        const structuredNotes = Object.freeze([
          `Source class: ${record.codeHostClass} · License: ${record.licenseStatus}.`,
          `Structural graph verified: ${graph.nodes.length} nodes, critical path ${graph.criticalPathUnits}.`,
          `Prerequisites linked: ${record.prerequisiteIds.length}. Split assignment: ${split}.`,
          'Metadata-only reconstruction; no third-party media, fonts, or prose copied.',
          ...(record.evidenceNote ? [`Evidence note: ${record.evidenceNote}`] : []),
        ])
        return Object.freeze({
          cardId: record.cardId,
          instanceId: record.instanceId,
          split,
          graphNodes: Object.freeze(graph.nodes),
          criticalPathUnits: graph.criticalPathUnits,
          notes: structuredNotes,
          negativeControlPassed,
          graphDigest,
        }) satisfies NeoReconstructionNote
      },
      onOutcome: (outcome, completed, total) => {
        const rec = filteredEligible.find(r => r.instanceId === outcome.instanceId)
        const cardId = rec?.cardId ?? 'unknown'
        if (outcome.status === 'fulfilled') {
          notes.push(outcome.value)
          splitCounts[outcome.value.split] += 1
          options.onProgress?.({
            instanceId: outcome.instanceId,
            cardId,
            status: 'graph-ready',
            slot: outcome.slot,
            completed,
            total,
          })
        } else if (outcome.status === 'cancelled') {
          rejections.push({
            cardId,
            instanceId: outcome.instanceId,
            stage: 'cancelled',
            reason: outcome.error,
            recordedAt: nowIso(),
          })
          options.onProgress?.({
            instanceId: outcome.instanceId,
            cardId,
            status: 'cancelled',
            slot: outcome.slot,
            completed,
            total,
            reason: outcome.error,
          })
        } else {
          rejections.push({
            cardId,
            instanceId: outcome.instanceId,
            stage: /negative control/i.test(outcome.error) ? 'negative-control' : 'runtime',
            reason: outcome.error,
            recordedAt: nowIso(),
          })
          options.onProgress?.({
            instanceId: outcome.instanceId,
            cardId,
            status: 'rejected',
            slot: outcome.slot,
            completed,
            total,
            reason: outcome.error,
          })
        }
      },
    },
  )

  const payload: DojoHandoffPayload = Object.freeze({
    policy: 'ourstudio.codrops-parallel-neo.v1',
    runtimeQualified: options.runtimeQualified,
    concurrency: poolResult.concurrency,
    peakActiveInstances: poolResult.peakActive,
    totalSubmitted: rawRecords.length,
    acceptedCount: notes.length,
    rejectedCount: rejections.filter(r => r.stage !== 'cancelled').length,
    cancelledCount: poolResult.cancelled,
    rightsBlockedCount,
    splitCounts: Object.freeze({ ...splitCounts }),
    notes: Object.freeze([...notes]),
    rejections: Object.freeze([...rejections]),
    negativeControlSummary: Object.freeze({
      tested: notes.length + rejections.filter(r => r.stage === 'negative-control').length,
      passed: notes.filter(n => n.negativeControlPassed).length,
      failed: rejections.filter(r => r.stage === 'negative-control').length,
    }),
  })

  const handoff = await createReceiptEnvelope('codrops-dojo-handoff', options.scope, payload)
  return {
    handoff,
    notes,
    rejections,
    splitCounts,
    concurrency: poolResult.concurrency,
    peakActive: poolResult.peakActive,
  }
}
