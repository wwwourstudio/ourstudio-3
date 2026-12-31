import {imageAppearanceFilter,imageAppearanceHelp} from './localImageAppearance'
import {canPageScopeText,pageTextOverrideKey} from './pageTextOverrides'
import {getActivePage,getElementLabel,type Site,type SitePage,type SelectedElement,type ElementStyle} from './builderData'
import {buildElementGraph,findGraphInstances,verifyElementGraph,type ElementGraph,type ParameterInstance} from './elementGraph'
import {graphSelectionShape} from './selectedElementRole'
import {hiddenOnPage} from './elementVisibility'
import {checkedCssValue,writableCssProperties,isWritableCssKey,type WritableCssKey} from './graphParameterStyles'
import {copyDigest,type CopyScope} from './localCopyEdit'

/** Dojo's bounded graph planner chooses a typed leaf from the real renderer.
 * Neo executes it deterministically. No language model, source/API access,
 * arbitrary CSS or DOM scripts run through this recipe. */
export type GraphEditPlan=
 | {kind:'style';id:string;key:WritableCssKey;value:string;shared:boolean}
 | {kind:'text';id:string;value:string;shared:boolean;pageId?:string}
 | {kind:'accent';value:string}
 | {kind:'structure';section:'about'|'contact';placement:'section'|'page';body?:string}
export type GraphEditAction={scope:CopyScope;site:Site;plan:GraphEditPlan}
export type GraphEditResult={scope:CopyScope;plan:GraphEditPlan;candidate:Site;candidateDigest:string;resultDigest:string}
export type GraphEditExecution={recipe:'ourstudio.dojo.graph-edit.v1';scope:CopyScope;plan:GraphEditPlan;candidateDigest:string;resultDigest:string;graphVerified:true;rendererChecked:true;learnedModel:false}
export type GraphEditDecision={plan:GraphEditPlan;question?:never}|{plan?:never;question:string}
const clarify=(question:string):GraphEditDecision=>({question})
const simple=(v:string)=>v.trim().toLowerCase().replace(/^the\s+/,'').replace(/[\s_-]+/g,' ').trim()
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
const safeId=(v:unknown):v is string=>typeof v==='string'&&/^[a-z][a-z0-9-]{0,100}$/.test(v)&&!['constructor','prototype'].includes(v)
const safeText=(v:unknown):v is string=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=500&&!/[\x00-\x1f\x7f<>]/.test(v)
const hex=/^#[\da-f]{6}$/i
const namedColors:Record<string,string>={red:'#ff0000',blue:'#0000ff',green:'#008000',black:'#000000',white:'#ffffff',yellow:'#ffff00',orange:'#ffa500',purple:'#800080',pink:'#ffc0cb',gray:'#808080',grey:'#808080',navy:'#000080',teal:'#008080',cyan:'#00ffff',magenta:'#ff00ff',gold:'#ffd700',lime:'#00ff00',beige:'#f5f5dc',ivory:'#fffff0',coral:'#ff7f50',lavender:'#e6e6fa',maroon:'#800000',brown:'#a52a2a',silver:'#c0c0c0'}
function colorToken(raw:string){let x=raw.trim().toLowerCase();if(/^#[\da-f]{3}$/.test(x))x='#'+x.slice(1).split('').map(c=>c+c).join('');return hex.test(x)?x:Object.hasOwn(namedColors,x)?namedColors[x]:null}
const aliases:Record<string,string[]>={
 'hero-title':['headline','title','hero title','hero heading','hero headline','main headline','main heading'],
 'hero-subtitle':['subtitle','subheading','hero subtitle','hero subheading','hero description'],
 'hero-kicker':['hero kicker','hero eyebrow','eyebrow'],
 'hero-cta':['hero button','hero cta','call to action','cta','hero call to action'],
 'header-cta':['header button','header cta'],header:['header','header section'],footer:['footer','footer section'],
 'footer-tagline':['footer tagline','footer text'],'footer-top':['back to top link'],
 'section-hero':['hero','hero section','hero background'],'hero-copy':['hero copy','hero content'],
 'section-about':['about','about section','our story'],'about-body':['about text','about body','about copy','about description','our story text'],
 'about-title':['about title','about heading','our story heading'],
 'section-contact':['contact','contact section'],'contact-title':['contact heading','contact title'],'contact-body':['contact text','contact body','contact copy','contact details'],
 'journeys-title':['journeys heading','gallery heading','portfolio heading','products heading'],'section-journeys':['journeys section','gallery section','portfolio section','products section'],
 body:['body','website','site','site background','website background','page background','background','page body'],main:['main','main section','main content'],
 'header-nav':['navigation','header navigation','nav'],
 'section-pricing':['pricing section'],'pricing-title':['pricing title','pricing heading'],'pricing-subtitle':['pricing subtitle'],
 'section-faq':['faq section'],'faq-title':['faq title','faq heading'],'section-testimonials':['testimonials section'],'testimonials-title':['testimonials heading']
}
const globalChrome=new Set(['body','header','header-nav','header-cta','footer','footer-tagline','footer-top'])
const sharedName=(id:string)=>globalChrome.has(id)||id.startsWith('nav-page-')
const propertyNames:Record<string,WritableCssKey>={'color':'color','colour':'color','text color':'color','text colour':'color','font color':'color','background':'backgroundColor','background color':'backgroundColor','background colour':'backgroundColor','font size':'fontSize','text size':'fontSize','size':'fontSize','font weight':'fontWeight','weight':'fontWeight','font style':'fontStyle','text transform':'textTransform','alignment':'textAlign','text alignment':'textAlign','text align':'textAlign','padding':'padding','margin':'margin','border radius':'borderRadius','corner radius':'borderRadius','line height':'lineHeight','letter spacing':'letterSpacing','opacity':'opacity'}
const propertyPattern=Object.keys(propertyNames).sort((a,b)=>b.length-a.length).join('|')
const quoted=(raw:string)=>{const m=/^(?:"([^"\n]+)"|“([^”\n]+)”)[.!]?$/.exec(raw.trim());return m?.[1]?.trim()??m?.[2]?.trim()??null}
function resolveTarget(graph:ElementGraph,site:Site,selection:SelectedElement[],raw:string,allowPageText=false):{id:string;shared:boolean;instance:ParameterInstance;pageId?:string}|string{
 const pageId=getActivePage(site).id,target=simple(raw),instances=Object.values(graph.instances).filter(n=>n.pageId===pageId&&n.elementId&&safeId(n.elementId))
 const selected=selection.length===1?selection[0]:null
 if(selection.length>1)return 'Select exactly one element, or name one element in the current page.'
 const anaphora=/^(?:it|this|selected(?: element| text| button| section| image)?|selection|this (?:element|text|button|section|image))$/.test(target)||!target
 let ids:string[]
 if(anaphora){if(!selected)return 'Which element should I edit? Select it in the preview or name it.';ids=[selected.id]}
 else ids=[...new Set(instances.filter(n=>{const id=n.elementId!;return simple(id)===target||simple(getElementLabel(id))===target||aliases[id]?.some(a=>simple(a)===target)}).map(n=>n.elementId!))]
 if(ids.length!==1)return ids.length?'That name matches several elements. Select the exact element in your preview.':'I could not locate “'+raw.trim()+'” on the current page. Select it or open the page containing it.'
 const id=ids[0];if(!safeId(id)||hiddenOnPage(site,pageId).includes(id))return 'That element is not an editable visible leaf on this page.'
 if(selected&&(selected.id!==id||graphSelectionShape(graph,id,pageId)?.tag!==selected.tag.toLowerCase()))return 'The named target differs from the current selection. Select the matching element or clear the selection.'
 const here=findGraphInstances(graph,id,pageId),all=findGraphInstances(graph,id)
 if(here.length!==1)return 'That element is ambiguous in the current renderer. Select an exact unique element.'
 const shared=all.length!==1
 if(shared&&allowPageText&&canPageScopeText(id)&&pageTextOverrideKey(pageId,id))return {id,shared:false,instance:here[0],pageId}
 if(shared&&(!sharedName(id)||anaphora||all.some(n=>findGraphInstances(graph,id,n.pageId).length!==1)))return 'That element is shared across pages. Name the shared header, footer, or site explicitly, or choose a unique page element.'
 return {id,shared,instance:here[0]}
}
function styleValue(key:WritableCssKey,raw:string){
 let v=raw.trim().replace(/[.!]$/,'').toLowerCase()
 if(key==='color'||key==='backgroundColor')return colorToken(v)
 if(key==='fontSize'){v=v.replace(/\s+px$/,'px');if(/^\d+(?:\.\d+)?$/.test(v))v+='px'}
 if(key==='textAlign'&&v==='centre')v='center'
 if(key==='fontWeight'&&v==='regular')v='normal'
 if(key==='opacity'&&/^\d{1,3}%$/.test(v))v=String(Number(v.slice(0,-1))/100)
 return checkedCssValue(key,v)
}
/** Only an actual unique image in the current renderer may receive this filter. */
export function planImageAppearanceEdit(site:Site,id:string,prompt:string,graph=buildElementGraph(site)):GraphEditDecision{
 const value=imageAppearanceFilter(prompt),page=getActivePage(site)
 if(!value)return clarify(imageAppearanceHelp)
 if(site.buildPhase==='awaiting-clarification'||!safeId(id)||hiddenOnPage(site,page.id).includes(id)||findGraphInstances(graph,id).length!==1||graphSelectionShape(graph,id,page.id)?.mediaKind!=='image')return clarify('Select one visible image on the current page. Shared images and videos are not changed.')
 return {plan:{kind:'style',id,key:'filter',value,shared:false}}
}
export function planDojoGraphEdit(site:Site,selection:SelectedElement[],prompt:string,graph=buildElementGraph(site)):GraphEditDecision|null{
 const p=prompt.trim().replace(/^please\s+/i,'').trim()
 if(p.length>700||/[\x00-\x1f\x7f]/.test(p))return clarify('Enter one short, exact edit. Your draft is unchanged.')
 const page=getActivePage(site)
 if(site.buildPhase==='awaiting-clarification')return null
 if(selection.length===1&&selection[0].kind==='media'&&imageAppearanceFilter(p))return planImageAppearanceEdit(site,selection[0].id,p,graph)
 const structural=/^(?:add|create|make) (?:an? |the )?(about(?: us)?|contact) (section|page)(?: (?:with|saying|that says) (?:"([^"\n]+)"|“([^”\n]+)”))?[.!]?$/i.exec(p)
 if(structural){
 const section: 'about'|'contact'=structural[1].toLowerCase().startsWith('about')?'about':'contact',placement=structural[2].toLowerCase() as 'page'|'section',body=(structural[3]??structural[4])?.trim()
 if(selection.length||page.moduleId)return clarify('Clear the selection and open a normal website page before adding a section or page.')
 const exists=(site.pages??[page]).find(v=>v.sections.includes(section))
 if(page.sections.includes(section))return clarify('The '+section+' section is already on '+page.name+'. Tell me the text or styling to change; I won’t add a duplicate.')
 if(exists&&placement==='page')return clarify('There is already a '+section+' section on '+exists.name+'. I won’t create a duplicate page.')
 if(exists&&body!==undefined)return clarify('The '+section+' content is shared with '+exists.name+'. Add the section first, then edit that shared copy explicitly.')
 if(placement==='page'&&(site.pages??[]).some(v=>v.id===section||v.slug===section))return clarify('That page name already exists. Open it first and choose the section to edit.')
 if(body!==undefined&&!safeText(body))return clarify('Give the exact public text in quotation marks, without markup.')
 return {plan:{kind:'structure',section,placement,...(body?{body}:{})}}
 }
 const accent=/^(?:set|change|update|make) (?:the )?(?:(?:site|brand|website) )?accent(?: colou?r)?(?: to| as)? ([^\n]+)$/i.exec(p)
 if(accent){
 if(selection.length)return clarify('Accent is a site-wide token. Clear the current selection to confirm this scope.')
 const value=colorToken(accent[1].replace(/[.!]$/,''))
 if(!value)return clarify('Give one accent color, such as navy or #183153.')
 return {plan:{kind:'accent',value}}
 }
 const style=new RegExp('^(?:set|change|update|make) (.+?) ('+propertyPattern+') (?:to |as )?(.+)$','i').exec(p)
 const bg=/^(?:set|change|update|make) (?:the )?(?:(?:site|website|page|body) )?background(?: colou?r)? (?:to |as )?(.+)$/i.exec(p)
 const simpleStyle=/^(?:make|set) (.+?) (bold|italic|normal|uppercase|lowercase|capitalize|left aligned|right aligned|centered|centred|#[\da-f]{3}(?:[\da-f]{3})?|\d+(?:\.\d+)?px|[a-z]+)[.!]?$/i.exec(p)
 const align=/^(center|centre|left align|right align) (.+?)[.!]?$/i.exec(p)
 let styleIntent:{target:string;key:WritableCssKey;raw:string}|undefined
 if(bg)styleIntent={target:'site',key:'backgroundColor',raw:bg[1]}
 else if(style)styleIntent={target:style[1],key:propertyNames[style[2].toLowerCase()],raw:style[3]}
 else if(align)styleIntent={target:align[2],key:'textAlign',raw:align[1].startsWith('left')?'left':align[1].startsWith('right')?'right':'center'}
 else if(simpleStyle){const v=simpleStyle[2].toLowerCase(),map:Record<string,[WritableCssKey,string]>={bold:['fontWeight','bold'],italic:['fontStyle','italic'],uppercase:['textTransform','uppercase'],lowercase:['textTransform','lowercase'],capitalize:['textTransform','capitalize'],'left aligned':['textAlign','left'],'right aligned':['textAlign','right'],centered:['textAlign','center'],centred:['textAlign','center']};const found=map[v]??(colorToken(v)?['color',v]:/^\d+(?:\.\d+)?px$/.test(v)?['fontSize',v]:undefined);if(found)styleIntent={target:simpleStyle[1],key:found[0] as WritableCssKey,raw:found[1]}}
 if(styleIntent){
 const target=resolveTarget(graph,site,selection,styleIntent.target);if(typeof target==='string')return clarify(target)
 const value=styleValue(styleIntent.key,styleIntent.raw);if(!value)return clarify('Give a supported exact value for '+styleIntent.key+', for example #183153 for a color or 48px for font size. I won’t apply arbitrary CSS.')
 if(styleIntent.key==='color'&&site.styles[target.id]?.contrastMode)return clarify('This element uses a contextual contrast policy. Change its color explicitly in the inspector or choose a specific text child.')
 return {plan:{kind:'style',id:target.id,shared:target.shared,key:styleIntent.key,value}}
 }
 const copy=/^(?:set|change|update|rewrite|replace) (.+?) (?:to|with) (.+)$/i.exec(p)??/^make (.+?) (?:say|read) (.+)$/i.exec(p)
 if(copy){
 const targetName=copy[1].replace(/\s+(?:text|copy|label)$/i,'')
 const target=resolveTarget(graph,site,selection,/^selected$/i.test(targetName)?'selected text':targetName,true);if(typeof target==='string')return clarify(target)
 const value=quoted(copy[2]);if(!value||!safeText(value))return clarify('Give the exact replacement text in quotation marks, for example “Welcome to our studio”. I won’t invent business facts.')
 if(graphSelectionShape(graph,target.id,page.id)?.kind!=='text'||(['brand','footer-brand'].includes(target.id)&&site.logo)||target.id.startsWith('nav-page-'))return clarify('This is not a standalone text leaf. Select its text child or use the page and brand controls.')
 return {plan:{kind:'text',id:target.id,shared:target.shared,value,...(target.pageId?{pageId:target.pageId}:{})}}
 }

 return null
}
function validPlan(plan:GraphEditPlan){
 if(!plan||typeof plan!=='object')return false
 if(plan.kind==='accent')return Object.keys(plan).sort().join(',')==='kind,value'&&typeof plan.value==='string'&&hex.test(plan.value)
 if(plan.kind==='style')return Object.keys(plan).sort().join(',')==='id,key,kind,shared,value'&&safeId(plan.id)&&typeof plan.shared==='boolean'&&isWritableCssKey(plan.key)&&typeof plan.value==='string'&&checkedCssValue(plan.key,plan.value)===plan.value&&(!plan.shared||sharedName(plan.id))&&(plan.key!=='filter'||!plan.shared)
 if(plan.kind==='text')return ['id,kind,shared,value','id,kind,pageId,shared,value'].includes(Object.keys(plan).sort().join(','))&&safeId(plan.id)&&typeof plan.shared==='boolean'&&safeText(plan.value)&&(!plan.shared||sharedName(plan.id))&&(plan.pageId===undefined||!plan.shared&&safeId(plan.pageId)&&!!pageTextOverrideKey(plan.pageId,plan.id))
 if(plan.kind==='structure')return ['kind,placement,section','body,kind,placement,section'].includes(Object.keys(plan).sort().join(','))&&['about','contact'].includes(plan.section)&&['section','page'].includes(plan.placement)&&(plan.body===undefined||safeText(plan.body))
 return false
}
/** Pure Neo transform. The worker receives an already resolved typed leaf;
 * Dojo independently reconstructs its output and checks the actual renderer. */
export function applyDojoGraphEdit(site:Site,plan:GraphEditPlan):Site{
 if(!validPlan(plan)||site.buildPhase==='awaiting-clarification')throw Error('Unqualified graph edit.')
 const page=getActivePage(site)
 if(plan.kind==='accent'){
 const branding=site.branding?{...site.branding}:undefined
 if(branding)delete branding.paletteId
 return {...site,accent:plan.value,...(branding?{branding}:{})}
 }
 if(plan.kind==='style'){
 if(plan.key==='color'&&site.styles[plan.id]?.contrastMode)throw Error('A context-controlled color requires a specific policy edit.')
 const before=site.styles[plan.id]??{},style={...before,[plan.key]:plan.value,...(plan.key==='color'&&site.sourceKind==='axiom.local-preview.v2'?{colorSource:'owner' as const}:{})} as ElementStyle
 if(plan.key==='backgroundColor'&&['body','header','footer','main','section-hero'].includes(plan.id)&&!style.contrastMode)style.contrastMode='auto'
 return {...site,styles:{...site.styles,[plan.id]:style}}
 }
 if(plan.kind==='text'){
 if((['brand','footer-brand'].includes(plan.id)&&site.logo)||plan.id.startsWith('nav-page-'))throw Error('Text leaf requires separate identity controls.')
 const textOverrides={...site.textOverrides}
 if(plan.pageId){
  const key=pageTextOverrideKey(plan.pageId,plan.id)
  const section=plan.id.startsWith('about-')?'about':plan.id.startsWith('contact-')?'contact':'journeys'
  if(!key||plan.pageId!==page.id||!page.sections.includes(section))throw Error('Page text dependency changed.')
  return {...site,textOverrides:{...textOverrides,[key]:plan.value}}
 }
 if(plan.id==='hero-title'||plan.id==='hero-subtitle'){delete textOverrides[plan.id];return {...site,...(plan.id==='hero-title'?{title:plan.value}:{subtitle:plan.value}),textOverrides}}
 return {...site,textOverrides:{...textOverrides,[plan.id]:plan.value}}
 }
 const pages=site.pages??[page]
 if(page.moduleId||page.sections.includes(plan.section)||(plan.placement==='page'||plan.body!==undefined)&&pages.some(p=>p.sections.includes(plan.section)))throw Error('The named section already exists or has a module dependency.')
 const title=plan.section==='about'?'About':'Contact'
 const overrides={...site.textOverrides,[plan.section+'-title']:site.textOverrides[plan.section+'-title']||title,[plan.section+'-body']:plan.body??site.textOverrides[plan.section+'-body']??''}
 if(plan.section==='about'&&!overrides['about-label'])overrides['about-label']='About'
 if(plan.placement==='page'){
 if(pages.some(p=>p.id===plan.section||p.slug===plan.section))throw Error('Page name already exists.')
 const addition:SitePage={id:plan.section,slug:plan.section,name:title,sections:[plan.section]}
 return {...site,pages:[...pages,addition],activePageId:addition.id,sections:addition.sections,textOverrides:overrides}
 }
 const sections=[...page.sections,plan.section]
 return {...site,pages:pages.map(p=>p.id===page.id?{...p,sections}:p),sections,activePageId:page.id,textOverrides:overrides}
}
export async function proposeDojoGraphEdit(action:GraphEditAction):Promise<GraphEditResult>{
 const {scope,site,plan}=action
 if(!/^proj-[a-z0-9-]{4,80}$/.test(scope.projectId)||!Number.isSafeInteger(scope.baseVersion)||scope.baseVersion<0||!/^[a-f0-9]{64}$/.test(scope.ownerScope)||scope.pageId!==getActivePage(site).id||scope.siteDigest!==await copyDigest(site))throw Error('Graph edit revision changed.')
 const candidate=applyDojoGraphEdit(site,plan),candidateDigest=await copyDigest(candidate)
 return {scope,plan,candidate,candidateDigest,resultDigest:await copyDigest({scope,plan,candidateDigest})}
}
export async function verifyDojoGraphResult(action:GraphEditAction,result:unknown):Promise<boolean>{
 try{const x=result as GraphEditResult,expected=await proposeDojoGraphEdit(action);return !!x&&Object.keys(x).sort().join(',')==='candidate,candidateDigest,plan,resultDigest,scope'&&same(x,expected)}catch{return false}
}
const comparable=(n:ParameterInstance)=>[n.parentId,n.pageId,n.elementId,n.definitionId,n.attributes,n.directText,n.inlineCss,n.childIds]
/** Independent inert document rendering: verify target emitted value and exact
 * sibling markup for a single leaf, plus full graph structural verification.
 * This is not a browser geometry, service, or release qualification. */
export function verifyDojoGraphRenderer(before:Site,after:Site,plan:GraphEditPlan){
 try{
 const a=buildElementGraph(before),b=buildElementGraph(after)
 if(!verifyElementGraph(b).structuralVerified)return false
 if(plan.kind==='accent'){
 const css=document.createElement('div').style;css.color=plan.value
 return after.accent===plan.value&&Object.values(b.rules).some(rule=>rule.declarations.includes(css.color)||rule.declarations.includes(plan.value))
 }
 if(plan.kind==='structure'){
 const targetPage=plan.placement==='page'?plan.section:getActivePage(before).id
 if(findGraphInstances(b,'section-'+plan.section,targetPage).length!==1)return false
 const existing=before.pages??[getActivePage(before)];if(existing.some(p=>!after.pages?.some(q=>q.id===p.id&&(p.id===targetPage&&plan.placement==='section'?same({...p,sections:[...p.sections,plan.section]},q):same(p,q)))))return false
 const newContent=findGraphInstances(b,plan.section+'-body',targetPage);return newContent.length===1&&(!plan.body||newContent[0].directText.trim()===plan.body)
 }
 const scopedPage=plan.kind==='text'?plan.pageId:undefined
 const x=findGraphInstances(a,plan.id,scopedPage),y=findGraphInstances(b,plan.id,scopedPage)
 if(!x.length||x.length!==y.length||(!plan.shared&&x.length!==1))return false
 if(x.some(n=>!y.some(m=>m.id===n.id&&m.definitionId===n.definitionId&&m.pageId===n.pageId)))return false
 if(plan.kind==='style'){
 if(plan.key==='filter'&&(plan.shared||x.length!==1||a.definitions[x[0].definitionId]?.tag!=='img'||!same(before.mediaOverrides,after.mediaOverrides)))return false
 const prop=writableCssProperties[plan.key],expected=document.createElement('div').style;expected.setProperty(prop,plan.value)
 if(!expected.getPropertyValue(prop)||!y.every(n=>{const style=document.createElement('div').style;style.cssText=n.inlineCss;return n.declaredStyle[plan.key]===plan.value&&style.getPropertyValue(prop)===expected.getPropertyValue(prop)}))return false
 }else if(!y.every(n=>n.directText.trim()===plan.value||n.directText.trim()==='“'+plan.value+'”'))return false
 // Every other rendered instance must retain the same attributes, copy and inline style.
 if(Object.keys(a.instances).length!==Object.keys(b.instances).length)return false
 const touched=new Set(x.map(n=>n.id));return Object.values(a.instances).filter(n=>!touched.has(n.id)).every(n=>b.instances[n.id]&&same(comparable(n),comparable(b.instances[n.id])))
 }catch{return false}
}
export function graphEditReply(plan:GraphEditPlan){
 if(plan.kind==='style'&&plan.key==='filter')return 'Updated the displayed image appearance. The original image remains unchanged.'
 if(plan.kind==='accent')return 'Updated the site-wide accent to '+plan.value+'.'
 if(plan.kind==='structure')return 'Added the '+plan.section+' '+plan.placement+'. '+(plan.body?'Your supplied copy is included.':'Add your approved public information; I left unknown facts unresolved.')
 return 'Updated '+getElementLabel(plan.id)+(plan.kind==='style'?' · '+plan.key+' '+plan.value:' text')+(plan.shared?' across its shared site occurrences.':plan.kind==='text'&&plan.pageId?' on this page only.':'.')
}
