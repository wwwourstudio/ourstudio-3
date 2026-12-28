/**
 * Customer-facing projection of a single planning attempt. Never stores the
 * reusable graph, its IDs, receipt digest, source, payload or evidence leaves.
 */
export const graphStages = ['scope', 'required-inputs', 'advisory-frontier', 'generation'] as const
export type GraphStage = typeof graphStages[number]
export type GraphStageStatus = 'pending' | 'working' | 'complete' | 'waiting' | 'unavailable'
export type GraphTimelineSnapshot = {
  state: 'working' | 'waiting' | 'plan-ready' | 'draft-ready' | 'blocked' | 'stopped' | 'unverified'
  steps: readonly GraphStageStatus[]
  context?: 'capability-preview'
}

export function graphTimelinePending(): GraphTimelineSnapshot {
  return { state: 'working', steps: ['working', 'pending', 'pending', 'pending'] }
}

export function graphTimelineBlocked(state: 'blocked' | 'stopped' | 'unverified' = 'blocked'): GraphTimelineSnapshot {
  return { state, steps: [state === 'blocked' ? 'unavailable' : 'pending', 'pending', 'pending', 'pending'] }
}

/** Only the exact, supported advisory-plan stage projection is accepted.
 * A digest is checked for format, not falsely treated as an independently
 * verified cryptographic signature. The same-origin qualified API is the
 * authority for the evidence; this function rejects malformed projections.
 */
export function timelineFromPlanResponse(value: unknown): GraphTimelineSnapshot {
  if (typeof value !== 'object' || value === null) return graphTimelineBlocked('unverified')
  const response = value as Record<string, unknown>
  const evidence = response.evidence
  if (typeof evidence !== 'object' || evidence === null) return graphTimelineBlocked('unverified')
  const { method, receiptDigest, stages } = evidence as Record<string, unknown>
  if (method !== 'ourstudio.axiom.advisory-plan.v1' || typeof receiptDigest !== 'string' || !/^[a-f0-9]{64}$/.test(receiptDigest)
    || !Array.isArray(stages) || stages.length !== 4) return graphTimelineBlocked('unverified')
  const steps = stages.map((step: unknown, i: number) => {
    if (!step || typeof step !== 'object') return undefined
    const s = step as Record<string, unknown>
    return s.id === graphStages[i] && ['pending', 'complete', 'waiting', 'unavailable'].includes(String(s.status))
      ? s.status as GraphStageStatus : undefined
  })
  if (steps.some(s => !s) || steps[3] !== 'unavailable') return graphTimelineBlocked('unverified')
  if (response.stage === 'clarify') {
    const valid = (steps[0] === 'waiting' && steps[1] === 'pending' || steps[0] === 'complete' && steps[1] === 'waiting') &&
      steps[2] === 'pending' && Array.isArray(response.questions) && response.questions.length > 0
    if (valid) return { state: 'waiting', steps: steps as GraphStageStatus[] }
  }
  if (response.stage === 'planning-complete' && steps.slice(0, 3).every(s => s === 'complete')) {
    return { state: 'plan-ready', steps: steps as GraphStageStatus[] }
  }
  return graphTimelineBlocked('unverified')
}

/** Validate persisted projections without retaining unknown fields or stale motion. */
export function readSavedTimeline(value: unknown): GraphTimelineSnapshot | null {
  if (!value || typeof value !== 'object') return null
  const { state, steps, context } = value as GraphTimelineSnapshot
  if (!Array.isArray(steps) || steps.length !== 4) return null
  const signature = steps.join(',')
  if (state === 'working') return graphTimelineBlocked('stopped')
  if(context==='capability-preview'){
    if(state==='waiting'&&signature==='complete,waiting,pending,unavailable')return {state,steps:[...steps],context}
    if(state==='plan-ready'&&signature==='complete,complete,complete,unavailable')return {state,steps:[...steps],context}
    return null
  }
  if (state === 'draft-ready' && signature === 'complete,complete,complete,complete') return {state,steps:['complete','complete','complete','complete']}
  if (state === 'plan-ready' && signature === 'complete,complete,complete,unavailable') return { state, steps: ['complete','complete','complete','unavailable'] }
  if (state === 'waiting' && ['waiting,pending,pending,unavailable','complete,waiting,pending,unavailable'].includes(signature)) {
    return { state, steps: [...steps] }
  }
  if (['blocked','stopped','unverified'].includes(state)) return graphTimelineBlocked(state as 'blocked'|'stopped'|'unverified')
  return null
}
