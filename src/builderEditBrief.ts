import {getActivePage,getElementLabel,type Site,type SelectedElement} from './builderData'
import {buildDependencyMap,type DependencyCompileResult} from './dependencyMap'
import {buildElementGraph,findGraphInstances,type ElementGraph} from './elementGraph'
import {normalizeDojoAddress} from './dojoEvidenceQuestion'
import {planDojoGraphEdit,type GraphEditPlan} from './dojoGraphEdit'
const marker='\n\nEdit requirements: '
export function createBuilderEditBrief(original:string,site:Site,items:readonly SelectedElement[],graph?:ElementGraph|null,deps:DependencyCompileResult=buildDependencyMap(site)){
 const p=original.trim();if(!p||p.length>500||p.includes(marker)||site.buildPhase==='awaiting-clarification')return null
 const page=getActivePage(site),selected=items.length?items.map(x=>x.id).join(', '):'none';let actual:ElementGraph|null=graph??null;try{actual??=buildElementGraph(site)}catch{}
 let plan:GraphEditPlan|undefined,question:string|undefined;try{const d=actual?planDojoGraphEdit(site,[...items],normalizeDojoAddress(p),actual):null;plan=d?.plan;question=d?.question}catch{}
 const leaf=plan?.kind==='style'||plan?.kind==='text'?plan.id:items.length===1?items[0].id:undefined
 const label=leaf?getElementLabel(leaf):'current site and page',instance=actual&&leaf?findGraphInstances(actual,leaf,page.id):[]
 const actualIssues=Object.values(deps.nodeMap).filter(n=>!n.accountRoute&&n.issues.length&&(leaf?n.elementId===leaf:n.pageId===page.id)).flatMap(n=>n.issues.map(i=>i.code));const unresolved=[...new Set(actualIssues)].slice(0,4)
 const action=plan?.kind==='style'?`Change only ${label}'s ${plan.key} to ${plan.value}.`:plan?.kind==='text'?`Replace only ${label}'s exact text with the requested quotation.`:plan?.kind==='accent'?`Change the declared site accent to ${plan.value}; keep the logo and content.`:plan?.kind==='structure'?`Attach the ${plan.section} ${plan.placement} to the actual navigation or section graph; keep existing pages.`:`Resolve the exact target and requested value before any change.${question?' '+question:''}`
 const notes=[`Work on ${page.name} (${page.id})${leaf?' · '+label+' ['+leaf+']':items.length?' · selected '+selected:''}.`,action,instance.length===1?'Use the exact rendered element and its parent/child dependencies.':'Retain the current page structure and shared components.',unresolved.length?'Current target checks: '+unresolved.join(', ')+'.':'No target issue was established by the current graph.', 'Keep unrelated copy, links, styles, media and owner data unchanged. Verify the affected rendered graph; ask for unknown values. No publication.']
 const text=p+marker+notes.join(' ');return text.length<=1000?{text,original:p}:null
}
/** The exact inline projection is only context; edited or stale generated instructions
 * must not be silently ignored as if the original exact command were approved. */
export function resolveBuilderEditBrief(text:string,site:Site,items:readonly SelectedElement[]){const i=text.indexOf(marker);if(i<0)return {text};const original=text.slice(0,i);if(createBuilderEditBrief(original,site,items)?.text===text)return {text:original};return {reason:'The enhanced instructions were edited or the page/selection changed. Keep your revised exact request in the first sentence and remove the generated Edit requirements before sending; nothing changed.'}}
