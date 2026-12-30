import test from 'node:test'
import assert from 'node:assert/strict'
import { verifyDag, verifyTopologicalInputOrder } from '../src/dagKernel'

test('verifyDag accepts acyclic graph and computes critical path', () => {
  const result = verifyDag([
    { id: 'meta', deps: [] },
    { id: 'rights', deps: ['meta'] },
    { id: 'structure', deps: ['rights'] },
    { id: 'verify', deps: ['structure'] },
  ])
  assert.equal(result.ok, true)
  assert.equal(result.cycles.length, 0)
  assert.equal(result.missingDeps.length, 0)
  assert.equal(result.criticalPathUnits, 4)
  assert.deepEqual(result.order, ['meta', 'rights', 'structure', 'verify'])
})

test('verifyDag rejects cycles and missing dependencies', () => {
  const cyclic = verifyDag([
    { id: 'a', deps: ['b'] },
    { id: 'b', deps: ['a'] },
  ])
  assert.equal(cyclic.ok, false)
  assert.ok(cyclic.cycles.length > 0)

  const missing = verifyDag([
    { id: 'a', deps: ['ghost'] },
  ])
  assert.equal(missing.ok, false)
  assert.deepEqual(missing.missingDeps, [{ nodeId: 'a', missingId: 'ghost' }])
})

test('verifyDag flags duplicate ids', () => {
  const dup = verifyDag([
    { id: 'a', deps: [] },
    { id: 'a', deps: [] },
  ])
  assert.equal(dup.ok, false)
  assert.ok(dup.duplicates.includes('a'))
})

test('verifyTopologicalInputOrder detects forward references', () => {
  const good = verifyTopologicalInputOrder([
    { id: 'n1', deps: [] },
    { id: 'n2', deps: ['n1'] },
  ])
  assert.ok(good)
  assert.equal(good.criticalPathUnits, 2)
  assert.deepEqual(good.checks, ['n1', 'n2'])

  const bad = verifyTopologicalInputOrder([
    { id: 'n1', deps: ['n2'] },
    { id: 'n2', deps: [] },
  ])
  assert.equal(bad, null)
})
