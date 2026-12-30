import test from 'node:test'
import assert from 'node:assert/strict'
import { runParallelNeoPool } from '../src/neoWorkerPool'

test('runParallelNeoPool caps concurrency and isolates failures', async () => {
  const items = [1, 2, 3, 4, 5].map(n => ({ instanceId: `inst-${n}`, input: n }))
  const result = await runParallelNeoPool(items, {
    concurrency: 2,
    runInstance: async item => {
      await new Promise(resolve => setTimeout(resolve, 10))
      if (item.input === 3) throw new Error('isolated boom')
      return item.input * 10
    },
  })
  assert.equal(result.concurrency, 2)
  assert.ok(result.peakActive <= 2)
  assert.equal(result.fulfilled, 4)
  assert.equal(result.rejected, 1)
  assert.equal(result.outcomes.find(o => o.instanceId === 'inst-3')?.status, 'rejected')
})

test('runParallelNeoPool rejects duplicate instanceIds', async () => {
  await assert.rejects(
    runParallelNeoPool(
      [
        { instanceId: 'dup-1', input: 1 },
        { instanceId: 'dup-1', input: 2 },
      ],
      { runInstance: async item => item.input },
    ),
    /Duplicate or empty Neo instanceId/,
  )
})

test('runParallelNeoPool handles abort cancellation cleanly', async () => {
  const controller = new AbortController()
  controller.abort()
  const result = await runParallelNeoPool(
    [{ instanceId: 'c-1', input: 1 }],
    {
      signal: controller.signal,
      runInstance: async item => item.input,
    },
  )
  assert.equal(result.cancelled, 1)
  assert.equal(result.fulfilled, 0)
})
