// Source-pinned adapter for Axiom integrations/website-orchestration-v1/evidence-frontier.mjs.
// Pure deterministic local receipt verification and contradiction quarantine; no model, network, or production authority.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { AXIOM_PLAN_BLOB, TEMPLATE_SHA } from '../plannerContract.ts'
const AXIOM_EVIDENCE_BLOB='67051edd3748fbe1fc14f15ca339de0d79cfa78c' as const
const AXIOM_EVIDENCE_SHA='9c96b3d4f74d002dd0d49d9d2c0694477738da7992b31419237421b28351e1fa' as const

const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex')
const gitBlobSha1 = (data: Buffer) => createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex')

type EvidenceModule = typeof import('./axiom/evidence-frontier.mjs')
type EvidencePlanner = ReturnType<EvidenceModule['createEvidencePlanner']>

export type EvidencePins = {
  planBlobOk: boolean
  evidenceBlobOk: boolean
  evidenceShaOk: boolean
  templateShaOk: boolean
  valid: boolean
}

let cachedModule: EvidenceModule | null = null
let cachedPins: EvidencePins = {
  planBlobOk: false,
  evidenceBlobOk: false,
  evidenceShaOk: false,
  templateShaOk: false,
  valid: false,
}

try {
  const planBytes = readFileSync(new URL('./axiom/plan.mjs', import.meta.url))
  const evidenceBytes = readFileSync(new URL('./axiom/evidence-frontier.mjs', import.meta.url))
  const templateBytes = readFileSync(new URL('./axiom/saved-templates.json', import.meta.url))

  const planBlobOk = gitBlobSha1(planBytes) === AXIOM_PLAN_BLOB
  const evidenceBlobOk = gitBlobSha1(evidenceBytes) === AXIOM_EVIDENCE_BLOB
  const evidenceShaOk = sha256(evidenceBytes) === AXIOM_EVIDENCE_SHA
  const templateShaOk = sha256(templateBytes) === TEMPLATE_SHA
  const valid = planBlobOk && evidenceBlobOk && evidenceShaOk && templateShaOk

  cachedPins = { planBlobOk, evidenceBlobOk, evidenceShaOk, templateShaOk, valid }
  if (valid) {
    cachedModule = await import('./axiom/evidence-frontier.mjs')
  }
} catch {
  cachedModule = null
}

export function getAxiomEvidencePins(): EvidencePins {
  return { ...cachedPins }
}

export function evidenceFrontierEnabled(): boolean {
  return cachedPins.valid && cachedModule !== null
}

export type EvidenceScope = {
  siteId: string
  principalId: string
  dojoId: string
  manifestDigest: string
}

export type EvidencePlannerArgs = {
  registry: { snapshot(token: string): EvidenceScope | null }
  readReceipt(id: string): Record<string, unknown> | null
  findPremise?(scope: EvidenceScope, graphId: string, premise: string): string | null
}

export type EvidenceReviewNode = {
  id: string
  kind: string
  goal: string
  claim: string
  producer: string
  deps: string[]
  required: string[]
  childOf: string | null
}

export type EvidenceGraph = {
  id: string
  revision: number
  nodes: EvidenceReviewNode[]
  premises: string[]
  checks: string[]
  failures: string[]
}

export function createPinnedEvidencePlanner(args: EvidencePlannerArgs): EvidencePlanner {
  if (!evidenceFrontierEnabled() || !cachedModule) {
    throw new Error('Axiom evidence-frontier module failed pin verification.')
  }
  return (cachedModule.createEvidencePlanner as (a: EvidencePlannerArgs) => EvidencePlanner)(args)
}

export function computePinnedClaimBinding(
  scope: EvidenceScope,
  graph: EvidenceGraph,
  node: EvidenceReviewNode,
  assumptionReceipts: Array<string | null>,
  depReceipts: Array<string | null>,
): string {
  if (!evidenceFrontierEnabled() || !cachedModule) {
    throw new Error('Axiom evidence-frontier module failed pin verification.')
  }
  return (cachedModule.claimBinding as (
    s: EvidenceScope,
    g: EvidenceGraph,
    n: EvidenceReviewNode,
    a: Array<string | null>,
    d: Array<string | null>,
  ) => string)(scope, graph, node, assumptionReceipts, depReceipts)
}
