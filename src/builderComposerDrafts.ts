import { getActivePage,type Site,type SelectedElement } from './builderData'
import type {ProjectChecklist} from './projectChecklist'
import type {DependencyCompileResult} from './dependencyMap'
import {builderNextActions,builderDraftSuggestions,type BuilderDraftSuggestion} from './builderNextActions'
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
export function builderComposerDrafts(site:Site,checklist:ProjectChecklist,items:readonly SelectedElement[],role:string):BuilderDraftSuggestion[]{
 const page=getActivePage(site)
 if(!items.length){
  const pending=builderNextActions(checklist,undefined,page.id).map(action=>({
   key:action.key,label:action.label,
   prompt:action.key==='node:leaf-footer-brand'?'Let me edit the name in the footer.':
     action.key==='node:leaf-brand-logo'?'Open the Brand Kit so I can choose my logo.':
     action.key==='node:leaf-brand-kit'?'Open the Brand Kit so I can review my logo, colors and fonts.':
     requirementReviewPrompt(action.label,page.name),
  }))
  const optional=builderDraftSuggestions(site,Math.max(0,4-pending.length)).map(d=>({...d,label:d.label.replace(/^Draft: /,'')}))
  return [...pending,...optional].slice(0,4)
 }
 const scope=items.length===1?'the selected '+items[0].label+' ['+items[0].id+']':'the '+items.length+' selected elements'
 const ideas:readonly [string,string][]=items.length>1?[
  ['Align selected','propose consistent alignment'],['Refine spacing','propose coherent spacing'],['Match typography','propose harmonious type sizing'],['Check contrast','review readability against the actual containers'],
 ]:role==='image'||role==='video'?[
  ['Image direction','propose a visual direction using only approved media'],['Improve crop','review crop and aspect ratio for desktop and mobile'],['Review lighting','propose subtle tonal improvements without inventing the source'],['Motion idea','suggest optional bounded motion with a reduced-motion fallback'],
 ]:role==='button'?[
  ['Refine button','propose a clearer shape and spacing'],['Improve label','suggest clearer text without changing its destination'],['Check contrast','review text and button contrast'],['Review accessible icon','suggest a meaningful icon only if needed'],
 ]:role==='text'||role==='link'?[
  ['Refine text','draft clearer text using only confirmed facts'],['Adjust type','propose a typography refinement'],['Review alignment','suggest an alignment that fits this page'],['Check readability','review contrast and spacing'],
 ]:[
  ['Polish layout','propose a balanced responsive composition'],['Refine spacing','suggest better spacing'],['Review colors','propose harmonious colors using the existing brand'],['Check responsive','review stacking and readability on mobile'],
 ]
 return ideas.map(([label,idea],i)=>({key:'selected-draft:'+i,label,prompt:'For '+scope+' on '+page.name+', '+idea+'. Preserve required content and functionality; propose for review only.'}))
}
