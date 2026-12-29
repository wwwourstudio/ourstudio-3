import type {DependencyCompileResult, DepNode} from './dependencyMap'

export type MapTodoState = 'error' | 'warning' | 'checking' | 'clear'
export type MapTodoItem = {
  nodeId: string
  label: string
  path: string[]
  state: MapTodoState
  errors: number
  warnings: number
  checking: boolean
}

/** A current-graph projection only: direct issues (one row per node, no roll-up duplication),
 * and terminal nodes whose current static checks have no issue. Nothing is persisted or
 * inferred from selection, timers, prior repairs, aggregate statuses or a progress animation. */
export function projectMapTodo(tree: DependencyCompileResult, observedCheckingId?: string | null) {
  const open: MapTodoItem[] = []
  const clear: MapTodoItem[] = []
  const seen = new Set<string>()
  const walk = (node: DepNode, ancestors: string[]) => {
    if (seen.has(node.id)) return
    seen.add(node.id)
    const errors = node.issues.filter(issue => issue.severity === 'error').length
    const warnings = node.issues.filter(issue => issue.severity === 'warning').length
    const checking = node.id === observedCheckingId && node.children.length === 0
    const state: MapTodoState | null = errors ? 'error' : warnings ? 'warning' : checking ? 'checking'
      : node.children.length === 0 && node.status === 'ok' && node.ownStatus === 'ok' ? 'clear' : null
    if (state) {
      const item: MapTodoItem = {nodeId: node.id, label: node.label, path: ancestors, state, errors, warnings, checking}
      ;(state === 'clear' ? clear : open).push(item)
    }
    const path = node.id === tree.root.id ? ancestors : [...ancestors, node.label]
    for (const child of node.children) walk(child, path)
  }
  // Recompute from current graph; its direct issue order is stable through category sorting.
  walk(tree.root, [])
  const rank: Record<MapTodoState, number> = {error: 0, warning: 1, checking: 2, clear: 3}
  open.sort((a, b) => rank[a.state] - rank[b.state])
  return {open, clear,
    errors: open.reduce((sum, row) => sum + row.errors, 0),
    warnings: open.reduce((sum, row) => sum + row.warnings, 0)}
}
