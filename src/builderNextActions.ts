import type { ChecklistItem, ProjectChecklist } from './projectChecklist'
import type { DependencyCompileResult } from './dependencyMap'
import { RESPONSIVE_LEAF_ID } from './responsiveVerification'

export type BuilderNextAction =
  | { key:string; label:string; detail:string; kind:'required'; item:ChecklistItem }
  | { key:string; label:string; detail:string; kind:'inspect'; nodeId:string }

/** Prioritize exact unfinished actions. Fill spare slots only with optional,
 * current graph inspection actions (never claim there is an issue or send a prompt). */
export function builderNextActions(checklist:ProjectChecklist, graph?:DependencyCompileResult, pageId?:string, running=false):BuilderNextAction[] {
  if(running)return []
  const result:BuilderNextAction[]=[]
  const seen=new Set<string>()
  for(const item of checklist.items){
    const action=item.action
    if(!action||item.state==='unavailable'||action.kind==='composer'||action.kind==='review-release')continue
    const key=action.kind==='map'?'node:'+action.nodeId:action.kind==='responsive'?'node:'+RESPONSIVE_LEAF_ID:JSON.stringify(action)
    if(seen.has(key))continue
    seen.add(key)
    result.push({key:item.key,label:item.label,detail:item.detail,kind:'required',item})
    if(result.length===4)return result
  }
  if(!graph)return result
  const page=pageId?graph.nodeMap['page-'+pageId]:undefined
  const candidates=[
    [page?.id, page?'Inspect '+page.label+' layout':undefined],
    ['group-header','Inspect navigation'],
    ['group-footer','Inspect footer'],
    ['leaf-body-style','Inspect typography'],
    [RESPONSIVE_LEAF_ID,'Inspect responsive layout'],
    ['leaf-brand-kit','Inspect shared styles'],
  ] as const
  for(const [id,label] of candidates){
    if(!id||!label||!graph.nodeMap[id]||seen.has('node:'+id))continue
    // Inspection is voluntary, not an additional inferred required task.
    seen.add('node:'+id)
    result.push({key:'inspect:'+id,label,detail:'Optional review of '+graph.nodeMap[id].label+' in the current dependency map.',kind:'inspect',nodeId:id})
    if(result.length===4)break
  }
  return result
}
