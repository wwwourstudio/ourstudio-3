import { readSavedTimeline, timelineFromPlanResponse, type GraphTimelineSnapshot } from './dependencyTimeline'
import { detectCategory, questionsFor, readAdvisoryResponse, type Category } from './plannerContract'

export type PlanDecision = { question: string; answer: string }
export type ImplementationPlanArtifact = {
  version: 1
  state: 'waiting' | 'plan-ready'
  summary: string
  decisions: PlanDecision[]
  questions: string[]
  timeline: GraphTimelineSnapshot
}

/** Record an advisory response, never a build receipt. Bound to the immutable
 * chat turn containing this snapshot; no graph or internal evidence digest. */
export function artifactFromAdvisoryResponse(
  value: unknown,
  prompt: string,
  submitted: readonly PlanDecision[] = [],
): ImplementationPlanArtifact | null {
  // The same-origin client adds a private local binding; the card projects only server advisory fields.
  const advisory = value && typeof value === 'object' && 'localBinding' in value ? (({localBinding: _privateBinding, ...publicFields}) => publicFields)(value as Record<string, unknown>) : value
  const response = readAdvisoryResponse(advisory)
  const timeline = timelineFromPlanResponse(value)
  if (!response || !(timeline.state === 'waiting' || timeline.state === 'plan-ready')) return null
  const questions = response.stage === 'clarify' ? response.questions.map(q => q.question) : []
  const categoryQuestion: { question: string; options: readonly string[] } = questionsFor('unspecified')[0]
  const selectedCategory = submitted.find(a => a.question === categoryQuestion.question)?.answer
  let category: Category = detectCategory(prompt)
  if (category === 'unspecified' && selectedCategory) {
    const optionIndex = categoryQuestion.options.indexOf(selectedCategory)
    category = (['clinic', 'service', 'catalog'] as const)[optionIndex] ?? 'unspecified'
  }
  const allowed = [...questionsFor(category).map(q => q.question), categoryQuestion.question]
  if (new Set(submitted.map(a => a.question)).size !== submitted.length) return null
  const decisions = submitted
    .filter(a => allowed.includes(a.question) && !questions.includes(a.question) && a.answer.trim() && a.answer.trim().length <= 256
      && (a.question === categoryQuestion.question ? categoryQuestion.options.includes(a.answer)
        : a.answer === 'You decide the creative direction' ? a.question === questionsFor(category).at(-1)?.question
          : !/^(?:skipped|skip|unknown|not sure|i don.t know|i do not know|tbd|n\/a|none|you decide(?: the creative direction)?)$/i.test(a.answer.trim())))
    .map(a => ({ question: a.question, answer: a.answer.trim() }))
  if (timeline.state === 'plan-ready' && (category === 'unspecified' || !questionsFor(category).every(q => decisions.some(d => d.question === q.question)))) return null
  return {
    version: 1, state: timeline.state, summary: response.reply, decisions, questions, timeline,
  }
}

/** A saved chat message may be old/malformed; never show a falsely ready card. */
export function readSavedImplementationPlan(value: unknown): ImplementationPlanArtifact | null {
  if (!value || typeof value !== 'object') return null
  const v = value as Partial<ImplementationPlanArtifact>
  const timeline = readSavedTimeline(v.timeline)
  if (v.version !== 1 || !timeline || !(v.state === 'waiting' || v.state === 'plan-ready')
    || timeline.state !== v.state || typeof v.summary !== 'string' || !v.summary || v.summary.length > 1500
    || !Array.isArray(v.decisions) || v.decisions.length > 5 || !Array.isArray(v.questions) || v.questions.length > 4
    || !v.decisions.every(a => a && typeof a.question === 'string' && a.question.length <= 220 && typeof a.answer === 'string' && a.answer.length <= 256)
    || !v.questions.every(q => typeof q === 'string' && q.length <= 220)
    || new Set(v.decisions.map(a => a.question)).size !== v.decisions.length
    || v.decisions.some(a => v.questions!.includes(a.question))
    || (v.state === 'plan-ready' ? v.questions.length !== 0 : v.questions.length === 0)) {
    return null
  }
  return { version: 1, state: v.state, summary: v.summary, decisions: v.decisions.map(a => ({ question: a.question, answer: a.answer })), questions: [...v.questions], timeline }
}

export function submittedAnswerLabel(answer: string | undefined, required: boolean): string {
  const trimmed = answer?.trim()
  if (!trimmed || /^(?:skip|skipped)$/i.test(trimmed)) return required ? 'Not answered · required' : 'Skipped or unanswered'
  if (required && /^(?:unknown|not sure|i don.t know|i do not know|tbd|n\/a|none|you decide)$/i.test(trimmed)) return 'Unresolved · required'
  return trimmed
}
