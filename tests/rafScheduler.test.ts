import test from 'node:test'
import assert from 'node:assert/strict'
import { createRafScheduler } from '../src/rafScheduler'

function createFakeClock() {
  let now = 0
  let hidden = false
  let reduced = false
  let nextHandle = 1
  const queue = new Map<number, FrameRequestCallback>()
  let onVis: (() => void) | null = null
  let onRed: (() => void) | null = null
  return {
    adapter: {
      now: () => now,
      requestFrame: (cb: FrameRequestCallback) => {
        const id = nextHandle++
        queue.set(id, cb)
        return id
      },
      cancelFrame: (id: number) => { queue.delete(id) },
      isHidden: () => hidden,
      prefersReducedMotion: () => reduced,
      onVisibilityChange: (cb: () => void) => { onVis = cb; return () => { onVis = null } },
      onReducedMotionChange: (cb: () => void) => { onRed = cb; return () => { onRed = null } },
    },
    tick(deltaMs = 16.67) {
      now += deltaMs
      const callbacks = [...queue.values()]
      queue.clear()
      for (const cb of callbacks) cb(now)
    },
    setHidden(value: boolean) { hidden = value; onVis?.() },
    setReduced(value: boolean) { reduced = value; onRed?.() },
  }
}

test('createRafScheduler executes lanes in strict measure -> scrub -> idle -> settle order', () => {
  const clock = createFakeClock()
  const scheduler = createRafScheduler(clock.adapter)
  const order: string[] = []
  scheduler.register('settle', () => order.push('settle'))
  scheduler.register('idle', () => order.push('idle'))
  scheduler.register('scrub', () => order.push('scrub'))
  scheduler.register('measure', () => order.push('measure'))
  clock.tick(16)
  assert.deepEqual(order, ['measure', 'scrub', 'idle', 'settle'])
  scheduler.dispose()
})

test('createRafScheduler pauses on hidden tab and suppresses idle under reduced motion', () => {
  const clock = createFakeClock()
  const scheduler = createRafScheduler(clock.adapter)
  let idleRuns = 0
  let measureRuns = 0
  scheduler.register('idle', () => { idleRuns += 1 }, { continuous: true })
  scheduler.register('measure', () => { measureRuns += 1 }, { continuous: true })
  clock.tick(16)
  assert.equal(idleRuns, 1)
  assert.equal(measureRuns, 1)

  clock.setHidden(true)
  clock.tick(16)
  assert.equal(idleRuns, 1)
  assert.equal(measureRuns, 1)

  clock.setHidden(false)
  clock.setReduced(true)
  clock.tick(16)
  assert.equal(idleRuns, 1)
  assert.equal(measureRuns, 2)
  clock.tick(16)
  clock.tick(16)
  const stats = scheduler.getFrameStats()
  assert.ok(stats && stats.measuredOnDevice === true && stats.samples >= 2)
  scheduler.dispose()
})
