import test from 'node:test'
import assert from 'node:assert/strict'
import { computeDeviceBudget, type RawDeviceSignals } from '../src/deviceCapabilityBudget.ts'
import {
  diffValidatedGraphs,
  validateCanonicalGraph,
  type CanonicalGraphNode,
} from '../src/graphIntegrityDiff.ts'
import { verifyTwoCopyRestoreGate } from '../src/archiveVerification.ts'
import { sha256 } from '../src/releaseProtocol.ts'

const baseSignals: RawDeviceSignals = {
  hardwareConcurrency: 4,
  deviceMemoryGb: 4,
  reducedMotion: false,
  saveData: false,
  effectiveConnectionType: '4g',
  webGpuSupported: true,
  webGpuAdapterConfirmed: false,
  webGpuMaxBufferBytes: null,
  softwareRendererLikely: false,
}

test('computeDeviceBudget downgrades constrained, reduced-motion, save-data, and software WebGPU devices', () => {
  const std = computeDeviceBudget(baseSignals)
  assert.equal(std.tier, 'standard')
  assert.equal(std.allowWebGpu, false)
  assert.ok(std.reasons.includes('webgpu-unconfirmed'))

  const reduced = computeDeviceBudget({ ...baseSignals, reducedMotion: true })
  assert.equal(reduced.tier, 'constrained')
  assert.equal(reduced.maxMotionInstances, 0)
  assert.equal(reduced.lowerPowerFallback, true)

  const saveData = computeDeviceBudget({ ...baseSignals, saveData: true })
  assert.equal(saveData.tier, 'constrained')
  assert.equal(saveData.allowHeavyEffects, false)

  const sw = computeDeviceBudget({ ...baseSignals, softwareRendererLikely: true, webGpuAdapterConfirmed: false })
  assert.equal(sw.tier, 'constrained')
  assert.equal(sw.allowWebGpu, false)

  const high = computeDeviceBudget({
    ...baseSignals,
    hardwareConcurrency: 8,
    deviceMemoryGb: 8,
    webGpuAdapterConfirmed: true,
  })
  assert.equal(high.tier, 'high')
  assert.equal(high.allowWebGpu, true)
  assert.equal(high.maxWorkers, 2)
})

test('validateCanonicalGraph and diffValidatedGraphs enforce containment, DAG acyclicity, and exact unchanged digests', async () => {
  const beforeNodes: CanonicalGraphNode[] = [
    { id: 'site', kind: 'site', parentId: null, dependsOn: [], value: { name: 'Studio' } },
    { id: 'dna', kind: 'dna', parentId: 'site', dependsOn: ['site'], value: { accent: '#ffffff' } },
    { id: 'home', kind: 'page', parentId: 'site', dependsOn: ['dna'], value: { title: 'Home' } },
    { id: 'hero-title', kind: 'text', parentId: 'home', dependsOn: ['home'], value: 'Hello' },
  ]
  const before = await validateCanonicalGraph(beforeNodes)
  assert.equal(before.valid, true)
  if (!before.valid) return

  const afterNodes: CanonicalGraphNode[] = [
    beforeNodes[0],
    beforeNodes[1],
    beforeNodes[2],
    { ...beforeNodes[3], value: 'Updated' },
    { id: 'hero-cta', kind: 'text', parentId: 'home', dependsOn: ['hero-title'], value: 'Start' },
  ]
  const after = await validateCanonicalGraph(afterNodes)
  assert.equal(after.valid, true)
  if (!after.valid) return

  const diff = diffValidatedGraphs(before, after)
  assert.deepEqual(diff.added, ['hero-cta'])
  assert.deepEqual(diff.removed, [])
  assert.deepEqual(diff.changed, ['hero-title'])
  assert.deepEqual(diff.unchanged, ['dna', 'home', 'site'])
  assert.equal(diff.unchangedVerified, true)

  const cyclic = await validateCanonicalGraph([
    { id: 'a', kind: 'leaf', parentId: null, dependsOn: ['b'], value: 1 },
    { id: 'b', kind: 'leaf', parentId: null, dependsOn: ['a'], value: 2 },
  ])
  assert.equal(cyclic.valid, false)

  const missingParent = await validateCanonicalGraph([
    { id: 'orphan', kind: 'leaf', parentId: 'ghost', dependsOn: [], value: 1 },
  ])
  assert.equal(missingParent.valid, false)
})

test('verifyTwoCopyRestoreGate requires two distinct stores with exact verified bytes', async () => {
  const payload = JSON.stringify({ site: 'alpha', version: 3 })
  const contentDigest = await sha256(payload)
  const target = { ownerId: 'owner_1', projectId: 'proj-alpha-01', version: 3, contentDigest }
  const copyA = {
    storeId: 'indexeddb-owner',
    ownerId: 'owner_1',
    projectId: 'proj-alpha-01',
    version: 3,
    contentDigest,
    restoredPayload: payload,
    verifiedAt: '2026-12-30T10:00:00Z',
  }
  const copyB = { ...copyA, storeId: 'local-archive-file' }

  const ok = await verifyTwoCopyRestoreGate(target, copyA, copyB)
  assert.equal(ok.allowed, true)

  const dupStore = await verifyTwoCopyRestoreGate(target, copyA, { ...copyB, storeId: copyA.storeId })
  assert.equal(dupStore.allowed, false)
  if (!dupStore.allowed) assert.equal(dupStore.reason, 'duplicate-store')

  const tampered = await verifyTwoCopyRestoreGate(target, copyA, { ...copyB, restoredPayload: '{"site":"tampered"}' })
  assert.equal(tampered.allowed, false)

  const wrongOwner = await verifyTwoCopyRestoreGate(target, copyA, { ...copyB, ownerId: 'owner_2' })
  assert.equal(wrongOwner.allowed, false)

  const missing = await verifyTwoCopyRestoreGate(target, copyA, null)
  assert.equal(missing.allowed, false)
})
