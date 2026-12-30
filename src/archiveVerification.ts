// Two-copy independent restore verification gate before cleanup or eviction (P0 · 11).
// Never deletes data or trusts unverified copy metadata.
import { sha256 } from './releaseProtocol.ts'

export type ArchiveTarget = {
  readonly ownerId: string
  readonly projectId: string
  readonly version: number
  readonly contentDigest: string
}

export type VerifiedArchiveCopy = {
  readonly storeId: string
  readonly ownerId: string
  readonly projectId: string
  readonly version: number
  readonly contentDigest: string
  readonly restoredPayload: string
  readonly verifiedAt: string
}

export type TwoCopyGateResult =
  | { readonly allowed: true; readonly stores: readonly [string, string]; readonly contentDigest: string }
  | { readonly allowed: false; readonly reason: string }

const SHA256_RE = /^[a-f0-9]{64}$/
const ID_RE = /^[A-Za-z0-9_.:-]{1,128}$/

async function verifySingleCopy(target: ArchiveTarget, copy: VerifiedArchiveCopy | null | undefined): Promise<string | null> {
  if (!copy || typeof copy !== 'object') return 'missing-copy'
  if (typeof copy.storeId !== 'string' || !ID_RE.test(copy.storeId)) return 'invalid-store-id'
  if (copy.ownerId !== target.ownerId) return 'owner-mismatch'
  if (copy.projectId !== target.projectId) return 'project-mismatch'
  if (!Number.isSafeInteger(copy.version) || copy.version !== target.version) return 'version-mismatch'
  if (!SHA256_RE.test(copy.contentDigest) || copy.contentDigest !== target.contentDigest) return 'digest-mismatch'
  if (typeof copy.restoredPayload !== 'string' || copy.restoredPayload.length === 0) return 'empty-payload'
  if (typeof copy.verifiedAt !== 'string' || !copy.verifiedAt.trim()) return 'missing-verification-timestamp'
  const actualDigest = await sha256(copy.restoredPayload)
  if (actualDigest !== target.contentDigest) return 'payload-integrity-mismatch'
  return null
}

/** Allows cleanup/eviction only when two distinct stores independently restore the exact bytes. */
export async function verifyTwoCopyRestoreGate(
  target: ArchiveTarget,
  copyA: VerifiedArchiveCopy | null | undefined,
  copyB: VerifiedArchiveCopy | null | undefined,
): Promise<TwoCopyGateResult> {
  if (
    !target ||
    !ID_RE.test(target.ownerId) ||
    !ID_RE.test(target.projectId) ||
    !Number.isSafeInteger(target.version) ||
    target.version < 0 ||
    !SHA256_RE.test(target.contentDigest)
  ) {
    return { allowed: false, reason: 'invalid-target' }
  }

  const errA = await verifySingleCopy(target, copyA)
  if (errA) return { allowed: false, reason: `copy-a:${errA}` }
  const errB = await verifySingleCopy(target, copyB)
  if (errB) return { allowed: false, reason: `copy-b:${errB}` }
  if (copyA!.storeId === copyB!.storeId) {
    return { allowed: false, reason: 'duplicate-store' }
  }
  if (copyA!.restoredPayload !== copyB!.restoredPayload) {
    return { allowed: false, reason: 'copy-byte-mismatch' }
  }

  return {
    allowed: true,
    stores: [copyA!.storeId, copyB!.storeId],
    contentDigest: target.contentDigest,
  }
}
