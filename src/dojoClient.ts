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
