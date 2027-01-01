import {requestDojoOperation,requestDojoPlan} from '../dojoClient'
import type {Site} from '../builderData'
import type {AiPlanResponse,AiModuleBlueprint} from './aiTypes'
export async function requestAiPlan(payload: {
  phase?: 'auto' | 'review' | 'build'
  intent: 'new-site' | 'add-module'
  prompt: string
  site: Site
  targetModuleType?: import('../modules').ModuleType
  answeredAssumptions?: Array<{ question: string; answer: string }>
  signal?: AbortSignal
}): Promise<AiPlanResponse> {
  const { signal, ...body } = payload
  const res = await requestDojoPlan(body, signal)
  const data = (await res.json().catch(() => ({}))) as Partial<AiPlanResponse> & { error?: string }
  if (!res.ok) {
    throw new Error(data.error || `AI planning failed (${res.status}).`)
  }
  if (!data.stage || typeof data.reply !== 'string') {
    throw new Error('Received an incomplete AI planning response.')
  }
  return data as AiPlanResponse
}

export async function requestAiExpandGraph(payload: {
  originalPrompt: string
  archetype?: import('../modules').SiteArchetype
  brandName?: string
  chosenLabel?: string
  chosenAccent?: string
  answeredAssumptions?: Array<{ question: string; answer: string }>
  signal?: AbortSignal
}): Promise<{ reply: string; modules: AiModuleBlueprint[] }> {
  const res = await requestDojoOperation('/api/ai/expand-graph',payload.signal)
  const data = (await res.json().catch(() => ({}))) as { reply?: string; modules?: AiModuleBlueprint[]; error?: string }
  if (!res.ok) {
    throw new Error(data.error || `AI graph expansion failed (${res.status}).`)
  }
  return {
    reply: typeof data.reply === 'string' ? data.reply : 'Built remaining top-level pages and module graphs.',
    modules: Array.isArray(data.modules) ? data.modules : [],
  }
}
