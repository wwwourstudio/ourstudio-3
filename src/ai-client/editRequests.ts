import {requestDojoOperation} from '../dojoClient'
import type {Site,SelectedElement} from '../builderData'
import type {FollowUpOption} from '../followUps'
import type {AiEditResult,AiLeafFixResponse} from './aiTypes'
export async function requestAiEdit(payload: {
  prompt: string
  site: Site
  activePageId: string
  selectedItems: SelectedElement[]
  targetScope?: import('../builderData').AbTargetScope
  pastPicks?: string[]
  autoApply?: boolean
  signal?: AbortSignal
}): Promise<AiEditResult> {
  // This remains a qualified-operation availability check, not a model
  // request. Never transfer the selected site's prompt or source payload.
  const res = await requestDojoOperation('/api/ai/edit',payload.signal)
  const data = (await res.json().catch(() => ({}))) as Partial<AiEditResult> & { error?: string }
  if (!res.ok) {
    throw new Error(data.error || `AI request failed (${res.status}).`)
  }
  if (!data.variantA || !data.variantB || typeof data.reply !== 'string') {
    throw new Error('Received an incomplete AI response. Please try again.')
  }
  return {
    reply: data.reply,
    steps: Array.isArray(data.steps) && data.steps.length > 0 ? data.steps.slice(0, 4) : ['Analyzing prompt', 'Drafting A/B options', 'Updating preview'],
    thoughts: Array.isArray(data.thoughts) ? data.thoughts.slice(0, 3) : [],
    clarifyingQuestions: Array.isArray(data.clarifyingQuestions)
      ? data.clarifyingQuestions
          .filter(q => q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length > 0)
          .slice(0, 2)
          .map(q => ({
            question: q.question.trim().slice(0, 140),
            options: q.options.filter(o => typeof o === 'string' && o.trim()).slice(0, 3).map(o => o.trim().slice(0, 60)),
          }))
      : [],
    variantA: data.variantA,
    variantB: data.variantB,
    followUps: Array.isArray(data.followUps) ? data.followUps.slice(0, 4) : [],
  }
}

export async function requestAiNextSteps(payload: {
  site: Site
  activePageId: string
  lastPrompt: string
}): Promise<FollowUpOption[]> {
  const res = await requestDojoOperation('/api/ai/next-steps')
  if (!res.ok) {
    return []
  }
  const data = (await res.json().catch(() => ({}))) as { followUps?: FollowUpOption[] }
  return Array.isArray(data.followUps) ? data.followUps.slice(0, 4) : []
}

export async function requestAiLeafFix(payload: {
  site: Site
  node: {
    id: string
    label: string
    kind: string
    elementId?: string
    pageId?: string
  }
  issues: Array<{ code: string; severity: string; message: string }>
}): Promise<AiLeafFixResponse> {
  const res = await requestDojoOperation('/api/ai/fix-leaf')
  const data = (await res.json().catch(() => ({}))) as Partial<AiLeafFixResponse> & { error?: string }
  if (!res.ok) {
    throw new Error(data.error || `AI leaf fix failed (${res.status}).`)
  }
  if (!data.patch || typeof data.patch !== 'object') {
    throw new Error('Received an incomplete leaf fix patch.')
  }
  return {
    explanation: typeof data.explanation === 'string' && data.explanation.trim() ? data.explanation : 'Applied AI leaf fix.',
    patch: data.patch,
  }
}
