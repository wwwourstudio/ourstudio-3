import {getActivePage,type Site,type SelectedElement} from './builderData'
import type {DepNode,DependencyCompileResult} from './dependencyMap'
import {findGraphInstances,type ElementGraph} from './elementGraph'
import type {LeafAction} from './mapLeafAction'
import {graphSelectionShape} from './selectedElementRole'
export type TodoContextTarget={kind:'element';elementId:string;pageId:string;tab?:LeafAction['tab'];mediaTab?:LeafAction['mediaTab']}|{kind:'page';pageId:string}
/** A link is only admitted if the current renderer has a single exact target.
 * For shared header/footer elements, use the current page if it actually renders
 * the instance; never guess from the ID or an unrelated page. */
export function resolveTodoContext(site:Site,graph:ElementGraph|null,node:DepNode,action?:LeafAction|null):TodoContextTarget|null {
 if(node.accountRoute||!graph)return null
 const active=getActivePage(site).id,id=action?.kind==='element'?action.elementId:node.elementId
 if(id){const targetPage=node.pageId??active;const exact=findGraphInstances(graph,id,targetPage);if(site.hiddenElements?.[targetPage]?.includes(id))return null;if(exact.length===1&&graphSelectionShape(graph,id,targetPage))return {kind:'element',elementId:id,pageId:targetPage,tab:action?.kind==='element'?action.tab:undefined,mediaTab:action?.kind==='element'?action.mediaTab:undefined};if(!node.pageId&&!exact.length){const all=findGraphInstances(graph,id);if(all.length===1&&!site.hiddenElements?.[all[0].pageId]?.includes(id)&&graphSelectionShape(graph,id,all[0].pageId))return {kind:'element',elementId:id,pageId:all[0].pageId}}return null}
 if(node.pageId&&(node.kind==='page'||action?.kind==='page')&&site.pages?.some(p=>p.id===node.pageId))return {kind:'page',pageId:node.pageId}
 return null
}
/** Reverse navigation from a real renderer selection to its exact dependency.
 * Explicit page bindings outrank shared bindings; multiple equally precise
 * records are ambiguous and must not be guessed. */
export function resolvePreviewDependency(graph:DependencyCompileResult,rendered:ElementGraph|null,selection:SelectedElement,pageId:string):DepNode|null {
 if(!rendered)return null
 const shape=graphSelectionShape(rendered,selection.id,pageId)
 if(!shape||shape.tag!==selection.tag.toLowerCase())return null
 const matches=Object.values(graph.nodeMap).filter(node=>node.elementId===selection.id&&!node.accountRoute&&(!node.pageId||node.pageId===pageId));const local=matches.filter(node=>node.pageId===pageId),candidates=local.length?local:matches
 const leaves=candidates.filter(node=>node.children.length===0);return leaves.length===1?leaves[0]:leaves.length?null:candidates.length===1?candidates[0]:null
}
