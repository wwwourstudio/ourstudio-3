// Read-only browser client for additive /api/axiom foundation routes.
// Never sends raw prompts, private site contents, or credentials.
import {
  SITE_DOJO_INSTANCE_SCHEMA,
  type SiteDojoInstanceDescriptor,
  type SiteDojoScope,
} from './siteDojoInstance.ts'

export const AXIOM_FOUNDATION_PROTOCOL = 'ourstudio.axiom-foundation.v1' as const

export type AxiomFoundationStatus = {
  protocol: typeof AXIOM_FOUNDATION_PROTOCOL
  axiomSourcePin: string
  runtime: 'deterministic-foundation-only'
  execution: 'none'
  productionAuthorized: false
  learnedChatToGraph: false
  wasmWebGpuBundle: false
  evidenceFrontier: {
    enabled: boolean
    pins: {
      planBlobOk: boolean
      evidenceBlobOk: boolean
      evidenceShaOk: boolean
      templateShaOk: boolean
      valid: boolean
    }
  }
  frontierOptimizer: {
    schema: string
    limits: {
      nodes: number
      edges: number
      exactUnfinished: number
      maxCostMs: number
      maxPremises: number
    }
    execution: 'none'
  }
  instanceDescriptor: {
    schema: typeof SITE_DOJO_INSTANCE_SCHEMA
    instanceState: 'descriptor-only'
    runtime: 'unqualified'
    isolation: 'unverified'
    execution: 'none'
  }
  imageExperiment: {
    enabled: boolean
    weightsVerified: boolean
    weightsSha256: string
    scope: string
    photorealistic: false
  }
  ownerLocalLedger: {
    available: false
    scope: 'offline-cli-qualification-only'
  }
}

export function readAxiomFoundationStatus(value: unknown): AxiomFoundationStatus | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const v = value as Record<string, unknown>
  if (
    v.protocol !== AXIOM_FOUNDATION_PROTOCOL ||
    v.runtime !== 'deterministic-foundation-only' ||
    v.execution !== 'none' ||
    v.productionAuthorized !== false ||
    v.learnedChatToGraph !== false ||
    v.wasmWebGpuBundle !== false ||
    typeof v.axiomSourcePin !== 'string'
  ) {
    return null
  }
  const ev = v.evidenceFrontier as Record<string, unknown> | undefined
  const pins = ev?.pins as Record<string, unknown> | undefined
  const opt = v.frontierOptimizer as Record<string, unknown> | undefined
  const limits = opt?.limits as Record<string, unknown> | undefined
  const inst = v.instanceDescriptor as Record<string, unknown> | undefined
  const img = v.imageExperiment as Record<string, unknown> | undefined
  const ledger = v.ownerLocalLedger as Record<string, unknown> | undefined
  if (
    !ev || typeof ev.enabled !== 'boolean' ||
    !pins || typeof pins.planBlobOk !== 'boolean' || typeof pins.evidenceBlobOk !== 'boolean' ||
    typeof pins.evidenceShaOk !== 'boolean' || typeof pins.templateShaOk !== 'boolean' || typeof pins.valid !== 'boolean' ||
    !opt || typeof opt.schema !== 'string' || opt.execution !== 'none' ||
    !limits || typeof limits.nodes !== 'number' || typeof limits.exactUnfinished !== 'number' ||
    !inst || inst.schema !== SITE_DOJO_INSTANCE_SCHEMA || inst.instanceState !== 'descriptor-only' || inst.execution !== 'none' ||
    !img || typeof img.enabled !== 'boolean' || typeof img.weightsVerified !== 'boolean' || img.photorealistic !== false ||
    !ledger || ledger.available !== false
  ) {
    return null
  }
  return value as AxiomFoundationStatus
}

export async function discoverAxiomFoundation(signal?: AbortSignal): Promise<AxiomFoundationStatus | null> {
  try {
    const res = await fetch('/api/axiom/status', { method: 'GET', cache: 'no-store', signal })
    if (!res.ok) return null
    return readAxiomFoundationStatus(await res.json())
  } catch (err) {
    if (signal?.aborted) throw err
    return null
  }
}

export async function requestAxiomInstanceDescriptor(
  scope: SiteDojoScope,
  signal?: AbortSignal,
): Promise<SiteDojoInstanceDescriptor | null> {
  try {
    const res = await fetch('/api/axiom/instance-descriptor', {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(scope),
      signal,
    })
    if (!res.ok) return null
    const data = await res.json() as Partial<SiteDojoInstanceDescriptor>
    if (
      data.schema !== SITE_DOJO_INSTANCE_SCHEMA ||
      data.instanceState !== 'descriptor-only' ||
      data.execution !== 'none' ||
      data.productionAuthorized !== false ||
      typeof data.bindingDigest !== 'string'
    ) {
      return null
    }
    return data as SiteDojoInstanceDescriptor
  } catch (err) {
    if (signal?.aborted) throw err
    return null
  }
}
