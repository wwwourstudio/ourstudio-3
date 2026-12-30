import {advisoryPromptFor} from './promptBrief.ts'
import { encodePlanInputWithBinding, readAdvisoryResponse } from './plannerContract.ts'
import { DOJO_UNAVAILABLE, isDojoOperation, readDojoStatus, unavailableOperation } from './dojoCapabilities.ts'
import type { DojoStatus } from './dojoCapabilities.ts'

/** Status discovery only. Never upload a private payload to an unqualified service. */
export async function discoverDojo(signal?: AbortSignal): Promise<DojoStatus | null> {
  try {
    const response = await fetch('/api/ai/status', { method: 'GET', cache: 'no-store', signal })
    return response.ok ? readDojoStatus(await response.json()) : null
  } catch (err) {
    if (signal?.aborted) throw err
    return null
  }
}

/** The existing front-end requests remain typed, but no generation capability is qualified. */
export async function requestDojoOperation(url: string, signal?: AbortSignal): Promise<Response> {
  const path = url.startsWith('/api/ai/') ? url.slice('/api/ai'.length) : ''
  if (!isDojoOperation(path)) throw new Error('Unknown Dojo operation.')
  if (signal?.aborted) throw new DOMException('Request stopped.', 'AbortError')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
  const onAbort = () => controller.abort()
  signal?.addEventListener('abort', onAbort, { once: true })
  let status: DojoStatus | null = null
  try {
    status = await discoverDojo(controller.signal)
  } catch (err) {
    if (signal?.aborted) throw err
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
  if (signal?.aborted) throw new DOMException('Request stopped.', 'AbortError')
  // Do not trust arbitrary 'qualified' strings from a response or send to a legacy endpoint.
  // An authenticated transport and independently qualified implementations must be added separately.
  return new Response(JSON.stringify(status ? unavailableOperation(path) : {
    error: DOJO_UNAVAILABLE, status: 'unavailable', execution: 'none', productionAuthorized: false,
  }), { status: 503, headers: { 'Content-Type': 'application/json' } })
}

/** Only the source-pinned advisory contract can receive a minimal typed request, never raw prompt or site. */
export async function requestDojoPlan(payload: Parameters<typeof encodePlanInputWithBinding>[0], signal?: AbortSignal): Promise<Response> {
  if (payload.intent !== 'new-site' || payload.phase === 'build') return requestDojoOperation('/api/ai/plan', signal)
  if (signal?.aborted) throw new DOMException('Request stopped.', 'AbortError')
  const controller = new AbortController()
  const onAbort = () => controller.abort()
  const timer = setTimeout(onAbort, 5000)
  signal?.addEventListener('abort', onAbort, { once: true })
  const unavailable = () => new Response(JSON.stringify(unavailableOperation('/plan')), {status:503,headers:{'Content-Type':'application/json'}})
  try {
    const onDevice = import.meta.env?.MODE === 'staging' && import.meta.env.VITE_OURSTUDIO_STAGING_DRAFT_STORAGE === 'firebase-owner-direct'
    if (!onDevice && !(await discoverDojo(controller.signal))?.planAdvisory) return unavailable()
    const binding = await encodePlanInputWithBinding({...payload,prompt:advisoryPromptFor(payload.prompt)})
    if (!binding) return unavailable()
    const input=binding.input
    if (onDevice) {
      const {browserPlan} = await import('./browserPlanner.ts')
      const result = readAdvisoryResponse(await browserPlan(input))
      controller.signal.throwIfAborted()
      if (!result) return unavailable()
      return Response.json(result.stage === 'planning-complete' ? {...result,localBinding:binding} : result)
    }
    const res = await fetch('/api/ai/plan', {method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal:controller.signal})
    if(!res.ok) return unavailable()
    const result=readAdvisoryResponse(await res.json())
    return result ? new Response(JSON.stringify(result.stage==='planning-complete'?{...result,localBinding:binding}:result),{status:200,headers:{'Content-Type':'application/json'}}) : unavailable()
  } catch (e) {
    if(signal?.aborted) throw e
    return unavailable()
  } finally {clearTimeout(timer);signal?.removeEventListener('abort',onAbort)}
}
