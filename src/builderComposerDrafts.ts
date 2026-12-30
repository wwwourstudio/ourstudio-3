import { getActivePage,type Site,type SelectedElement } from './builderData'
import type {ProjectChecklist} from './projectChecklist'
import {buildDependencyMap,type DependencyCompileResult} from './dependencyMap'
import {builderNextActions,type BuilderDraftSuggestion} from './builderNextActions'
import {availableFeaturePrompts,inspectDojoQuality,pageOfNode,selectedRepairIds,QUALITY_PROMPT,FEATURES_PROMPT,FIX_PROMPT,FIX_SELECTED_PROMPT} from './dojoQuality'
import {planDojoGraphEdit} from './dojoGraphEdit'
export const requirementReviewPrompt=(label:string,page:string)=>'Review the outstanding requirement "'+label+'" for '+page+'. Ask me for the exact missing information before changing anything. Preserve confirmed content and functionality.'
/** Match only an exact generated requirement and its still-current unique node.
 * A stale or ambiguous prompt must not become a generic model request. */
export function matchRequirementReview(text:string,site:Site,checklist:ProjectChecklist,graph:DependencyCompileResult|undefined){
 if(!text.startsWith('Review the outstanding requirement "')||!text.endsWith('. Ask me for the exact missing information before changing anything. Preserve confirmed content and functionality.'))return null
 const page=getActivePage(site)
 const matches=checklist.items.filter(item=>item.taskKind==='assumption'&&item.action?.kind==='map'&&requirementReviewPrompt(item.label,page.name)===text)
 if(matches.length!==1)return {node:null}
 const action=matches[0].action
 const node=action?.kind==='map'?graph?.nodeMap[action.nodeId]:undefined
 return {node:node?.issues.length&&(!node.pageId||node.pageId===page.id)?node:null}
}
/** Suggestions are text, never action handlers. The explicit Send path remains
 * responsible for any scoped planning, verification or editing. */
export function builderComposerDrafts(site:Site,checklist:ProjectChecklist,items:readonly SelectedElement[],role:string,graph=buildDependencyMap(site)):BuilderDraftSuggestion[]{
 const page=getActivePage(site),audit=inspectDojoQuality(site,graph),drafts:BuilderDraftSuggestion[]=[]
 const push=(key:string,label:string,prompt:string)=>{if(!drafts.some(d=>d.key===key))drafts.push({key,label,prompt})}
 const selected=new Set(items.map(i=>i.id))
 const relevant=builderNextActions(checklist,graph,page.id).filter(action=>{const mapped=action.item.action;if(mapped?.kind!=='map')return !items.length;const node=graph.nodeMap[mapped.nodeId];return node&&(!pageOfNode(graph,node)||pageOfNode(graph,node)===page.id)&&(!items.length||node.elementId&&selected.has(node.elementId))})
 if(items.length&&selectedRepairIds(site,graph,items).length)push('selected:repair','Fix selected element',FIX_SELECTED_PROMPT)
 else if(!items.length&&audit.localRepairs)push('quality:repair','Fix '+audit.localRepairs+' eligible issue'+(audit.localRepairs===1?'':'s'),FIX_PROMPT)
 for(const action of relevant)push(action.key,action.label,action.key==='node:leaf-footer-brand'?'Let me edit the name in the footer.':action.key==='node:leaf-brand-logo'?'Open the Brand Kit so I can choose my logo.':action.key==='node:leaf-brand-kit'?'Open the Brand Kit so I can review my logo, colors and fonts.':requirementReviewPrompt(action.label,page.name))
 if(items.length===1&&role!=='unknown'){
  const item=items[0],style=site.styles[item.id]??{}
  const offer=(key:string,label:string,prompt:string)=>{try{if(typeof document!=='undefined'&&planDojoGraphEdit(site,[item],prompt)?.plan)push('selected:'+item.id+':'+key,label,prompt)}catch{}}
  if(['text','button','link'].includes(role)){
   if(style.fontWeight!=='bold'&&Number(style.fontWeight??'0')<700)offer('bold','Make text bold','Make it bold')
   if(style.textAlign!=='center')offer('align','Center text','Center it')
   else offer('align','Align text left','Left align it')
  }
  if(role==='button'||role==='image'||role==='video'){if(style.borderRadius!=='12px')offer('round','Round corners','Set it border radius to 12px')}
  if(role==='section'||role==='container'){
   if(style.padding!=='24px')offer('spacing','Set 24px padding','Set it padding to 24px')
  }
 }
 if(!items.length){
  // Only an absent section that the exact current graph editor supports is advertised.
  if(!page.moduleId&&!page.sections.includes('about'))push('page:'+page.id+':about','Add About section','make about section')
  if(!page.moduleId&&!page.sections.includes('contact'))push('page:'+page.id+':contact','Add Contact section','make contact section')
 }
 if(audit.ownerInputs||audit.unqualified||audit.localRepairs||audit.emptyPages.length)push('quality:review','Review site quality',QUALITY_PROMPT)
 // Neo ranks the complete candidate set and reserves the last rail slot for the catalog.
 drafts.push({key:'features:catalog',label:'Add New Features',prompt:FEATURES_PROMPT})
 return drafts
}
