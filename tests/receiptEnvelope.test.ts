import test from 'node:test'
import assert from 'node:assert/strict'
import { createReceiptEnvelope, verifyReceiptEnvelope } from '../src/receiptEnvelope'

test('receiptEnvelope roundtrips validly and rejects tampering', async () => {
  const env = await createReceiptEnvelope('codrops-dojo-handoff', 'guest/proj-1', { count: 2, label: 'ok' })
  const valid = await verifyReceiptEnvelope(env, 'codrops-dojo-handoff', 'guest/proj-1')
  assert.equal(valid.ok, true)

  const wrongScope = await verifyReceiptEnvelope(env, 'codrops-dojo-handoff', 'guest/proj-2')
  assert.equal(wrongScope.ok, false)

  const wrongKind = await verifyReceiptEnvelope(env, 'chat-segment-manifest', 'guest/proj-1')
  assert.equal(wrongKind.ok, false)

  const tampered = { ...env, payload: { count: 99, label: 'ok' } }
  const bad = await verifyReceiptEnvelope(tampered, 'codrops-dojo-handoff', 'guest/proj-1')
  assert.equal(bad.ok, false)
})
