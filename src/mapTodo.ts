import type {DependencyCompileResult, DepNode} from './dependencyMap'
import {isOwnerAssumption,routineDependency,type HumanWorkOptions} from './humanDependencyWork'

export type MapTodoState = 'error' | 'warning' | 'assumption' | 'approval' | 'checking' | 'clear' | 'feature'
export type MapTodoItem = {
  nodeId: string
  label: string
  path: string[]
  state: MapTodoState
  errors: number
  warnings: number
  assumptions:number
  approvals:number
  checking: boolean
}

/** A current-graph projection only: direct issues (one row per node, no roll-up duplication),
 * and terminal nodes whose current static checks have no issue. Nothing is persisted or
 * inferred from selection, timers, prior repairs, aggregate statuses or a progress animation. */
export function projectMapTodo(tree: DependencyCompileResult, observedCheckingId?: string | null,options:HumanWorkOptions={}) {
  const open: MapTodoItem[] = []
  const clear: MapTodoItem[] = []
  const automatic: MapTodoItem[]=[]
  const seen = new Set<string>()
  const walk = (node: DepNode, ancestors: string[]) => {
    if (seen.has(node.id)) return
    seen.add(node.id)
    const approvals=options.approved&&(node.elementId==='about-body'||node.elementId==='footer-tagline')&&node.issues.length>0&&node.issues.every(i=>i.code==='EMPTY_COPY')?node.issues.length:0
    const assumptions=node.issues.filter(issue=>isOwnerAssumption(issue,node,options.approved)).length
    const measured=node.issues.filter(issue=>!isOwnerAssumption(issue,node,options.approved)&&!approvals)
    const errors = measured.filter(issue => issue.severity === 'error').length
    const warnings = measured.filter(issue => issue.severity === 'warning').length
    const checking = node.id === observedCheckingId && node.children.length === 0
    const state: MapTodoState | null = errors ? 'error' : assumptions ? 'assumption' : approvals ? 'approval' : warnings ? 'warning' : checking ? 'checking'
      : node.children.length === 0 && node.status === 'ok' && node.ownStatus === 'ok' ? 'clear' : null
    if (state) {
      const item: MapTodoItem = {nodeId: node.id, label: node.label, path: ancestors, state, errors, warnings, assumptions, approvals, checking}
      ;(state==='clear'?clear:routineDependency(node,options)||state==='checking'?automatic:open).push(item)
    }
    const path = node.id === tree.root.id ? ancestors : [...ancestors, node.label]
    for (const child of node.children) walk(child, path)
  }
  // Recompute from current graph; its direct issue order is stable through category sorting.
  walk(tree.root, [])
  const rank: Record<MapTodoState, number> = {error: 0, assumption: 1, approval:2, warning: 3, checking: 4, clear: 5,feature:2}
  open.sort((a, b) => rank[a.state] - rank[b.state])
  return {open, clear, automatic,
    assumptions:open.reduce((sum,row)=>sum+row.assumptions,0),approvals:open.reduce((sum,row)=>sum+row.approvals,0),
    errors: open.reduce((sum, row) => sum + row.errors, 0),
    warnings: open.reduce((sum, row) => sum + row.warnings, 0)}
}
/** User-facing To-do is requested additions, approvals and owner facts.
 * Measured failures/routine repairs remain in the same dependency graph and
 * Errors diagnostics; they are never presented as work the owner must fix. */
export function projectFeatureTodo(tree:DependencyCompileResult,observedCheckingId?:string|null,options:HumanWorkOptions={}){
 const todo=projectMapTodo(tree,observedCheckingId,options)
 const additions:MapTodoItem[]=todo.open.filter(row=>tree.nodeMap[row.nodeId]?.issues.some(issue=>issue.code==='DOJO_DECLARED')).map(row=>({...row,state:'feature',errors:0,warnings:0,assumptions:0}))
 const added=new Set(additions.map(r=>r.nodeId)),open=[...todo.open.filter(row=>(row.state==='assumption'||row.state==='approval')&&!added.has(row.nodeId)),...additions]
 return {...todo,open,automatic:[] as MapTodoItem[],assumptions:open.reduce((n,r)=>n+r.assumptions,0),approvals:open.reduce((n,r)=>n+r.approvals,0),errors:0,warnings:0,featureIds:additions.map(r=>r.nodeId)}
}
