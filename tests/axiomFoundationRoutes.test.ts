import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { createAxiomFoundationRouter } from '../src/server/axiomFoundationRoutes.ts'
import { readAxiomFoundationStatus } from '../src/axiomFoundationClient.ts'
import { aiRouter } from '../src/server/aiRoutes.ts'

async function withServer(run: (base: string) => Promise<void>) {
  const app = express()
  app.use('/api/ai', aiRouter)
  app.use('/api/axiom', createAxiomFoundationRouter())
  const server = app.listen(0, '127.0.0.1')
  await new Promise<void>(resolve => server.once('listening', resolve))
  const { port } = server.address() as { port: number }
  try {
    await run(`http://127.0.0.1:${port}`)
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()))
  }
}

test('GET /api/axiom/status exposes verified pins and honest capability limits', async () => {
  await withServer(async base => {
    const res = await fetch(`${base}/api/axiom/status`)
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    const raw = await res.json()
    const status = readAxiomFoundationStatus(raw)
    assert.ok(status)
    assert.equal(status.runtime, 'deterministic-foundation-only')
    assert.equal(status.execution, 'none')
    assert.equal(status.productionAuthorized, false)
    assert.equal(status.learnedChatToGraph, false)
    assert.equal(status.wasmWebGpuBundle, false)
    assert.equal(status.evidenceFrontier.enabled, true)
    assert.equal(status.evidenceFrontier.pins.valid, true)
    assert.equal(status.instanceDescriptor.instanceState, 'descriptor-only')
    assert.equal(status.imageExperiment.photorealistic, false)
    assert.equal(status.ownerLocalLedger.available, false)

    // Spoofed authorization or learned-model claims must fail strict reader validation.
    assert.equal(readAxiomFoundationStatus({ ...raw, productionAuthorized: true }), null)
    assert.equal(readAxiomFoundationStatus({ ...raw, learnedChatToGraph: true }), null)
    assert.equal(readAxiomFoundationStatus({ ...raw, wasmWebGpuBundle: true }), null)
  })
})

test('POST /api/axiom/frontier validates graph, computes exact plan, and fails closed', async () => {
  await withServer(async base => {
    const badType = await fetch(`${base}/api/axiom/frontier`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'not-json',
    })
    assert.equal(badType.status, 415)

    const validRes = await fetch(`${base}/api/axiom/frontier`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        budgetMs: 5000,
        nodes: [
          { id: 'brand', deps: [], required: [], accepted: [], state: 'pending', estimatedMs: 1000 },
          { id: 'hero', deps: ['brand'], required: [], accepted: [], state: 'pending', estimatedMs: 2000 },
        ],
      }),
    })
    assert.equal(validRes.status, 200)
    const plan = await validRes.json()
    assert.equal(plan.mode, 'exact-bitmask')
    assert.deepEqual(plan.order, ['brand', 'hero'])
    assert.equal(plan.summedCostMs, 3000)
    assert.equal(plan.execution, 'none')
    assert.equal(plan.productionAuthorized, false)

    const cyclic = await fetch(`${base}/api/axiom/frontier`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nodes: [
          { id: 'a', deps: ['b'], required: [], accepted: [], state: 'pending', estimatedMs: 1000 },
          { id: 'b', deps: ['a'], required: [], accepted: [], state: 'pending', estimatedMs: 1000 },
        ],
      }),
    })
    assert.equal(cyclic.status, 400)

    const extraField = await fetch(`${base}/api/axiom/frontier`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nodes: [], prompt: 'should be rejected' }),
    })
    assert.equal(extraField.status, 400)
  })
})

test('POST /api/axiom/instance-descriptor creates immutable descriptor-only bindings', async () => {
  await withServer(async base => {
    const scope = {
      ownerId: 'owner_abc123',
      projectId: 'proj-alpha-01',
      siteId: 'site_xyz789',
      dojoId: 'dojo_inst_01',
      neoId: 'neo_inst_01',
      revisionDigest: 'a'.repeat(64),
    }
    const ok = await fetch(`${base}/api/axiom/instance-descriptor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(scope),
    })
    assert.equal(ok.status, 200)
    const descriptor = await ok.json()
    assert.equal(descriptor.instanceState, 'descriptor-only')
    assert.equal(descriptor.runtime, 'unqualified')
    assert.equal(descriptor.isolation, 'unverified')
    assert.equal(descriptor.execution, 'none')
    assert.deepEqual(descriptor.operations, [])
    assert.equal(descriptor.productionAuthorized, false)
    assert.match(descriptor.bindingDigest, /^[a-f0-9]{64}$/)

    const sameActor = await fetch(`${base}/api/axiom/instance-descriptor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...scope, neoId: scope.dojoId }),
    })
    assert.equal(sameActor.status, 400)

    const unknown = await fetch(`${base}/api/axiom/unknown`)
    assert.equal(unknown.status, 404)

    // Existing /api/ai compatibility boundary stays 503.
    const aiEdit = await fetch(`${base}/api/ai/edit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'ignored' }),
    })
    assert.equal(aiEdit.status, 503)
  })
})
