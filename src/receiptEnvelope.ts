import { canonicalJson, sha256 } from './releaseProtocol.ts'

export const RECEIPT_ENVELOPE_VERSION = 1 as const

export type ReceiptKind =
  | 'codrops-dojo-handoff'
  | 'codrops-split-eval'
  | 'vault-two-copy-restore'
  | 'chat-segment-manifest'
  | 'brand-kit-owner-commit'

export type ReceiptEnvelope<T = unknown> = Readonly<{
  schema: 'ourstudio.receipt-envelope.v1'
  version: typeof RECEIPT_ENVELOPE_VERSION
  kind: ReceiptKind
  scope: string
  recordedAt: string
  payload: T
  payloadDigest: string
  envelopeDigest: string
}>

const SAFE_SCOPE = /^[a-zA-Z0-9_.:@/-]{1,200}$/
const HEX_64 = /^[a-f0-9]{64}$/

/** Wraps structured audit data in a tamper-evident canonical JSON + SHA-256 envelope.
 * Never grants authorization; callers must validate owner/runtime scope independently. */
export async function createReceiptEnvelope<T>(
  kind: ReceiptKind,
  scope: string,
  payload: T,
  recordedAt = new Date().toISOString(),
): Promise<ReceiptEnvelope<T>> {
  if (!SAFE_SCOPE.test(scope)) {
    throw new Error('Invalid receipt scope identifier.')
  }
  const canonicalPayload = canonicalJson(payload)
  const payloadDigest = await sha256(canonicalPayload)
  const header = {
    schema: 'ourstudio.receipt-envelope.v1' as const,
    version: RECEIPT_ENVELOPE_VERSION,
    kind,
    scope,
    recordedAt,
    payloadDigest,
  }
  const envelopeDigest = await sha256(canonicalJson(header))
  return Object.freeze({
    ...header,
    payload,
    envelopeDigest,
  })
}

/** Independently recomputes both payloadDigest and envelopeDigest to detect tampering or drift. */
export async function verifyReceiptEnvelope<T>(
  input: unknown,
  expectedKind?: ReceiptKind,
  expectedScope?: string,
): Promise<{ ok: true; envelope: ReceiptEnvelope<T> } | { ok: false; reason: string }> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, reason: 'Receipt envelope must be a plain object.' }
  }
  const raw = input as Record<string, unknown>
  if (raw.schema !== 'ourstudio.receipt-envelope.v1' || raw.version !== RECEIPT_ENVELOPE_VERSION) {
    return { ok: false, reason: 'Unsupported receipt envelope version.' }
  }
  if (typeof raw.kind !== 'string' || typeof raw.scope !== 'string' || typeof raw.recordedAt !== 'string') {
    return { ok: false, reason: 'Receipt envelope metadata is missing or invalid.' }
  }
  if (!SAFE_SCOPE.test(raw.scope)) {
    return { ok: false, reason: 'Receipt envelope scope is invalid.' }
  }
  if (expectedKind && raw.kind !== expectedKind) {
    return { ok: false, reason: `Expected receipt kind "${expectedKind}", received "${raw.kind}".` }
  }
  if (expectedScope && raw.scope !== expectedScope) {
    return { ok: false, reason: 'Receipt envelope scope mismatch.' }
  }
  if (!HEX_64.test(String(raw.payloadDigest ?? '')) || !HEX_64.test(String(raw.envelopeDigest ?? ''))) {
    return { ok: false, reason: 'Receipt envelope digests are malformed.' }
  }
  let computedPayloadDigest: string
  try {
    computedPayloadDigest = await sha256(canonicalJson(raw.payload))
  } catch {
    return { ok: false, reason: 'Receipt payload could not be canonically serialized.' }
  }
  if (computedPayloadDigest !== raw.payloadDigest) {
    return { ok: false, reason: 'Receipt payload digest mismatch.' }
  }
  const computedEnvelopeDigest = await sha256(
    canonicalJson({
      schema: raw.schema,
      version: raw.version,
      kind: raw.kind,
      scope: raw.scope,
      recordedAt: raw.recordedAt,
      payloadDigest: raw.payloadDigest,
    }),
  )
  if (computedEnvelopeDigest !== raw.envelopeDigest) {
    return { ok: false, reason: 'Receipt envelope digest mismatch.' }
  }
  return { ok: true, envelope: raw as unknown as ReceiptEnvelope<T> }
}
