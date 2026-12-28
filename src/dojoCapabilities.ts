// OurStudio's source-side Dojo discovery contract. No model or live runtime is installed here.
export const DOJO_PROTOCOL = 'ourstudio.dojo.compatibility.v1' as const
export const AXIOM_SOURCE_PIN = 'c2cbb6109e4cbb66a634839ea9ac7df28638344c' as const

export const DOJO_OPERATIONS = {
  '/plan': 'site-builder',
  '/expand-graph': 'site-builder',
  '/edit': 'site-builder',
  '/next-steps': 'site-builder',
  '/fix-leaf': 'site-builder',
  '/images': 'photo',
  '/media/image': 'photo',
  '/media/edit': 'photo',
  '/logo-svg': 'photo',
  '/chat': 'chat',
  '/video': 'video',
} as const
export type DojoOperation = keyof typeof DOJO_OPERATIONS
export type DojoCapability = (typeof DOJO_OPERATIONS)[DojoOperation]

const FAMILIES = ['chat', 'site-builder', 'photo', 'video'] as const
export const DOJO_RUNTIME_NODE_ID = 'leaf-dojo-runtime' as const
export const DOJO_UNAVAILABLE = 'Dojo is not connected to a qualified private runtime for this capability. Manual editing is still available.'

export function isDojoOperation(path: string): path is DojoOperation {
  return Object.prototype.hasOwnProperty.call(DOJO_OPERATIONS, path)
}

export function dojoStatus() {
  return {
    protocol: DOJO_PROTOCOL,
    axiomSourcePin: AXIOM_SOURCE_PIN,
    sourceAdapter: 'installed' as const,
    runtime: 'unavailable' as const,
    execution: 'none' as const,
    productionAuthorized: false as const,
    capabilities: FAMILIES.map(id => ({
      id,
      status: 'unavailable' as const,
      operations: (Object.keys(DOJO_OPERATIONS) as DojoOperation[]).filter(op => DOJO_OPERATIONS[op] === id),
    })),
  }
}
export type DojoStatus = ReturnType<typeof dojoStatus>

export function readDojoStatus(value: unknown): DojoStatus | null {
  // This read is an informational compatibility check, NOT identity, access or qualification.
  if (!value || typeof value !== 'object') return null
  const x = value as Record<string, unknown>
  const expected = dojoStatus()
  if (x.protocol !== expected.protocol || x.axiomSourcePin !== expected.axiomSourcePin ||
      x.sourceAdapter !== 'installed' || x.runtime !== 'unavailable' ||
      x.execution !== 'none' || x.productionAuthorized !== false ||
      !Array.isArray(x.capabilities) || x.capabilities.length !== expected.capabilities.length) return null
  for (const cap of expected.capabilities) {
    const matching = x.capabilities.filter(row => row && typeof row === 'object' && row.id === cap.id)
    if (matching.length !== 1 || matching[0].status !== 'unavailable' ||
        !Array.isArray(matching[0].operations) ||
        matching[0].operations.length !== cap.operations.length ||
        cap.operations.some(op => !matching[0].operations.includes(op))) return null
  }
  return expected
}

export function unavailableOperation(op: DojoOperation) {
  return { error: DOJO_UNAVAILABLE, provider: 'axiom-dojo' as const, status: 'unavailable' as const,
    capability: DOJO_OPERATIONS[op], operation: op, execution: 'none' as const,
    productionAuthorized: false as const }
}
