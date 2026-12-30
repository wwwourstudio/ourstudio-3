/** Pure DAG validation and topological planning kernel shared across
 * element graphs, Codrops curriculum batches, and local Matrix scheduling. */

export type DagNode<Id extends string = string> = {
  id: Id
  deps: readonly Id[]
}

export type DagMissingDep<Id extends string = string> = {
  nodeId: Id
  missingId: Id
}

export type DagVerification<Id extends string = string> = {
  ok: boolean
  order: Id[]
  depthById: Map<Id, number>
  criticalPathUnits: number
  duplicates: Id[]
  missingDeps: DagMissingDep<Id>[]
  cycles: Id[][]
  duplicateEdges: Array<{ nodeId: Id; depId: Id }>
}

/** Validates uniqueness, missing dependencies, duplicate edges, and acyclicity,
 * returning a deterministic topological order and critical-path depth. */
export function verifyDag<Id extends string>(nodes: readonly DagNode<Id>[]): DagVerification<Id> {
  const byId = new Map<Id, DagNode<Id>>()
  const duplicates: Id[] = []
  const duplicateEdges: Array<{ nodeId: Id; depId: Id }> = []
  const missingDeps: DagMissingDep<Id>[] = []

  for (const node of nodes) {
    if (!node || typeof node.id !== 'string' || !node.id || !Array.isArray(node.deps)) {
      continue
    }
    if (byId.has(node.id)) {
      duplicates.push(node.id)
      continue
    }
    byId.set(node.id, node)
  }

  for (const node of byId.values()) {
    const seen = new Set<Id>()
    for (const dep of node.deps) {
      if (seen.has(dep)) {
        duplicateEdges.push({ nodeId: node.id, depId: dep })
        continue
      }
      seen.add(dep)
      if (!byId.has(dep)) {
        missingDeps.push({ nodeId: node.id, missingId: dep })
      }
    }
  }

  // 0 = unvisited, 1 = visiting, 2 = visited
  const state = new Map<Id, 0 | 1 | 2>()
  const stack: Id[] = []
  const cycles: Id[][] = []
  const order: Id[] = []
  const depthById = new Map<Id, number>()

  const visit = (id: Id) => {
    state.set(id, 1)
    stack.push(id)
    const node = byId.get(id)
    let maxParentDepth = 0
    if (node) {
      for (const dep of node.deps) {
        if (!byId.has(dep)) continue
        const status = state.get(dep) ?? 0
        if (status === 0) {
          visit(dep)
          maxParentDepth = Math.max(maxParentDepth, depthById.get(dep) ?? 1)
        } else if (status === 1) {
          const start = stack.indexOf(dep)
          cycles.push([...stack.slice(start), dep])
        } else {
          maxParentDepth = Math.max(maxParentDepth, depthById.get(dep) ?? 1)
        }
      }
    }
    stack.pop()
    state.set(id, 2)
    depthById.set(id, 1 + maxParentDepth)
    order.push(id)
  }

  for (const id of byId.keys()) {
    if ((state.get(id) ?? 0) === 0) visit(id)
  }

  let criticalPathUnits = 0
  for (const depth of depthById.values()) {
    if (depth > criticalPathUnits) criticalPathUnits = depth
  }

  return {
    ok:
      duplicates.length === 0 &&
      duplicateEdges.length === 0 &&
      missingDeps.length === 0 &&
      cycles.length === 0 &&
      byId.size === nodes.length,
    order,
    depthById,
    criticalPathUnits,
    duplicates,
    missingDeps,
    cycles,
    duplicateEdges,
  }
}

/** Verifies strict input order where every dependency must appear earlier in the list. */
export function verifyTopologicalInputOrder<Id extends string>(nodes: readonly DagNode<Id>[]) {
  const depth = new Map<Id, number>()
  const checks: Id[] = []
  let criticalPathUnits = 0

  for (const node of nodes) {
    if (
      !node ||
      typeof node.id !== 'string' ||
      !node.id ||
      !Array.isArray(node.deps) ||
      depth.has(node.id) ||
      new Set(node.deps).size !== node.deps.length ||
      node.deps.some(dep => !depth.has(dep))
    ) {
      return null
    }
    const d = 1 + Math.max(0, ...node.deps.map(dep => depth.get(dep)!))
    depth.set(node.id, d)
    checks.push(node.id)
    criticalPathUnits = Math.max(criticalPathUnits, d)
  }

  return { checks, depthById: depth, criticalPathUnits }
}
