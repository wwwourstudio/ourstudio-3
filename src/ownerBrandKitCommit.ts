import type { ProjectRecord } from './projectStorage'
import {
  BRAND_KIT_LEAF,
  checkBrandKitCandidate,
  exactBrandKitBinding,
  validExistingBrandKit,
  type BrandKitChoices,
  type BrandKitWorkflowBinding,
} from './brandKitWorkflow'
import { checkBrandParameters, type BrandParameterDraft } from './brandKitParameters'
import { elementGraphReference } from './elementGraph'
import { preparePrivateProject } from './privateProjectManifest'

/** Exact owner CAS save for Site DNA / Brand Kit approval, mirroring saveVerifiedOwnerName.
 * Leaves the caller's draft unchanged if the binding, owner scope, revision, or readback fails. */
export async function saveVerifiedOwnerBrandKit(
  record: ProjectRecord,
  ownerUid: string,
  binding: BrandKitWorkflowBinding,
  msgIndex: number,
  choice: BrandKitChoices | 'existing',
  scopeCurrent: () => boolean,
  save: (next: ProjectRecord) => Promise<{ revision: string }>,
): Promise<{ record: ProjectRecord; changed: boolean; scopeCurrent: boolean }> {
  const ownerScope = `private:${ownerUid}`
  if (!scopeCurrent() || !record.cloudRevision || binding.projectId !== record.id || binding.versionIndex !== record.current) {
    throw new Error('Current private site revision is not confirmed. Your draft remains unchanged.')
  }
  const base = record.versions[record.current]?.site
  if (!base || !(await exactBrandKitBinding(base, record.id, record.current, ownerScope, binding))) {
    throw new Error('Brand Kit review belongs to a different revision or account. Your draft remains unchanged.')
  }
  const msg = record.messages[msgIndex]
  if (!msg?.brandKitWorkflow || msg.brandKitWorkflow.status !== 'pending' || msg.brandKitWorkflow.revision !== binding.revision) {
    throw new Error('This Brand Kit review is no longer pending. Your draft remains unchanged.')
  }

  const checked = choice === 'existing' ? null : checkBrandKitCandidate(base, choice)
  if (choice === 'existing' ? !validExistingBrandKit(base) : !checked?.ready) {
    throw new Error(checked?.errors[0] || 'Brand Kit requirements are not yet satisfied. Your draft remains unchanged.')
  }

  const before = await preparePrivateProject(record)
  if (before.revision !== record.cloudRevision || !scopeCurrent()) {
    throw new Error('Current private revision changed before saving. Wait for sync and retry.')
  }

  const changed = Boolean(checked && JSON.stringify(checked.candidate) !== JSON.stringify(base))
  const previousBindings = record.versions[record.current]?.capabilityBindings
  const nextVersions = changed && checked
    ? [
        ...record.versions,
        {
          site: checked.candidate,
          label: 'Approved Brand Kit',
          time: new Date().toISOString(),
          elementGraph: elementGraphReference(),
          ...(previousBindings ? { capabilityBindings: previousBindings } : {}),
        },
      ]
    : record.versions
  const nextCurrent = changed ? nextVersions.length - 1 : record.current
  const nextMessages = record.messages.map((m, i) =>
    i === msgIndex && m.brandKitWorkflow?.revision === binding.revision
      ? {
          ...m,
          brandKitWorkflow: { ...binding, status: 'approved' as const },
          clarifySubmitted: true,
          reply: checked
            ? 'Brand Kit approved and saved to your private account. Exact static checks passed; rendered browser checks remain separate.'
            : 'Existing Brand Kit confirmed and recorded in your private account. No new version was needed.',
        }
      : m,
  )
  const next: ProjectRecord = {
    ...record,
    versions: nextVersions,
    current: nextCurrent,
    messages: nextMessages,
    updatedAt: new Date().toISOString(),
  }

  const prepared = await preparePrivateProject(next)
  if (!scopeCurrent()) {
    throw new Error('The private workspace changed before Brand Kit save. Your draft remains unchanged.')
  }
  const result = await save(next)
  if (result.revision !== prepared.revision) {
    throw new Error('Private Brand Kit save readback could not be verified. Reload before editing further.')
  }

  // Ensure the approved leaf marker remains explicitly bound in the returned record.
  void BRAND_KIT_LEAF
  return { record: { ...next, cloudRevision: result.revision }, changed, scopeCurrent: scopeCurrent() }
}

/** Exact owner CAS save for inline Site DNA swatch/type/radius parameter edits.
 * Does not require a standalone pending Brand Kit questionnaire card. */
export async function saveVerifiedOwnerBrandParameters(
  record: ProjectRecord,
  ownerUid: string,
  binding: BrandKitWorkflowBinding,
  draft: BrandParameterDraft,
  scopeCurrent: () => boolean,
  save: (next: ProjectRecord) => Promise<{ revision: string }>,
): Promise<{ record: ProjectRecord; changed: boolean; scopeCurrent: boolean }> {
  const ownerScope = `private:${ownerUid}`
  if (!scopeCurrent() || !record.cloudRevision || binding.projectId !== record.id || binding.versionIndex !== record.current) {
    throw new Error('Current private site revision is not confirmed. Your draft remains unchanged.')
  }
  const base = record.versions[record.current]?.site
  if (!base || !(await exactBrandKitBinding(base, record.id, record.current, ownerScope, binding))) {
    throw new Error('Site DNA edit belongs to a different revision or account. Your draft remains unchanged.')
  }
  const checked = checkBrandParameters(base, draft)
  if (!checked.ready) {
    throw new Error(checked.errors[0] || 'Site DNA parameter values are not valid. Your draft remains unchanged.')
  }
  const before = await preparePrivateProject(record)
  if (before.revision !== record.cloudRevision || !scopeCurrent()) {
    throw new Error('Current private revision changed before saving. Wait for sync and retry.')
  }
  const changed = JSON.stringify(checked.candidate) !== JSON.stringify(base)
  if (!changed) {
    return { record, changed: false, scopeCurrent: scopeCurrent() }
  }
  const previousBindings = record.versions[record.current]?.capabilityBindings
  const next: ProjectRecord = {
    ...record,
    versions: [
      ...record.versions,
      {
        site: checked.candidate,
        label: 'Updated Site DNA parameters',
        time: new Date().toISOString(),
        elementGraph: elementGraphReference(),
        ...(previousBindings ? { capabilityBindings: previousBindings } : {}),
      },
    ],
    current: record.versions.length,
    updatedAt: new Date().toISOString(),
  }
  const prepared = await preparePrivateProject(next)
  if (!scopeCurrent()) {
    throw new Error('The private workspace changed before Site DNA save. Your draft remains unchanged.')
  }
  const result = await save(next)
  if (result.revision !== prepared.revision) {
    throw new Error('Private Site DNA save readback could not be verified. Reload before editing further.')
  }
  void BRAND_KIT_LEAF
  return { record: { ...next, cloudRevision: result.revision }, changed: true, scopeCurrent: scopeCurrent() }
}
