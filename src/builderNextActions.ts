import type { ChecklistItem, ProjectChecklist } from './projectChecklist'
import type { DependencyCompileResult, DepNode } from './dependencyMap'
import {getActivePage,type Site} from './builderData'
import { mapLeafAction } from './mapLeafAction'
import { RESPONSIVE_LEAF_ID } from './responsiveVerification'

export type BuilderNextAction = { key:string; label:string; detail:string; kind:'required'; item:ChecklistItem }

/** Normal prompt pills only represent unresolved owner assumptions. Never create tasks from healthy
 * leaves or pending automatic checks just to fill four slots. */
export function builderNextActions(checklist:ProjectChecklist, _graph?:DependencyCompileResult, pageId?:string, running=false):BuilderNextAction[] {
  if(running)return []
  const result:BuilderNextAction[]=[]
  const seen=new Set<string>()
  const nodePage=(id:string)=>{let n=_graph?.nodeMap[id];const seen=new Set<string>();while(n&&!seen.has(n.id)){if(n.pageId)return n.pageId;seen.add(n.id);const p=_graph?.parentMap[n.id];n=p?_graph?.nodeMap[p]:undefined}return undefined}
  const currentPage=(item:ChecklistItem)=>Boolean(pageId&&item.action?.kind==='map'&&(nodePage(item.action.nodeId)===pageId||item.action.nodeId.startsWith('leaf-'+pageId+'-')))
  // Equal-priority questions for the visible page should precede unrelated shared/footer leaves.
  const ordered=pageId?[...checklist.items].sort((a,b)=>a.priority-b.priority||Number(currentPage(b))-Number(currentPage(a))):checklist.items
  for(const item of ordered){
    const action=item.action
    if(item.taskKind!=='assumption'||!action||action.kind==='composer'||action.kind==='review-release')continue
    if(pageId&&action.kind==='map'&&nodePage(action.nodeId)&&nodePage(action.nodeId)!==pageId)continue
    const key=item.key.startsWith('node:')?item.key:action.kind==='map'?'node:'+action.nodeId:action.kind==='responsive'?'node:'+RESPONSIVE_LEAF_ID:JSON.stringify(action)
    if(seen.has(key))continue
    seen.add(key)
    result.push({key:item.key,label:item.label,detail:item.detail,kind:'required',item})
    if(result.length===4)break
  }
  return result
}

/** Chat suggestions reuse the same exact capability classification as the Map,
 * but never implicitly navigate it or attempt an unsupported repair. */
export function nextLeafAction(site:Site,node:DepNode,options:{local:boolean;approved:boolean}){
 const action=mapLeafAction(site,node,options)
 if(!action)return {kind:'inspect' as const,detail:'Current static leaf has no recorded issue; browser and service evidence remain separate.'}
 if(action.kind==='restore'&&!options.local)return {kind:'review' as const,detail:'This account repair needs qualified private staging. No local or remote repair was started.'}
 if(action.kind==='local'||action.kind==='restore'||action.kind==='answer'||action.kind==='brand'||action.kind==='responsive')return {kind:action.kind,detail:action.detail}
 return {kind:'review' as const,detail:action.detail}
}

export type BuilderDraftSuggestion={key:string;label:string;prompt:string}
/** Optional, contextual draft prompts. These are not required work or
 * executable model claims; the user must separately review/send the text. */
export function builderDraftSuggestions(site:Site,limit=4):BuilderDraftSuggestion[]{
 if(limit<=0||site.buildPhase==='awaiting-clarification')return []
 const page=getActivePage(site),sections=page.sections??[],items:BuilderDraftSuggestion[]=[]
 const push=(key:string,label:string,prompt:string)=>items.push({key:'draft:'+key,label:'Draft: '+label,prompt})
 if(sections.includes('hero')&&site.title.trim())push('headline','Refine headline','Refine the headline for the current page while preserving the exact business identity and confirmed facts. Offer a draft for review.')
 if(sections.includes('hero')||sections.includes('journeys')||Object.keys(site.mediaOverrides??{}).length)push('imagery','Image direction','Propose a cohesive image art direction for the current page using only confirmed content. Do not invent product imagery or generate anything until approved.')
 if(sections.includes('faq')&&(site.faq??[]).length)push('faq','Simplify FAQ','Suggest improvements to the existing FAQ copy without changing confirmed facts or adding unsupported claims.')
 else if((site.dojoIntent?.excluded??[]).every(x=>x!=='faq')&&sections.length)push('faq-plan','Plan an FAQ','Draft useful FAQ questions for the current site. Keep answers that are not confirmed as questions for the owner; do not publish.')
 if(sections.length)push('layout','Polish spacing','Propose a mobile-friendly spacing and typography refinement for the current page without changing its required functionality or data.')
 if(site.logo)push('brand','Extend visual brand','Propose one complementary visual direction using the existing logo and palette. Do not replace approved colors or the logo without approval.')
 return items.slice(0,Math.max(0,Math.min(4,limit)))
}

/** Strict, read-only owner request; never treat an edit/build instruction as a todo query. */
export function isTodoListRequest(text:string){
 return /^(?:(?:show|give|list)\s+(?:me\s+)?(?:(?:the|my|our)\s+)?(?:to[- ]?do list|todo list|remaining (?:work|tasks))|(?:to[- ]?do|todo) list|what(?:['’]s| is) (?:left(?: to do)?|next)|what (?:do (?:i|we) still need to do|remains(?: to do)?|else (?:do (?:i|we)) need to do))[?!.]*$/i.test(text.trim())
}
