import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildCodropsCurriculumSummary,
  canExecuteCodropsRecord,
  CODROPS_ARCHIVE_SUMMARY,
  CODROPS_INVENTORY_STATUS,
  CODROPS_V2_CATALOG_SUMMARY,
  evaluateCodropsBatch,
  filterCodropsRecords,
  validateCodropsRecord,
} from '../src/codropsCurriculum.ts'

const validRecord = (overrides: Record<string, unknown> = {}) => ({
  cardId: 'card-001',
  pageShard: 1,
  title: 'Ink Shader Study',
  creator: 'Test Creator',
  tutorialUrl: 'https://tympanus.net/codrops/2026/01/01/ink-shader-study/',
  codeUrl: 'https://github.com/example/ink-shader-study',
  codeHostClass: 'github',
  licenseStatus: 'mit-pinned',
  stage: 'rights-approved',
  prerequisiteIds: [],
  attemptNumber: 1,
  instanceId: 'inst-card-001-a1',
  heldOutCheckDigest: null,
  evidenceNote: 'Metadata only; no tutorial body stored.',
  ...overrides,
})

test('codrops summary preserves exact Dec 30 provenance constants and pinned motion leaves', () => {
  const summary = buildCodropsCurriculumSummary()
  assert.equal(summary.status, CODROPS_INVENTORY_STATUS)
  assert.equal(summary.holdLifted, true)
  assert.equal(summary.neoRuntimeQualified, false)
  assert.equal(CODROPS_ARCHIVE_SUMMARY.pages, 26)
  assert.equal(CODROPS_ARCHIVE_SUMMARY.liveCards, 1137)
  assert.equal(CODROPS_ARCHIVE_SUMMARY.tutorialLinkedCards, 261)
  assert.equal(CODROPS_ARCHIVE_SUMMARY.distinctTutorialUrls, 258)
  assert.equal(CODROPS_ARCHIVE_SUMMARY.githubTutorialLinks, 208)
  assert.equal(CODROPS_ARCHIVE_SUMMARY.shardsAreActiveInstances, false)
  assert.equal(CODROPS_ARCHIVE_SUMMARY.archiveInstalled, false)
  assert.equal(CODROPS_ARCHIVE_SUMMARY.archiveZipSha256, '97945b11af6d16dde57ef24377894d227eb0cb75859b52fc593686a3f87bfa5b')

  assert.equal(CODROPS_V2_CATALOG_SUMMARY.records, 17)
  assert.equal(CODROPS_V2_CATALOG_SUMMARY.nodes, 295)
  assert.equal(CODROPS_V2_CATALOG_SUMMARY.scopedCpuKernels, 4)
  assert.equal(CODROPS_V2_CATALOG_SUMMARY.referenceOnlyRecords, 13)
  assert.equal(CODROPS_V2_CATALOG_SUMMARY.sha256, '08d211ce878072d7930d90239c1af31ea96d06559e7ffff282d80cd983b813c7')
  assert.equal(summary.activePinnedLeaves.length, 2)
  assert.equal(summary.activePinnedLeaves.every(leaf => leaf.license === 'MIT' && leaf.canonicalExecution === false && leaf.publishAuthorized === false), true)
  assert.equal(summary.companionOnlyRecipes.length, 2)
})

test('validateCodropsRecord rejects unverified elevation, invalid shards, and missing digest on verified stage', () => {
  assert.equal(validateCodropsRecord(validRecord()).ok, true)
  assert.equal(validateCodropsRecord(validRecord({ creator: null })).ok, true)
  assert.equal(validateCodropsRecord(validRecord({ pageShard: 27 })).ok, false)
  assert.equal(validateCodropsRecord(validRecord({ pageShard: 0 })).ok, false)
  assert.equal(validateCodropsRecord(validRecord({ licenseStatus: 'unverified', stage: 'rights-approved' })).ok, false)
  assert.equal(validateCodropsRecord(validRecord({ licenseStatus: 'restricted', stage: 'verified', heldOutCheckDigest: 'a'.repeat(64) })).ok, false)
  assert.equal(validateCodropsRecord(validRecord({ stage: 'verified', heldOutCheckDigest: null })).ok, false)
  assert.equal(validateCodropsRecord(validRecord({ stage: 'verified', heldOutCheckDigest: 'b'.repeat(64) })).ok, true)
})

test('evaluateCodropsBatch enforces unique cardId, unique instanceId even on shared URLs, and DAG acyclicity', () => {
  const sharedUrl = 'https://tympanus.net/codrops/2026/01/01/shared-tutorial/'
  const okBatch = evaluateCodropsBatch([
    validRecord({ cardId: 'card-a', instanceId: 'inst-a-1', tutorialUrl: sharedUrl }),
    validRecord({ cardId: 'card-b', instanceId: 'inst-b-1', tutorialUrl: sharedUrl, prerequisiteIds: ['card-a'] }),
  ])
  assert.equal(okBatch.ok, true)
  assert.equal(okBatch.records.length, 2)

  const dupInstance = evaluateCodropsBatch([
    validRecord({ cardId: 'card-a', instanceId: 'inst-shared', tutorialUrl: sharedUrl }),
    validRecord({ cardId: 'card-b', instanceId: 'inst-shared', tutorialUrl: sharedUrl }),
  ])
  assert.equal(dupInstance.ok, false)
  assert.deepEqual(dupInstance.duplicateInstanceIds, ['inst-shared'])

  const missingPrereq = evaluateCodropsBatch([
    validRecord({ cardId: 'card-a', instanceId: 'inst-a-1', prerequisiteIds: ['missing-node'] }),
  ])
  assert.equal(missingPrereq.ok, false)
  assert.equal(missingPrereq.missingPrerequisites.length, 1)

  const cycle = evaluateCodropsBatch([
    validRecord({ cardId: 'card-a', instanceId: 'inst-a-1', prerequisiteIds: ['card-b'] }),
    validRecord({ cardId: 'card-b', instanceId: 'inst-b-1', prerequisiteIds: ['card-a'] }),
  ])
  assert.equal(cycle.ok, false)
  assert.equal(cycle.cycles.length, 1)
})

test('canExecuteCodropsRecord fails closed on missing runtime, unverified license, or flagged/unavailable source', () => {
  const approved = validateCodropsRecord(validRecord())
  assert.equal(approved.ok, true)
  if (!approved.ok) return

  assert.equal(canExecuteCodropsRecord(approved.record, false).allowed, false)
  assert.equal(canExecuteCodropsRecord(approved.record, true).allowed, true)

  const unverified = validateCodropsRecord(validRecord({ licenseStatus: 'unverified', stage: 'reference-only', codeHostClass: 'codepen' }))
  assert.equal(unverified.ok, true)
  if (!unverified.ok) return
  assert.equal(canExecuteCodropsRecord(unverified.record, true).allowed, false)

  const flagged = validateCodropsRecord(validRecord({ codeHostClass: 'codesandbox-flagged' }))
  assert.equal(flagged.ok, true)
  if (!flagged.ok) return
  assert.equal(canExecuteCodropsRecord(flagged.record, true).allowed, false)
})

test('filterCodropsRecords filters by stage, hostGroup, and query with explicit lock reasons', () => {
  const batch = evaluateCodropsBatch([
    validRecord({ cardId: 'gh-1', instanceId: 'i-1', title: 'Ink Reveal', codeHostClass: 'github', licenseStatus: 'mit-pinned', stage: 'runtime-blocked' }),
    validRecord({ cardId: 'cp-1', instanceId: 'i-2', title: 'CodePen Study', codeHostClass: 'codepen', licenseStatus: 'unverified', stage: 'reference-only' }),
    validRecord({ cardId: 'fl-1', instanceId: 'i-3', title: 'Flagged Sandbox', codeHostClass: 'codesandbox-flagged', licenseStatus: 'unverified', stage: 'reference-only' }),
  ])
  assert.equal(batch.ok, true)

  assert.equal(filterCodropsRecords(batch.records, { stage: 'runtime-blocked' }).length, 1)
  assert.equal(filterCodropsRecords(batch.records, { hostGroup: 'github' }).length, 1)
  assert.equal(filterCodropsRecords(batch.records, { hostGroup: 'codepen-other' }).length, 1)
  assert.equal(filterCodropsRecords(batch.records, { hostGroup: 'flagged-missing' }).length, 1)
  assert.equal(filterCodropsRecords(batch.records, { query: 'ink' }).length, 1)
  const locked = filterCodropsRecords(batch.records, { stage: 'runtime-blocked' }, false)[0]
  assert.equal(locked.allowed, false)
  assert.match(locked.lockReason ?? '', /No qualified Neo/)
})
