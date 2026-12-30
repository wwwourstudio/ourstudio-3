/** Reusable Neo worker lifecycle & bounded parallel instance pool.
 * Eliminates duplicated worker setup/teardown and guarantees every parallel
 * batch item gets an isolated instanceId, strict deadline, abort handling, and
 * zero shared mutable state. */

export type NeoWorkerJobOptions<TResult> = {
  createWorker: () => Worker
  requestId: string
  payload: unknown
  deadlineMs: number
  errorMessage: string
  signal?: AbortSignal
  validateProgress?: (progress: unknown) => boolean
  onProgress?: (progress: unknown) => void
  extractResult: (data: Record<string, unknown>) => TResult | undefined
}

/** Runs exactly one disposable worker request with strict cleanup and deadline enforcement. */
export function runDisposableNeoWorker<TResult>(options: NeoWorkerJobOptions<TResult>): Promise<TResult> {
  if (options.signal?.aborted) {
    return Promise.reject(new Error('Operation cancelled.'))
  }
  const worker = options.createWorker()
  const { port1, port2 } = new MessageChannel()
  let timer: ReturnType<typeof globalThis.setTimeout> | undefined
  let settled = false

  const cleanup = () => {
    if (timer !== undefined) {
      globalThis.clearTimeout(timer)
      timer = undefined
    }
    if (options.signal) options.signal.removeEventListener('abort', onAbort)
    try {
      worker.terminate()
    } catch {
      // Worker may already be terminated.
    }
    try {
      port1.close()
    } catch {
      // Port may already be closed.
    }
  }

  let rejectFn: (error: Error) => void = () => {}
  const fail = (message = options.errorMessage) => {
    if (settled) return
    settled = true
    cleanup()
    rejectFn(new Error(message))
  }
  const onAbort = () => fail('Operation cancelled.')

  return new Promise<TResult>((resolve, reject) => {
    rejectFn = reject
    timer = globalThis.setTimeout(() => fail(options.errorMessage), options.deadlineMs)
    if (options.signal) options.signal.addEventListener('abort', onAbort, { once: true })
    worker.onerror = () => fail(options.errorMessage)
    port1.onmessageerror = () => fail(options.errorMessage)
    port1.onmessage = ({ data }) => {
      if (!data || typeof data !== 'object') return fail(options.errorMessage)
      const record = data as Record<string, unknown>
      if (record.requestId !== options.requestId || record.blocked) return fail(options.errorMessage)
      if (record.progress !== undefined) {
        if (options.validateProgress && !options.validateProgress(record.progress)) {
          return fail(options.errorMessage)
        }
        options.onProgress?.(record.progress)
        return
      }
      const result = options.extractResult(record)
      if (result === undefined) return fail(options.errorMessage)
      if (settled) return
      settled = true
      cleanup()
      resolve(result)
    }
    if(options.signal?.aborted){fail('Operation cancelled.');try{port2.close()}catch{};return}
    try{worker.postMessage(options.payload, [port2])}catch{try{port2.close()}catch{};fail(options.errorMessage)}
  })
}

export const MAX_PARALLEL_NEO_INSTANCES = 4

export function recommendedNeoConcurrency(hardwareConcurrency?: number): number {
  const raw =
    typeof hardwareConcurrency === 'number' && Number.isFinite(hardwareConcurrency)
      ? Math.floor(hardwareConcurrency)
      : typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number'
        ? Math.floor(navigator.hardwareConcurrency)
        : 2
  return Math.max(1, Math.min(MAX_PARALLEL_NEO_INSTANCES, Math.max(1, raw - 1)))
}

export type ParallelBatchItem<TInput> = {
  instanceId: string
  input: TInput
}

export type ParallelBatchOutcome<TOutput> =
  | {
      instanceId: string
      status: 'fulfilled'
      value: TOutput
      startedAtMs: number
      elapsedMs: number
      slot: number
    }
  | {
      instanceId: string
      status: 'rejected'
      error: string
      startedAtMs: number
      elapsedMs: number
      slot: number
    }
  | {
      instanceId: string
      status: 'cancelled'
      error: string
      startedAtMs: number
      elapsedMs: number
      slot: number
    }

export type ParallelBatchOptions<TInput, TOutput> = {
  concurrency?: number
  deadlineMs?: number
  signal?: AbortSignal
  runInstance: (
    item: ParallelBatchItem<TInput>,
    context: { slot: number; signal: AbortSignal },
  ) => Promise<TOutput>
  onOutcome?: (outcome: ParallelBatchOutcome<TOutput>, completed: number, total: number) => void
  onStart?: (instanceId: string, slot: number) => void
}

/** Bounded parallel Neo instance pool. Each item runs under a unique instanceId
 * inside its own isolated slot with strict deadline and cancellation semantics. */
export async function runParallelNeoPool<TInput, TOutput>(
  items: readonly ParallelBatchItem<TInput>[],
  options: ParallelBatchOptions<TInput, TOutput>,
): Promise<{
  outcomes: ParallelBatchOutcome<TOutput>[]
  concurrency: number
  peakActive: number
  fulfilled: number
  rejected: number
  cancelled: number
}> {
  const seenIds = new Set<string>()
  for (const item of items) {
    if (!item.instanceId || seenIds.has(item.instanceId)) {
      throw new Error(`Duplicate or empty Neo instanceId: "${item.instanceId}".`)
    }
    seenIds.add(item.instanceId)
  }

  const concurrency = Math.max(
    1,
    Math.min(MAX_PARALLEL_NEO_INSTANCES, Math.floor(options.concurrency ?? recommendedNeoConcurrency())),
  )
  const deadlineMs = Math.max(500, Math.min(60_000, Math.floor(options.deadlineMs ?? 15_000)))
  const outcomes: ParallelBatchOutcome<TOutput>[] = new Array(items.length)
  let nextIndex = 0
  let completed = 0
  let active = 0
  let peakActive = 0
  let fulfilled = 0
  let rejected = 0
  let cancelled = 0

  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())

  const runSlot = async (slot: number) => {
    while (nextIndex < items.length) {
      const index = nextIndex++
      const item = items[index]
      const startedAtMs = nowMs()
      if (options.signal?.aborted) {
        const outcome: ParallelBatchOutcome<TOutput> = {
          instanceId: item.instanceId,
          status: 'cancelled',
          error: 'Batch cancelled before instance start.',
          startedAtMs,
          elapsedMs: 0,
          slot,
        }
        outcomes[index] = outcome
        cancelled += 1
        completed += 1
        options.onOutcome?.(outcome, completed, items.length)
        continue
      }

      const instanceAbort = new AbortController()
      const forwardAbort = () => instanceAbort.abort()
      options.signal?.addEventListener('abort', forwardAbort, { once: true })
      const timer = globalThis.setTimeout(() => instanceAbort.abort(), deadlineMs)

      active += 1
      if (active > peakActive) peakActive = active
      options.onStart?.(item.instanceId, slot)

      let outcome: ParallelBatchOutcome<TOutput>
      try {
        const value = await Promise.race([
          options.runInstance(item, { slot, signal: instanceAbort.signal }),
          new Promise<never>((_, reject) => {
            instanceAbort.signal.addEventListener(
              'abort',
              () => reject(new Error(options.signal?.aborted ? 'Instance cancelled.' : 'Instance deadline exceeded.')),
              { once: true },
            )
          }),
        ])
        outcome = {
          instanceId: item.instanceId,
          status: 'fulfilled',
          value,
          startedAtMs,
          elapsedMs: Math.max(0, Math.round(nowMs() - startedAtMs)),
          slot,
        }
        fulfilled += 1
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Neo instance failed.'
        const isCancelled = Boolean(options.signal?.aborted) || /cancelled/i.test(msg)
        outcome = {
          instanceId: item.instanceId,
          status: isCancelled ? 'cancelled' : 'rejected',
          error: msg,
          startedAtMs,
          elapsedMs: Math.max(0, Math.round(nowMs() - startedAtMs)),
          slot,
        }
        if (isCancelled) cancelled += 1
        else rejected += 1
      } finally {
        globalThis.clearTimeout(timer)
        options.signal?.removeEventListener('abort', forwardAbort)
        active -= 1
      }

      outcomes[index] = outcome
      completed += 1
      options.onOutcome?.(outcome, completed, items.length)
    }
  }

  const slotCount = Math.min(concurrency, Math.max(1, items.length))
  if (items.length > 0) {
    await Promise.all(Array.from({ length: slotCount }, (_, slot) => runSlot(slot)))
  }

  return { outcomes, concurrency, peakActive, fulfilled, rejected, cancelled }
}
