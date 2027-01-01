import {DOJO_RUNTIME_NODE_ID,DOJO_UNAVAILABLE} from '../dojoCapabilities'
import {sectionLabels,type SectionId} from '../builderData'
import type {DepNode,DepStatus,DependencyCompileResult} from './types'

export function finalizeNode(
  partial: Omit<DepNode, 'status' | 'ownStatus' | 'issueCount' | 'errorCount' | 'warningCount'>,
): DepNode {
  const children = partial.children.map(child => finalizeNode(child))
  const ownErrors = partial.issues.filter(i => i.severity === 'error').length
  const ownWarnings = partial.issues.filter(i => i.severity === 'warning').length
  const ownStatus: DepStatus = ownErrors > 0 ? 'error' : ownWarnings > 0 ? 'warning' : 'ok'

  const childErrors = children.reduce((sum, c) => sum + c.errorCount, 0)
  const childWarnings = children.reduce((sum, c) => sum + c.warningCount, 0)
  const errorCount = ownErrors + childErrors
  const warningCount = ownWarnings + childWarnings
  const status: DepStatus = errorCount > 0 ? 'error' : warningCount > 0 ? 'warning' : 'ok'

  return {
    ...partial,
    children,
    ownStatus,
    status,
    errorCount,
    warningCount,
    issueCount: errorCount + warningCount,
  }
}

/** Isolated editor-service dependency, not part of a generated customer site or its compiler. */
export function buildDojoRuntimeDiagnostic(): DependencyCompileResult {
  const leaf = finalizeNode({
    id: DOJO_RUNTIME_NODE_ID, label: 'Dojo runtime', sublabel: 'Qualified private runtime required',
    kind: 'leaf', children: [], issues: [{ id: DOJO_RUNTIME_NODE_ID, severity: 'error',
      code: 'DOJO_RUNTIME_UNAVAILABLE', message: DOJO_UNAVAILABLE, fixLabel: 'Connect a qualified runtime' }],
  })
  const root = finalizeNode({ id: 'site-root', label: 'Editor services', sublabel: 'Axiom / Dojo',
    kind: 'site', issues: [], children: [leaf] })
  return { root, nodeMap: { [root.id]: root, [leaf.id]: root.children[0] },
    parentMap: { [root.id]: null, [leaf.id]: root.id }, totalNodes: 2, errorCount: 1, warningCount: 0, okCount: 0, compiled: false }
}

export function indexDependencyTree(root:DepNode):DependencyCompileResult {
  const nodeMap: Record<string, DepNode> = {}
  const parentMap: Record<string, string | null> = {}
  let totalNodes = 0
  let okCount = 0

  const indexTree = (node: DepNode, parentId: string | null) => {
    totalNodes += 1
    if (node.status === 'ok') okCount += 1
    nodeMap[node.id] = node
    parentMap[node.id] = parentId
    for (const child of node.children) {
      indexTree(child, node.id)
    }
  }
  indexTree(root, null)

  return {
    root,
    nodeMap,
    parentMap,
    totalNodes,
    errorCount: root.errorCount,
    warningCount: root.warningCount,
    okCount,
    compiled: root.errorCount === 0,
  }
}

/**
 * Returns the full path from root down to the deepest failing node (error preferred over warning).
 */
export function findFailingLeafPath(
  root: DepNode,
  includeWarnings = false,
): string[] | null {
  const matches = (s: DepStatus) => s === 'error' || (includeWarnings && s === 'warning')
  if (!matches(root.status)) return null

  const path: string[] = [root.id]
  let current = root
  while (current.children.length > 0) {
    // Prefer child with errors first, then warnings
    const errChild = current.children.find(c => c.status === 'error')
    const warnChild = includeWarnings ? current.children.find(c => c.status === 'warning') : undefined
    const next = errChild ?? warnChild
    if (!next) break
    path.push(next.id)
    current = next
  }
  return path
}


export function getNodeAncestors(parentMap: Record<string, string | null>, nodeId: string): string[] {
  const chain: string[] = []
  let cur: string | null = nodeId
  while (cur) {
    chain.unshift(cur)
    cur = parentMap[cur] ?? null
  }
  return chain
}

export function sectionLabelForNode(sec: SectionId): string {
  return sectionLabels[sec]
}
