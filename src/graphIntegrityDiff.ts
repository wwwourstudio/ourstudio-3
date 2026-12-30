// Canonical nested graph integrity validator and exact before/after leaf diff.
// Separates containment hierarchy (parentId) from directed prerequisite DAG (dependsOn).
// Pure deterministic logic; no model claims, mutations, or private payload leakage.
import { canonicalJson, sha256 } from './releaseProtocol.ts'

export type CanonicalGraphNode = {
  readonly id: string
  readonly kind: string
  readonly parentId: string | null
  readonly dependsOn: readonly string[]
  readonly value: unknown
}

export type ValidatedGraph = {
  readonly valid: true
  readonly topologicalOrder: readonly string[]
  readonly containmentOrder: readonly string[]
  readonly nodeDigests: Readonly<Record<string, string>>
  readonly graphDigest: string
}

export type InvalidGraph = {
  readonly valid: false
  readonly errors: readonly string[]
}

export type GraphDiff = {
  readonly beforeDigest: string
  readonly afterDigest: string
  readonly added: readonly string[]
  readonly removed: readonly string[]
  readonly changed: readonly string[]
  readonly unchanged: readonly string[]
  readonly unchangedVerified: boolean
}

const VALID_ID = /^[A-Za-z0-9_.:/-]{1,160}$/

/** Validates containment hierarchy and prerequisite DAG independently with cycle detection. */
export async function validateCanonicalGraph(
  nodes: readonly CanonicalGraphNode[],
  maxNodes = 2048,
): Promise<ValidatedGraph | InvalidGraph> {
  const errors: string[] = []
  if (!Array.isArray(nodes) || nodes.length > maxNodes) {
    return { valid: false, errors: ['Graph exceeds allowed node bound or is not an array.'] }
  }

  const byId = new Map<string, CanonicalGraphNode>()
  for (const node of nodes) {
    if (!node || typeof node.id !== 'string' || !VALID_ID.test(node.id)) {
      errors.push('Invalid node id.')
      continue
    }
    if (byId.has(node.id)) {
      errors.push(`Duplicate node id: ${node.id}`)
      continue
    }
    if (typeof node.kind !== 'string' || !node.kind.trim()) {
      errors.push(`Missing kind for node: ${node.id}`)
    }
    if (node.parentId !== null && (typeof node.parentId !== 'string' || !VALID_ID.test(node.parentId))) {
      errors.push(`Invalid parentId for node: ${node.id}`)
    }
    if (!Array.isArray(node.dependsOn)) {
      errors.push(`Invalid dependsOn for node: ${node.id}`)
    }
    byId.set(node.id, node)
  }

  if (errors.length > 0) return { valid: false, errors }

  // 1. Validate containment hierarchy (parentId links, no cycles).
  const children = new Map<string | null, string[]>()
  for (const node of nodes) {
    if (node.parentId !== null) {
      if (node.parentId === node.id || !byId.has(node.parentId)) {
        errors.push(`Missing or self parentId '${node.parentId}' on '${node.id}'.`)
        continue
      }
    }
    const list = children.get(node.parentId) ?? []
    list.push(node.id)
    children.set(node.parentId, list)
  }
  const containmentOrder: string[] = []
  const queueContainment = [...(children.get(null) ?? [])].sort()
  while (queueContainment.length > 0) {
    const id = queueContainment.shift()!
    containmentOrder.push(id)
    const kids = [...(children.get(id) ?? [])].sort()
    queueContainment.push(...kids)
  }
  if (containmentOrder.length !== nodes.length && errors.length === 0) {
    errors.push('Containment hierarchy contains a cycle or disconnected parent link.')
  }

  // 2. Validate directed prerequisite DAG (dependsOn links, Kahn topological order).
  const indegree = new Map<string, number>()
  const dependents = new Map<string, string[]>()
  for (const node of nodes) {
    const seen = new Set<string>()
    for (const dep of node.dependsOn) {
      if (typeof dep !== 'string' || !byId.has(dep)) {
        errors.push(`Missing prerequisite '${String(dep)}' on '${node.id}'.`)
        continue
      }
      if (dep === node.id) {
        errors.push(`Self prerequisite on '${node.id}'.`)
        continue
      }
      if (seen.has(dep)) {
        errors.push(`Duplicate prerequisite '${dep}' on '${node.id}'.`)
        continue
      }
      seen.add(dep)
      const list = dependents.get(dep) ?? []
      list.push(node.id)
      dependents.set(dep, list)
    }
    indegree.set(node.id, seen.size)
  }

  if (errors.length > 0) return { valid: false, errors }

  const topologicalOrder: string[] = []
  const ready = [...indegree.entries()]
    .filter(([, deg]) => deg === 0)
    .map(([id]) => id)
    .sort()

  while (ready.length > 0) {
    const id = ready.shift()!
    topologicalOrder.push(id)
    const nextIds = [...(dependents.get(id) ?? [])].sort()
    for (const nextId of nextIds) {
      const nextDeg = (indegree.get(nextId) ?? 0) - 1
      indegree.set(nextId, nextDeg)
      if (nextDeg === 0) {
        ready.push(nextId)
        ready.sort()
      }
    }
  }

  if (topologicalOrder.length !== nodes.length) {
    return { valid: false, errors: ['Prerequisite DAG contains a cycle.'] }
  }

  const nodeDigests: Record<string, string> = {}
  for (const id of [...byId.keys()].sort()) {
    const n = byId.get(id)!
    nodeDigests[id] = await sha256(
      canonicalJson({
        id: n.id,
        kind: n.kind,
        parentId: n.parentId,
        dependsOn: [...n.dependsOn].sort(),
        value: n.value,
      }),
    )
  }

  const graphDigest = await sha256(canonicalJson(nodeDigests))
  return {
    valid: true,
    topologicalOrder,
    containmentOrder,
    nodeDigests: Object.freeze(nodeDigests),
    graphDigest,
  }
}

/** Computes exact before/after leaf diff and checks every unchanged leaf digest matches. */
export function diffValidatedGraphs(before: ValidatedGraph, after: ValidatedGraph): GraphDiff {
  const beforeIds = Object.keys(before.nodeDigests)
  const afterIds = Object.keys(after.nodeDigests)
  const beforeSet = new Set(beforeIds)
  const afterSet = new Set(afterIds)

  const added: string[] = []
  const removed: string[] = []
  const changed: string[] = []
  const unchanged: string[] = []

  for (const id of afterIds) {
    if (!beforeSet.has(id)) {
      added.push(id)
    } else if (before.nodeDigests[id] !== after.nodeDigests[id]) {
      changed.push(id)
    } else {
      unchanged.push(id)
    }
  }
  for (const id of beforeIds) {
    if (!afterSet.has(id)) removed.push(id)
  }

  added.sort()
  removed.sort()
  changed.sort()
  unchanged.sort()

  const unchangedVerified = unchanged.every(
    id => before.nodeDigests[id] === after.nodeDigests[id],
  )

  return {
    beforeDigest: before.graphDigest,
    afterDigest: after.graphDigest,
    added,
    removed,
    changed,
    unchanged,
    unchangedVerified,
  }
}
