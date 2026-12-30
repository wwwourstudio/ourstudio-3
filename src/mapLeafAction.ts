import {fixDependencyNode,type DepNode} from './dependencyMap'
import type {Site} from './builderData'
import {RESPONSIVE_LEAF_ID} from './responsiveVerification'
import {DOJO_RUNTIME_NODE_ID} from './dojoCapabilities'
import {typedRepairQuestionKind} from './repairQuestion'

export type LeafAction={kind:'local'|'restore'|'answer'|'brand'|'element'|'page'|'responsive'|'sync'|'account'|'review';label:string;detail:string;elementId?:string;tab?:'content'|'style'|'layout';mediaTab?:'library'}
export function mapLeafAction(site:Site,node:DepNode,options:{local:boolean;approved:boolean;rendered?:(id:string,pageId?:string)=>boolean}):LeafAction|null{
 if(!node.issues.length)return null
 const codes=node.issues.map(i=>i.code)
 const review=(detail:string):LeafAction=>({kind:'review',label:'Review',detail})
 if(codes.includes('DOJO_RELEASE_BLOCKED'))return review('Review the checks below. This draft cannot go live until the services and features work and the owner approves publication.')
 if(node.id==='leaf-dojo-responsive')return {kind:'responsive',label:'Verify layout',detail:'Check the exact rendered pages on phone and desktop. Layout verification alone cannot enable publishing.'}
 if(codes.includes('DOJO_PAGE_MISSING')&&options.local&&fixDependencyNode(site,node).site!==site)return {kind:'local',label:'Add requested page',detail:'Create only the explicitly requested page layout. Existing owner content, service data and release authority remain untouched.'}
 if(node.id==='leaf-dojo-brand')return {kind:'brand',label:'Review Brand Kit',detail:'Choose colors, fonts and a logo for your draft.'}
 if(codes.includes('DOJO_OWNER_INPUT'))return review('Confirm the details for '+node.label+' before using them in the app.')
 if(codes.includes('DOJO_DECLARED'))return review('This is part of the plan. It still needs to be built and tested.')
 if(codes.includes('DOJO_UNQUALIFIED'))return review('This feature has not passed its checks. Review its requirements before publishing.')
 if(node.id===DOJO_RUNTIME_NODE_ID)return review('A qualified private Dojo runtime is not connected. No repair or external execution was performed.')
 if(node.accountRoute){
  if(codes.includes('CLOUD_SYNC_ERROR'))return {kind:'sync',label:'Review sync',detail:'Review this connection. Retry cloud sync only through the explicit guarded retry action.'}
  return {kind:'account',label:codes.includes('EMAIL_UNVERIFIED')?'Verify email':'Review account',detail:'Open the existing account page. No website content is changed.'}
 }
 if(node.id===RESPONSIVE_LEAF_ID)return {kind:'responsive',label:'Verify layout',detail:'Measure actual rendered pages at the required viewport widths.'}
 if(node.id==='leaf-brand-kit'||node.id==='leaf-accent'||codes.includes('BRAND_KIT_INPUT')||(node.id==='leaf-brand-logo'&&codes.includes('EMPTY_COPY')))
  return {kind:'brand',label:'Review Brand Kit',detail:'Open the existing owner Brand Kit; no missing brand values are invented.'}
 if(options.approved&&codes.every(c=>c==='EMPTY_COPY')&&(node.elementId==='about-body'||node.elementId==='footer-tagline'))return {kind:'restore',label:'Restore approved value',detail:'Use only the exact prior approved plan and independent leaf verification.'}
 if(options.local&&codes.every(c=>['FONT_SIZE_BOUNDS','CONTRAST_FAIL','CONTRAST_LOW'].includes(c))&&fixDependencyNode(site,node).site!==site)
  return {kind:'local',label:'Fix leaf',detail:'Apply the bounded deterministic scalar repair and verify the exact saved leaf.'}
 if(options.local&&typedRepairQuestionKind(node))return {kind:'answer',label:'Answer',detail:'Open the exact required question in chat; invalid or unknown answers leave the leaf blocked.'}
 const media=node.issues.find(i=>i.code==='MISSING_MEDIA'||i.code==='INVALID_MEDIA_URL')
 const motion=codes.some(c=>c==='GENIE_SOURCE_UNAVAILABLE'||c==='SCROLL_VIDEO_SOURCE_UNAVAILABLE')
 const target=media?.id.replace(/-(?:empty-src|invalid-src)$/,'')??(motion&&node.elementId==='section-hero'?'hero-img':node.elementId)
 if(target&&(options.rendered?.(target,node.pageId)||(node.kind==='asset'&&Boolean(media)))){
  const isMedia=Boolean(media||motion||node.kind==='asset')
  const isStyle=codes.some(c=>['INVALID_COLOR','INVALID_BG','CONTRAST_FAIL','CONTRAST_LOW','FONT_SIZE_BOUNDS'].includes(c))
  return {kind:'element',label:isMedia?'Review media':isStyle?'Review style':'Edit in preview',detail:isMedia?'Choose an existing approved image or video; no source or evidence is invented.':isStyle?'Review the actual style controls. Automatic private repair is not qualified here.':'Edit the exact rendered element; remaining graph checks are separate.',elementId:target,tab:isStyle?'style':'content',...(isMedia?{mediaTab:'library' as const}:{})}
 }
 if(node.pageId&&codes.some(c=>['EMPTY_PAGE','EMPTY_CARDS','EMPTY_MODULE_DATA','EMPTY_SLUG','DUPLICATE_SLUG','INVALID_PRICE'].includes(c)))return {kind:'page',label:'Review page',detail:'Open the exact page. Its missing content or data still requires owner input; no default records are inserted.'}
 return review('No qualified automatic repair or exact editable element is available. Review the recorded issue; the leaf remains unresolved.')
}
