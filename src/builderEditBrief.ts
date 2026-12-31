import {getActivePage,getElementLabel,type Site,type SelectedElement} from './builderData'
import {buildDependencyMap,type DependencyCompileResult} from './dependencyMap'
import {buildElementGraph,type ElementGraph} from './elementGraph'
import {normalizeDojoAddress} from './dojoEvidenceQuestion'
import {planDojoGraphEdit,type GraphEditPlan} from './dojoGraphEdit'
import {isQualityRequest,pageOfNode} from './dojoQuality'

const legacyMarker='\n\nEdit requirements: '
const ordinaryChecks:Record<string,string>={TEXT_CONTRAST_UNVERIFIED:'text readability',CONTRAST_FAIL:'text readability',CONTRAST_LOW:'text readability',ACCENT_CONTRAST:'color contrast',EMPTY_COPY:'missing copy',EMPTY_CARDS:'empty cards',EMPTY_PAGE:'empty pages',MISSING_MEDIA:'missing images or media',INVALID_MEDIA_URL:'broken media',FONT_SIZE_BOUNDS:'text size',INVALID_COLOR:'text colors',INVALID_BG:'background colors',RESPONSIVE_GEOMETRY_FAIL:'layout on different screens',RESPONSIVE_UNVERIFIED:'layout on different screens',EMPTY_SLUG:'missing page links',DUPLICATE_SLUG:'duplicate page links',OWNER_CONTACT_PENDING:'missing contact details',OWNER_SERVICE_PENDING:'missing service details',OWNER_COLLECTION_PENDING:'missing collection details'}
function joined(values:string[]){return values.length<2?values.join(''):values.length===2?values.join(' and '):values.slice(0,-1).join(', ')+', and '+values.at(-1)}
const end=(text:string)=>/[.!?]$/.test(text)?text:text+'.'
function pageName(site:Site){const p=getActivePage(site);return p.id==='home'||/^home$/i.test(p.name)?'the homepage':`the ${p.name} page`}
function labelFor(id:string|undefined,items:readonly SelectedElement[]){if(!id)return undefined;const selected=items.find(i=>i.id===id),label=selected?.label||getElementLabel(id);return label&&label!==id?label.toLowerCase():undefined}
export type BuilderEditBrief={text:string;original:string;lead:string;context:string;pageId:string;selectionIds:string[]}
/** The visible text is for the person; exact executable intent and selection are
 * retained separately by the composer, never encoded as technical instructions. */
export function createBuilderEditBrief(original:string,site:Site,items:readonly SelectedElement[],graph?:ElementGraph|null,deps:DependencyCompileResult=buildDependencyMap(site)):BuilderEditBrief|null{
 const p=original.trim();if(!p||p.length>500||p.includes(legacyMarker)||site.buildPhase==='awaiting-clarification')return null
 const page=getActivePage(site),pageLabel=pageName(site),selectionIds=items.map(x=>x.id);let actual:ElementGraph|null=graph??null;try{actual??=buildElementGraph(site)}catch{}
 let plan:GraphEditPlan|undefined;try{plan=actual?planDojoGraphEdit(site,[...items],normalizeDojoAddress(p),actual)?.plan:undefined}catch{}
 const leaf=plan?.kind==='style'||plan?.kind==='text'?plan.id:items.length===1?items[0].id:undefined,label=labelFor(leaf,items)
 let lead=end(p),context:string
 if(isQualityRequest(normalizeDojoAddress(p))){
  const codes=Object.values(deps.nodeMap).filter(n=>!n.accountRoute&&n.issues.length&&pageOfNode(deps,n)===page.id&&(!items.length||Boolean(n.elementId&&selectionIds.includes(n.elementId)))).flatMap(n=>n.issues.map(i=>i.code))
  const checks=[...new Set(codes.flatMap(c=>ordinaryChecks[c]?[ordinaryChecks[c]]:[]))].slice(0,4)
  // The quality action reviews the site, not only one page. The current page's
  // measured or unresolved checks supply useful focus without narrowing the request.
  lead=checks.length?`Review this site, starting with ${pageLabel}, for ${joined([...checks,'layout issues'])}.`:`Review this site for incomplete content and layout issues, starting with ${pageLabel}.`
  context='Keep everything as it is for now, and ask me if anything is missing.'
 }else if(plan?.kind==='accent')context='Keep the current logo, content and layout unchanged. Ask me if anything is unclear.'
 else if(plan?.kind==='structure')context='Keep the existing pages and content. Ask me if any new information is missing.'
 else if((plan?.kind==='style'||plan?.kind==='text')&&plan.shared)context=`Focus on ${label?'the '+label:'the requested element'}, which is shared by other pages. Keep unrelated content as it is.`
 else context=`Focus on ${items.length>1?'the selected items on '+pageLabel:label?'the '+label+' on '+pageLabel:pageLabel}. Keep everything else as it is, and ask me if anything is unclear.`
 const text=lead+' '+context;return text.length<=1000?{text,original:p,lead,context,pageId:page.id,selectionIds}:null
}
/** Only the exact generated text may recover the previously parsed original.
 * A changed generated draft is never stripped and silently executed. A fresh
 * ordinary request is still permitted. Legacy generated technical drafts are
 * not reinterpreted, because they lack the new composer scope binding. */
export function resolveBuilderEditBrief(text:string,site:Site,items:readonly SelectedElement[],brief?:BuilderEditBrief|null,scopeCurrent=true):{text:string;reason?:never}|{reason:string;text?:never}{
 if(text.includes(legacyMarker))return {reason:'That enhanced prompt is from an older editor. Keep just your own request and try again. Nothing changed.'}
 if(!brief)return {text}
 if(text===brief.text){if(scopeCurrent&&getActivePage(site).id===brief.pageId&&JSON.stringify(items.map(i=>i.id))===JSON.stringify(brief.selectionIds))return {text:brief.original};return {reason:'The page or draft changed. Enhance your request again before sending. Nothing changed.'}}
 if(text!==brief.original&&(text.startsWith(brief.lead+' ')||text.includes(brief.context)||text.includes(brief.text)))return {reason:'The enhanced request was edited. Keep just your own request or enhance it again before sending. Nothing changed.'}
 return {text}
}
