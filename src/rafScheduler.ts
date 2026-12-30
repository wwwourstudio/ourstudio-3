/** Shared 4-lane requestAnimationFrame scheduler.
 * Executes lanes in strict read-then-write order (measure -> scrub -> idle -> settle)
 * to eliminate competing RAF loops and layout thrashing across backdrops, scroll video,
 * connectors, and transitions. Respects document visibility and prefers-reduced-motion. */

export type RafLane = 'measure' | 'scrub' | 'idle' | 'settle'

const LANE_ORDER: readonly RafLane[] = ['measure', 'scrub', 'idle', 'settle']

export type RafCallback = (info: { now: number; dtMs: number; reducedMotion: boolean }) => void

type Entry = {
  id: number
  lane: RafLane
  callback: RafCallback
  continuous: boolean
  active: boolean
  respectReducedMotion: boolean
}

export type FrameStats = Readonly<{
  samples: number
  avgMs: number
  p95Ms: number
  maxMs: number
  overBudgetFrames: number
  measuredOnDevice: true
}>

type ClockAdapter = {
  now: () => number
  requestFrame: (cb: FrameRequestCallback) => number
  cancelFrame: (handle: number) => void
  isHidden: () => boolean
  prefersReducedMotion: () => boolean
  onVisibilityChange?: (cb: () => void) => () => void
  onReducedMotionChange?: (cb: () => void) => () => void
}

function defaultClock(): ClockAdapter {
  const hasWindow = typeof window !== 'undefined'
  const motion = hasWindow && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null
  return {
    now: () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
    requestFrame: cb => (hasWindow ? window.requestAnimationFrame(cb) : 0),
    cancelFrame: id => {
      if (hasWindow) window.cancelAnimationFrame(id)
    },
    isHidden: () => (typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false),
    prefersReducedMotion: () => Boolean(motion?.matches),
    onVisibilityChange: cb => {
      if (typeof document === 'undefined') return () => {}
      document.addEventListener('visibilitychange', cb)
      return () => document.removeEventListener('visibilitychange', cb)
    },
    onReducedMotionChange: cb => {
      if (!motion?.addEventListener) return () => {}
      motion.addEventListener('change', cb)
      return () => motion.removeEventListener('change', cb)
    },
  }
}

export function createRafScheduler(adapter: ClockAdapter = defaultClock()) {
  const entries = new Map<number, Entry>()
  const frameDeltas: number[] = []
  const MAX_SAMPLES = 120
  let nextId = 1
  let frameHandle = 0
  let lastNow = 0
  let disposed = false
  let cleanupListeners: Array<() => void> = []

  const hasActiveEntries = () => {
    for (const entry of entries.values()) {
      if (entry.active) return true
    }
    return false
  }

  const ensureRunning = () => {
    if (disposed || frameHandle !== 0 || adapter.isHidden() || !hasActiveEntries()) return
    frameHandle = adapter.requestFrame(tick)
  }

  const stopFrame = () => {
    if (frameHandle !== 0) {
      adapter.cancelFrame(frameHandle)
      frameHandle = 0
    }
    lastNow = 0
  }

  const tick: FrameRequestCallback = rawNow => {
    frameHandle = 0
    if (disposed || adapter.isHidden()) {
      lastNow = 0
      return
    }
    const now = Number.isFinite(rawNow) ? rawNow : adapter.now()
    const dtMs = lastNow > 0 ? Math.max(0, Math.min(250, now - lastNow)) : 16.67
    if (lastNow > 0) {
      frameDeltas.push(dtMs)
      if (frameDeltas.length > MAX_SAMPLES) frameDeltas.shift()
    }
    lastNow = now
    const reducedMotion = adapter.prefersReducedMotion()

    // Snapshot active entries by lane so callbacks may register/unregister safely.
    for (const lane of LANE_ORDER) {
      const batch: Entry[] = []
      for (const entry of entries.values()) {
        if (entry.active && entry.lane === lane) batch.push(entry)
      }
      for (const entry of batch) {
        if (!entry.active) continue
        if (reducedMotion && entry.respectReducedMotion && entry.lane === 'idle') {
          entry.active = false
          continue
        }
        if (!entry.continuous) entry.active = false
        try {
          entry.callback({ now, dtMs, reducedMotion })
        } catch {
          // Isolate consumer failures so one broken animation cannot halt sibling lanes.
          entry.active = false
        }
      }
    }

    if (hasActiveEntries()) ensureRunning()
    else lastNow = 0
  }

  const handleVisibility = () => {
    if (adapter.isHidden()) stopFrame()
    else ensureRunning()
  }

  const handleReducedMotion = () => {
    if (adapter.prefersReducedMotion()) {
      for (const entry of entries.values()) {
        if (entry.respectReducedMotion && entry.lane === 'idle') entry.active = false
      }
    }
    if (hasActiveEntries()) ensureRunning()
    else stopFrame()
  }

  if (adapter.onVisibilityChange) cleanupListeners.push(adapter.onVisibilityChange(handleVisibility))
  if (adapter.onReducedMotionChange) cleanupListeners.push(adapter.onReducedMotionChange(handleReducedMotion))

  return {
    /** Register a consumer on one of the 4 ordered lanes. Returns an unregister function. */
    register(
      lane: RafLane,
      callback: RafCallback,
      options: { continuous?: boolean; respectReducedMotion?: boolean } = {},
    ) {
      if (disposed) return () => {}
      const id = nextId++
      const entry: Entry = {
        id,
        lane,
        callback,
        continuous: Boolean(options.continuous),
        respectReducedMotion: options.respectReducedMotion !== false,
        active: true,
      }
      entries.set(id, entry)
      if (adapter.prefersReducedMotion() && entry.respectReducedMotion && lane === 'idle') {
        entry.active = false
      } else {
        ensureRunning()
      }
      return () => {
        entries.delete(id)
        if (!hasActiveEntries()) stopFrame()
      }
    },

    /** Schedule a single one-shot run on a lane (coallesced if already active). */
    scheduleOnce(lane: RafLane, callback: RafCallback, options: { respectReducedMotion?: boolean } = {}) {
      if (disposed) return () => {}
      for (const existing of entries.values()) {
        if (existing.lane === lane && existing.callback === callback) {
          existing.active = true
          ensureRunning()
          return () => {
            entries.delete(existing.id)
          }
        }
      }
      return this.register(lane, callback, {
        continuous: false,
        respectReducedMotion: options.respectReducedMotion,
      })
    },

    /** Number of currently active scheduled consumers across all lanes. */
    activeCount() {
      let count = 0
      for (const entry of entries.values()) if (entry.active) count += 1
      return count
    },

    /** Real measured frame-time deltas from actual executed ticks (no synthetic estimates). */
    getFrameStats(): FrameStats | null {
      if (frameDeltas.length < 2) return null
      const sorted = [...frameDeltas].sort((a, b) => a - b)
      const sum = sorted.reduce((acc, v) => acc + v, 0)
      const p95Index = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))
      return Object.freeze({
        samples: sorted.length,
        avgMs: Number((sum / sorted.length).toFixed(2)),
        p95Ms: Number(sorted[p95Index].toFixed(2)),
        maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
        overBudgetFrames: sorted.filter(v => v > 20).length,
        measuredOnDevice: true as const,
      })
    },

    resetFrameStats() {
      frameDeltas.length = 0
    },

    dispose() {
      disposed = true
      stopFrame()
      entries.clear()
      for (const off of cleanupListeners) off()
      cleanupListeners = []
    },
  }
}

let sharedInstance: ReturnType<typeof createRafScheduler> | null = null

export function getSharedRafScheduler() {
  if (!sharedInstance) sharedInstance = createRafScheduler()
  return sharedInstance
}
