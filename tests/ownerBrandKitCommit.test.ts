import assert from 'node:assert/strict'
import test from 'node:test'
import { original } from '../src/builderData'
import { bindBrandKit, type BrandKitChoices } from '../src/brandKitWorkflow'
import { saveVerifiedOwnerBrandKit } from '../src/ownerBrandKitCommit'
import { preparePrivateProject } from '../src/privateProjectManifest'
import type { ProjectRecord } from '../src/projectStorage'

const missingSite = () => ({
  ...structuredClone(original),
  branding: { wordmarkOnly: true },
  textOverrides: { brand: '' },
})

const validChoices = (): BrandKitChoices => ({
  palette: 'editorial-pine',
  font: 'playfair-dm',
  buttons: 'soft',
  mark: { kind: 'wordmark', text: 'Verified Owner Brand' },
})

async function makeRecord(ownerUid: string): Promise<{ record: ProjectRecord; binding: Awaited<ReturnType<typeof bindBrandKit>> }> {
  const site = missingSite()
  const binding = await bindBrandKit(site, 'proj-owner-brand', 0, `private:${ownerUid}`)
  const base: ProjectRecord = {
    id: 'proj-owner-brand',
    name: 'Owner Site',
    updatedAt: '2026-12-30T10:00:00.000Z',
    versions: [{ site, label: 'Initial' }],
    current: 0,
    messages: [{ prompt: '', reply: 'Review Brand Kit', brandKitWorkflow: binding, clarifySubmitted: false }],
  }
  const prepared = await preparePrivateProject(base)
  return { record: { ...base, cloudRevision: prepared.revision }, binding }
}

test('saveVerifiedOwnerBrandKit commits atomically with exact readback digest', async () => {
  const { record, binding } = await makeRecord('uid-owner-1')
  const captured: { next?: ProjectRecord } = {}

  const result = await saveVerifiedOwnerBrandKit(
    record,
    'uid-owner-1',
    binding,
    0,
    validChoices(),
    () => true,
    async next => {
      captured.next = next
      return { revision: (await preparePrivateProject(next)).revision }
    },
  )

  assert.equal(result.changed, true)
  assert.equal(result.scopeCurrent, true)
  assert.equal(result.record.current, 1)
  assert.equal(result.record.messages[0].brandKitWorkflow?.status, 'approved')
  assert.equal(result.record.versions[1].site.textOverrides.brand, 'Verified Owner Brand')
  assert.equal(captured.next?.messages[0].brandKitWorkflow?.status, 'approved')
  // Original input record remains unmodified.
  assert.equal(record.current, 0)
  assert.equal(record.messages[0].brandKitWorkflow?.status, 'pending')
})

test('saveVerifiedOwnerBrandKit rejects wrong owner, stale revision, and readback mismatch without mutating draft', async () => {
  const { record, binding } = await makeRecord('uid-owner-1')
  let saveCalls = 0

  await assert.rejects(() =>
    saveVerifiedOwnerBrandKit(record, 'uid-other', binding, 0, validChoices(), () => true, async next => {
      saveCalls += 1
      return { revision: (await preparePrivateProject(next)).revision }
    }),
  )
  assert.equal(saveCalls, 0)

  await assert.rejects(() =>
    saveVerifiedOwnerBrandKit(
      { ...record, cloudRevision: '0'.repeat(64) },
      'uid-owner-1',
      binding,
      0,
      validChoices(),
      () => true,
      async next => {
        saveCalls += 1
        return { revision: (await preparePrivateProject(next)).revision }
      },
    ),
  )
  assert.equal(saveCalls, 0)

  await assert.rejects(() =>
    saveVerifiedOwnerBrandKit(record, 'uid-owner-1', binding, 0, validChoices(), () => true, async () => {
      saveCalls += 1
      return { revision: 'f'.repeat(64) }
    }),
  )
  assert.equal(saveCalls, 1)
  assert.equal(record.current, 0)
  assert.equal(record.messages[0].brandKitWorkflow?.status, 'pending')
})
