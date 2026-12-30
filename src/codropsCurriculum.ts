import { RECIPES } from './capabilities/verifiedMotion/registry.ts'
import { CAPABILITIES } from '../kits/axiom-site-dojo-scoped-companion-v1/capability-catalog.mjs'
import { verifyDag } from './dagKernel.ts'

export const CODROPS_INVENTORY_STATUS = 'hold-lifted-awaiting-archive-and-runtime' as const

export const CODROPS_ARCHIVE_SUMMARY = Object.freeze({
  pages: 26,
  pageSize: 44,
  lastPageCount: 37,
  liveCards: 1137,
  tutorialLinkedCards: 261,
  distinctTutorialUrls: 258,
  codeIconCards: 1066,
  codeOrDownloadCards: 1134,
  githubTutorialLinks: 208,
  missingCreators: 2,
  omittedCodeSandboxQueries: 1,
  unavailableAdminPaths: 1,
  archiveZipSha256: '97945b11af6d16dde57ef24377894d227eb0cb75859b52fc593686a3f87bfa5b',
  archiveInstalled: false,
  shardsAreActiveInstances: false as const,
})

export const CODROPS_V2_CATALOG_SUMMARY = Object.freeze({
  records: 17,
  nodes: 295,
  sha256: '08d211ce878072d7930d90239c1af31ea96d06559e7ffff282d80cd983b813c7',
  scopedCpuKernels: 4,
  cpuKernelNames: Object.freeze(['Ghost Trails', 'Architecture Pixel', 'cursor field', 'Square Lens'] as const),
  referenceOnlyRecords: 13,
  shapeAwareAsciiSeparate: true as const,
  catalogInstalled: false,
})

export type CodropsCodeHostClass =
  | 'github'
  | 'codepen'
  | 'webflow'
  | 'codesandbox-flagged'
  | 'download'
  | 'unavailable'

export type CodropsLicenseStatus =
  | 'mit-pinned'
  | 'reviewed-original'
  | 'unverified'
  | 'restricted'

export type CodropsRecordStage =
  | 'reference-only'
  | 'rights-approved'
  | 'runtime-blocked'
  | 'verified'

export type CodropsCurriculumRecord = Readonly<{
  cardId: string
  pageShard: number
  title: string
  creator: string | null
  tutorialUrl: string
  codeUrl: string | null
  codeHostClass: CodropsCodeHostClass
  licenseStatus: CodropsLicenseStatus
  stage: CodropsRecordStage
  prerequisiteIds: readonly string[]
  attemptNumber: number
  instanceId: string
  heldOutCheckDigest: string | null
  evidenceNote: string
}>

const SAFE_ID = /^[A-Za-z0-9._-]{1,128}$/
const HEX_64 = /^[a-f0-9]{64}$/
const ALLOWED_HOSTS = new Set<CodropsCodeHostClass>([
  'github',
  'codepen',
  'webflow',
  'codesandbox-flagged',
  'download',
  'unavailable',
])
const ALLOWED_LICENSES = new Set<CodropsLicenseStatus>([
  'mit-pinned',
  'reviewed-original',
  'unverified',
  'restricted',
])
const ALLOWED_STAGES = new Set<CodropsRecordStage>([
  'reference-only',
  'rights-approved',
  'runtime-blocked',
  'verified',
])

const isHttpUrl = (value: unknown): value is string => {
  if (typeof value !== 'string' || value.length > 500) return false
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

/** Validates a single metadata-only Codrops curriculum record. Never stores raw tutorial bodies or code. */
export function validateCodropsRecord(
  input: unknown,
): { ok: true; record: CodropsCurriculumRecord } | { ok: false; errors: string[] } {
  const errors: string[] = []
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['Record must be a plain object.'] }
  }
  const r = input as Record<string, unknown>

  if (typeof r.cardId !== 'string' || !SAFE_ID.test(r.cardId)) {
    errors.push('cardId must be a safe identifier (1-128 chars).')
  }
  if (
    typeof r.pageShard !== 'number' ||
    !Number.isInteger(r.pageShard) ||
    r.pageShard < 1 ||
    r.pageShard > CODROPS_ARCHIVE_SUMMARY.pages
  ) {
    errors.push(`pageShard must be an integer between 1 and ${CODROPS_ARCHIVE_SUMMARY.pages}.`)
  }
  if (typeof r.title !== 'string' || r.title.trim().length < 1 || r.title.length > 200) {
    errors.push('title must be a non-empty string up to 200 characters.')
  }
  if (r.creator !== null && (typeof r.creator !== 'string' || r.creator.trim().length < 1 || r.creator.length > 160)) {
    errors.push('creator must be null (when absent on source) or a non-empty string up to 160 chars.')
  }
  if (!isHttpUrl(r.tutorialUrl)) {
    errors.push('tutorialUrl must be an absolute http(s) URL.')
  }
  if (r.codeUrl !== null && !isHttpUrl(r.codeUrl)) {
    errors.push('codeUrl must be null or an absolute http(s) URL.')
  }
  if (!ALLOWED_HOSTS.has(r.codeHostClass as CodropsCodeHostClass)) {
    errors.push('codeHostClass is invalid.')
  }
  if (!ALLOWED_LICENSES.has(r.licenseStatus as CodropsLicenseStatus)) {
    errors.push('licenseStatus is invalid.')
  }
  if (!ALLOWED_STAGES.has(r.stage as CodropsRecordStage)) {
    errors.push('stage is invalid.')
  }
  if (
    !Array.isArray(r.prerequisiteIds) ||
    r.prerequisiteIds.some(id => typeof id !== 'string' || !SAFE_ID.test(id))
  ) {
    errors.push('prerequisiteIds must be an array of safe identifiers.')
  }
  if (typeof r.attemptNumber !== 'number' || !Number.isInteger(r.attemptNumber) || r.attemptNumber < 1) {
    errors.push('attemptNumber must be a positive integer.')
  }
  if (typeof r.instanceId !== 'string' || !SAFE_ID.test(r.instanceId)) {
    errors.push('instanceId must be a unique safe identifier per card attempt.')
  }
  if (r.heldOutCheckDigest !== null && (typeof r.heldOutCheckDigest !== 'string' || !HEX_64.test(r.heldOutCheckDigest))) {
    errors.push('heldOutCheckDigest must be null or a 64-char lowercase SHA-256 hex digest.')
  }
  if (typeof r.evidenceNote !== 'string' || r.evidenceNote.length > 300) {
    errors.push('evidenceNote must be a string up to 300 characters.')
  }

  // Reject unverified/restricted records trying to claim verified status.
  if (
    (r.licenseStatus === 'unverified' || r.licenseStatus === 'restricted') &&
    (r.stage === 'rights-approved' || r.stage === 'verified')
  ) {
    errors.push('Unverified or restricted records must remain reference-only or runtime-blocked.')
  }
  if (r.stage === 'verified' && !HEX_64.test(String(r.heldOutCheckDigest ?? ''))) {
    errors.push('Verified records require a 64-char SHA-256 heldOutCheckDigest.')
  }

  if (errors.length > 0) return { ok: false, errors }

  const prereqs = Object.freeze([...new Set(r.prerequisiteIds as string[])])
  return {
    ok: true,
    record: Object.freeze({
      cardId: r.cardId as string,
      pageShard: r.pageShard as number,
      title: (r.title as string).trim(),
      creator: r.creator === null ? null : (r.creator as string).trim(),
      tutorialUrl: r.tutorialUrl as string,
      codeUrl: r.codeUrl as string | null,
      codeHostClass: r.codeHostClass as CodropsCodeHostClass,
      licenseStatus: r.licenseStatus as CodropsLicenseStatus,
      stage: r.stage as CodropsRecordStage,
      prerequisiteIds: prereqs,
      attemptNumber: r.attemptNumber as number,
      instanceId: r.instanceId as string,
      heldOutCheckDigest: r.heldOutCheckDigest as string | null,
      evidenceNote: r.evidenceNote as string,
    }),
  }
}

/** Fail-closed execution gate. Shared URLs never merge card job/instance identities. */
export function canExecuteCodropsRecord(
  record: CodropsCurriculumRecord,
  runtimeQualified: boolean,
): { allowed: true } | { allowed: false; reason: string } {
  if (!runtimeQualified) {
    return { allowed: false, reason: 'No qualified Neo tutorial/source-graph runtime is installed.' }
  }
  if (record.codeHostClass === 'unavailable' || record.codeHostClass === 'codesandbox-flagged') {
    return { allowed: false, reason: 'Source reference is unavailable or flagged; kept reference-only.' }
  }
  if (record.licenseStatus !== 'mit-pinned' && record.licenseStatus !== 'reviewed-original') {
    return { allowed: false, reason: 'License is not reviewed as MIT-pinned or original; kept reference-only.' }
  }
  if (record.stage !== 'rights-approved' && record.stage !== 'verified') {
    return { allowed: false, reason: `Record stage "${record.stage}" is not cleared for execution.` }
  }
  return { allowed: true }
}

/** Validates uniqueness of card IDs and per-attempt instance IDs plus prerequisite DAG acyclicity. */
export function evaluateCodropsBatch(inputs: readonly unknown[]): {
  ok: boolean
  records: CodropsCurriculumRecord[]
  errors: string[]
  duplicateCardIds: string[]
  duplicateInstanceIds: string[]
  missingPrerequisites: Array<{ cardId: string; missingId: string }>
  cycles: string[][]
} {
  const records: CodropsCurriculumRecord[] = []
  const errors: string[] = []
  const seenCards = new Set<string>()
  const seenInstances = new Set<string>()
  const duplicateCardIds: string[] = []
  const duplicateInstanceIds: string[] = []

  for (let i = 0; i < inputs.length; i += 1) {
    const res = validateCodropsRecord(inputs[i])
    if (!res.ok) {
      errors.push(...res.errors.map(err => `Record[${i}]: ${err}`))
      continue
    }
    const rec = res.record
    if (seenCards.has(rec.cardId)) {
      duplicateCardIds.push(rec.cardId)
      errors.push(`Duplicate cardId "${rec.cardId}".`)
    } else {
      seenCards.add(rec.cardId)
    }
    if (seenInstances.has(rec.instanceId)) {
      duplicateInstanceIds.push(rec.instanceId)
      errors.push(`Duplicate instanceId "${rec.instanceId}". Each card attempt requires its own instance.`)
    } else {
      seenInstances.add(rec.instanceId)
    }
    records.push(rec)
  }

  const dag = verifyDag(
    records.map(rec => ({ id: rec.cardId, deps: rec.prerequisiteIds })),
  )
  const missingPrerequisites = dag.missingDeps.map(dep => {
    errors.push(`Card "${dep.nodeId}" references missing prerequisite "${dep.missingId}".`)
    return { cardId: dep.nodeId, missingId: dep.missingId }
  })
  const cycles = dag.cycles.map(cycle => {
    const involved = cycle[0] ?? 'unknown'
    errors.push(`Prerequisite cycle detected involving "${involved}".`)
    return cycle
  })

  return {
    ok: errors.length === 0,
    records,
    errors,
    duplicateCardIds,
    duplicateInstanceIds,
    missingPrerequisites,
    cycles,
  }
}

export function buildCodropsCurriculumSummary() {
  return Object.freeze({
    status: CODROPS_INVENTORY_STATUS,
    holdLifted: true as const,
    archive: CODROPS_ARCHIVE_SUMMARY,
    v2Catalog: CODROPS_V2_CATALOG_SUMMARY,
    activePinnedLeaves: Object.freeze(
      RECIPES.map(recipe =>
        Object.freeze({
          id: recipe.id,
          reference: recipe.reference,
          referencePin: recipe.referencePin,
          sourceDigest: recipe.sourceDigest,
          license: recipe.referenceLicense,
          canonicalExecution: recipe.canonicalExecution,
          publishAuthorized: recipe.publishAuthorized,
        }),
      ),
    ),
    companionOnlyRecipes: Object.freeze(
      CAPABILITIES.map(cap =>
        Object.freeze({
          id: cap.id,
          node: cap.node,
          sourceSha: cap.sourceSha,
          workerSha: cap.workerSha,
        }),
      ),
    ),
    neoRuntimeQualified: false as const,
  })
}

export type CodropsRecordFilter = {
  stage?: CodropsRecordStage | 'all'
  hostGroup?: 'all' | 'github' | 'codepen-other' | 'flagged-missing'
  query?: string
}

/** Read-only client filter returning matching records with their exact missing-gate reason. */
export function filterCodropsRecords(
  records: readonly CodropsCurriculumRecord[],
  filter: CodropsRecordFilter,
  runtimeQualified = false,
): Array<{ record: CodropsCurriculumRecord; allowed: boolean; lockReason: string | null }> {
  const q = (filter.query ?? '').trim().toLowerCase()
  const hostGroup = filter.hostGroup ?? 'all'
  const stage = filter.stage ?? 'all'

  return records
    .filter(record => {
      if (stage !== 'all' && record.stage !== stage) return false
      if (hostGroup === 'github' && record.codeHostClass !== 'github') return false
      if (
        hostGroup === 'codepen-other' &&
        record.codeHostClass !== 'codepen' &&
        record.codeHostClass !== 'webflow' &&
        record.codeHostClass !== 'download'
      ) {
        return false
      }
      if (
        hostGroup === 'flagged-missing' &&
        record.codeHostClass !== 'codesandbox-flagged' &&
        record.codeHostClass !== 'unavailable'
      ) {
        return false
      }
      if (q && !`${record.title} ${record.cardId} ${record.creator ?? ''}`.toLowerCase().includes(q)) {
        return false
      }
      return true
    })
    .map(record => {
      const gate = canExecuteCodropsRecord(record, runtimeQualified)
      return {
        record,
        allowed: gate.allowed,
        lockReason: gate.allowed ? null : gate.reason,
      }
    })
}
