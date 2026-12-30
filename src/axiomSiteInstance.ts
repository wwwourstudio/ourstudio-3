/** Canonical 1:1 Axiom Dojo + Neo instance binding contract.
 * Gives the OurStudio host exactly 1 Dojo/Neo instance descriptor and gives every
 * created or built site exactly 1 isolated Dojo instance + 1 isolated Neo instance.
 * Never claims a learned WASM/WebGPU runtime or external LLM fallback is installed. */

import { createReceiptEnvelope, type ReceiptEnvelope } from './receiptEnvelope.ts'
import { sha256 } from './releaseProtocol.ts'

export const AXIOM_INSTANCE_SCHEMA = 'ourstudio.axiom-instance-pair.v1' as const

export type AxiomInstancePair = Readonly<{
  schema: typeof AXIOM_INSTANCE_SCHEMA
  role: 'ourstudio-host' | 'site'
  ownerScope: string
  subjectId: string
  dojoInstanceId: string
  neoInstanceId: string
  runtimeMode: 'local-deterministic-pin'
  learnedRuntimeInstalled: false
  externalLlmFallback: false
  parallelPoolMax: 4
}>

export type SiteInstanceRegistryState = Readonly<{
  host: AxiomInstancePair
  sites: Readonly<Record<string, AxiomInstancePair>>
}>

const SAFE_SCOPE = /^[a-zA-Z0-9_.:@/-]{1,200}$/

async function deterministicId(prefix: 'dojo' | 'neo', role: string, ownerScope: string, subjectId: string) {
  const digest = await sha256(`${AXIOM_INSTANCE_SCHEMA}:${prefix}:${role}:${ownerScope}:${subjectId}`)
  return `${prefix}-${digest.slice(0, 16)}`
}

/** Creates the canonical, immutable 1 Dojo + 1 Neo descriptor for either OurStudio
 * itself or an individual generated site. Shared across restarts deterministically. */
export async function bindAxiomInstancePair(
  role: 'ourstudio-host' | 'site',
  ownerScope: string,
  subjectId: string,
): Promise<AxiomInstancePair> {
  const cleanScope = SAFE_SCOPE.test(ownerScope) ? ownerScope : 'guest'
  const cleanSubject = SAFE_SCOPE.test(subjectId) ? subjectId : 'unknown-site'
  const [dojoInstanceId, neoInstanceId] = await Promise.all([
    deterministicId('dojo', role, cleanScope, cleanSubject),
    deterministicId('neo', role, cleanScope, cleanSubject),
  ])
  return Object.freeze({
    schema: AXIOM_INSTANCE_SCHEMA,
    role,
    ownerScope: cleanScope,
    subjectId: cleanSubject,
    dojoInstanceId,
    neoInstanceId,
    runtimeMode: 'local-deterministic-pin' as const,
    learnedRuntimeInstalled: false as const,
    externalLlmFallback: false as const,
    parallelPoolMax: 4 as const,
  })
}

/** Synchronous deterministic fingerprint used immediately on render before async SHA-256 resolves. */
export function synchronousInstanceHint(role: 'ourstudio-host' | 'site', ownerScope: string, subjectId: string) {
  const seed = `${AXIOM_INSTANCE_SCHEMA}:${role}:${ownerScope}:${subjectId}`
  let h1 = 0x811c9dc5
  let h2 = 0x9e3779b9
  for (let i = 0; i < seed.length; i += 1) {
    const ch = seed.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 0x01000193)
    h2 = Math.imul(h2 ^ ch, 0x85ebca6b)
  }
  const hex = (n: number) => (n >>> 0).toString(16).padStart(8, '0')
  return Object.freeze({
    schema: AXIOM_INSTANCE_SCHEMA,
    role,
    ownerScope,
    subjectId,
    dojoInstanceId: `dojo-${hex(h1)}${hex(h2)}`,
    neoInstanceId: `neo-${hex(h2)}${hex(h1)}`,
    runtimeMode: 'local-deterministic-pin' as const,
    learnedRuntimeInstalled: false as const,
    externalLlmFallback: false as const,
  })
}

/** Verifies every site owns a strictly unique 1 Dojo + 1 Neo pair with no cross-site leakage. */
export function verifyUniqueSiteInstances(
  host: AxiomInstancePair,
  sites: readonly AxiomInstancePair[],
): { ok: true } | { ok: false; reason: string } {
  const seenDojo = new Set<string>([host.dojoInstanceId])
  const seenNeo = new Set<string>([host.neoInstanceId])
  const seenSubjects = new Set<string>()
  for (const pair of sites) {
    if (pair.schema !== AXIOM_INSTANCE_SCHEMA) return { ok: false, reason: 'Invalid instance schema.' }
    if (pair.learnedRuntimeInstalled !== false || pair.externalLlmFallback !== false) {
      return { ok: false, reason: 'Instance pair must not claim unverified learned or LLM runtimes.' }
    }
    if (seenSubjects.has(pair.subjectId)) {
      return { ok: false, reason: `Duplicate binding for site "${pair.subjectId}".` }
    }
    if (seenDojo.has(pair.dojoInstanceId) || seenNeo.has(pair.neoInstanceId)) {
      return { ok: false, reason: `Cross-site Dojo/Neo instance collision detected for "${pair.subjectId}".` }
    }
    seenSubjects.add(pair.subjectId)
    seenDojo.add(pair.dojoInstanceId)
    seenNeo.add(pair.neoInstanceId)
  }
  return { ok: true }
}

/** Emits a tamper-evident receipt binding a site's 1 Dojo + 1 Neo pair to OurStudio's host pair. */
export async function createSiteInstanceReceipt(
  host: AxiomInstancePair,
  sitePair: AxiomInstancePair,
): Promise<ReceiptEnvelope<{ host: AxiomInstancePair; site: AxiomInstancePair }>> {
  const check = verifyUniqueSiteInstances(host, [sitePair])
  if (!check.ok) throw new Error(check.reason)
  return createReceiptEnvelope('codrops-dojo-handoff', `${sitePair.ownerScope}/${sitePair.subjectId}`, {
    host,
    site: sitePair,
  })
}
