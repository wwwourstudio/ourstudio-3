import test from 'node:test'
import assert from 'node:assert/strict'
import { assignDeterministicSplit, runCodropsParallelHarness } from '../src/codropsParallelHarness'
import { verifyReceiptEnvelope } from '../src/receiptEnvelope'

const sampleRecord = (id: string, licenseStatus: string, stage: string, prereqs: string[] = []) => ({
  cardId: id,
  pageShard: 1,
  title: `Record ${id}`,
  creator: 'author',
  tutorialUrl: `https://example.com/${id}`,
  codeUrl: `https://github.com/example/${id}`,
  codeHostClass: 'github',
  licenseStatus,
  stage,
  prerequisiteIds: prereqs,
  attemptNumber: 1,
  instanceId: `inst-${id}`,
  heldOutCheckDigest: null,
  evidenceNote: 'metadata only',
})

test('assignDeterministicSplit is stable for identical cardId', async () => {
  const a = await assignDeterministicSplit('card-alpha')
  const b = await assignDeterministicSplit('card-alpha')
  assert.equal(a, b)
  assert.ok(['train', 'test', 'held-out'].includes(a))
})

test('runCodropsParallelHarness gates unlicensed records and emits verifiable Dojo handoff receipt', async () => {
  const records = [
    sampleRecord('mit-1', 'mit-pinned', 'rights-approved'),
    sampleRecord('unverified-1', 'unverified', 'reference-only'),
  ]
  const res = await runCodropsParallelHarness(records, {
    scope: 'guest/proj-1',
    runtimeQualified: true,
    concurrency: 2,
  })
  assert.equal(res.notes.length, 1)
  assert.equal(res.handoff.payload.rightsBlockedCount, 1)
  assert.equal(res.handoff.payload.negativeControlSummary.passed, 1)
  const check = await verifyReceiptEnvelope(res.handoff, 'codrops-dojo-handoff', 'guest/proj-1')
  assert.equal(check.ok, true)
})

test('runCodropsParallelHarness excludes prerequisite cycles into rejection ledger', async () => {
  const records = [
    sampleRecord('cyc-a', 'mit-pinned', 'rights-approved', ['cyc-b']),
    sampleRecord('cyc-b', 'mit-pinned', 'rights-approved', ['cyc-a']),
  ]
  const res = await runCodropsParallelHarness(records, {
    scope: 'guest/proj-cycle',
    runtimeQualified: true,
    concurrency: 2,
  })
  assert.equal(res.notes.length, 0)
  assert.ok(res.rejections.some(r => r.stage === 'dag-cycle'))
})
