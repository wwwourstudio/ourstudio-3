// A bounded local composition, not a trained model or an approved release.
// Only declared structure and an explicit owner-supplied name may cross the boundary.
import type { Site, SectionId, SitePage } from './builderData'
import {appendRequestedPreviewPages} from './requestedPreviewPages'
import {derivePreviewArt,alternatePreviewArt} from './initialPreviewArt'
import {previewCopyKind} from './previewStarterCopy'
import { detectCategory } from './plannerContract'
import {generalNewSiteScope,signedIntentClauses} from './generalDojoIntent'
import { originalLocalPrompt } from './promptBrief'
import {declaredPreviewVisual,previewRoleStyles,type PreviewVisual} from './initialPreviewVisual'
export type PreviewGrid = 'Gallery' | 'Portfolio' | 'Rentals' | 'Products' | 'Listings'
export type PreviewIntent = { name:string; grid:PreviewGrid|null; dark:boolean; visual:PreviewVisual|null; connections:string[] }
export type PreviewGraphNode = {id:string; parents:string[]; state:'provisional'|'owner-input'|'unqualified'}
export type InitialPreview = { intent:PreviewIntent; graph:PreviewGraphNode[]; site:Site }
const kinds = /\b(blog|articles?|news posts?)\b/i
/** Natural name declarations: quoted names or title-case tokens following called/named,
 * ending at punctuation or the start of the next unambiguous clause. */
export function previewDeclaredName(prompt:string, natural=false):string|null{
 const quoted=[...prompt.matchAll(/\b(?:named|called)\s+"([^"\n]{1,60})"/gi)]
 if(quoted.length>1)return null
 if(quoted.length===1)return quoted[0][1].trim()
 if(!natural)return ''
 const declarations=[...prompt.matchAll(/\b(?:named|called)\s+([\p{Lu}\p{N}][\p{L}\p{N}'’–-]*(?:\s+(?:&|and|of|the|[\p{Lu}\p{N}][\p{L}\p{N}'’–-]*))*)(?=\s*(?:[.,;!?]|$)|\s+(?:with|for|that|which|and\s+(?:create|include|add|make))\b)/gu)]
 return declarations.length>1?null:declarations[0]?.[1].trim()??''
}
export function previewLayoutFor(scope:string){
 const architectural=/\barchitectural photography\b/i.test(scope)
 const horizontal=/\bhorizontal\s+(?:portfolio\s+)?gallery\b/i.test(scope)
 const cinematic=/\b(?:full[- ]bleed|cinematic)\b/i.test(scope)&&/\bhero\b/i.test(scope)
 return architectural||horizontal||cinematic?{architectural,horizontal,cinematic}:undefined
}
export function composeInitialPreview(prompt:string, general=false, legacy=false,expanded=true):InitialPreview|null {
  const p=originalLocalPrompt(prompt.trim())
  const dojoIntent=general?generalNewSiteScope(p):null
  if(general&&!dojoIntent)return null
  if(!general&&(p.length>600||/[\x00-\x1f<>]/.test(p)||! /^(?:(?:please|i want to|i would like to)\s+)?(?:build|make|create|design)(?:\s+me)?\s+/i.test(p)||!/\b(?:website|web site|site|portfolio)\b/i.test(p)||kinds.test(p)||detectCategory(p)!=='unspecified'||/\b(?:without|omit|exclude|never|not|don't|avoid)\b/i.test(p)))return null
  const name=previewDeclaredName(p,general&&!legacy)
  if(name===null)return null
  if(name&&(!/^[\p{L}\p{N}][\p{L}\p{N} .&'’–-]*$/u.test(name)))return null
  // Do not mistake a quoted business name for a structural instruction.
  const scope=general?signedIntentClauses(p).positive:p.replace(/"[^"]*"/g,'')
  const candidates:PreviewGrid[]=[]
  if(/\b(?:photography|photographer|gallery)\b/i.test(scope))candidates.push('Gallery')
  if(/\bportfolio\b/i.test(scope)&&(!candidates.includes('Gallery')||general&&!legacy))candidates.push('Portfolio')
  if(/\b(?:rentals?|rental company)\b/i.test(scope))candidates.push('Rentals')
  if(/\b(?:products?|catalog|store|shop)\b/i.test(scope))candidates.push('Products')
  if(/\blistings?\b/i.test(scope)&&(general&&!legacy||!candidates.some(x=>x==='Rentals'||x==='Products')))candidates.push('Listings')
  if(!general&&candidates.length>1)return null
  const neglected=/\b(?:without|omit|exclude|never|not|don't|avoid|except|remove|delete)\b/i.test(scope)
  const gridCapability:Record<PreviewGrid,string>={Gallery:'gallery',Portfolio:'portfolio',Rentals:'rentals',Products:'catalog',Listings:'listings'}
  const blocked=general&&!legacy?[...(dojoIntent?.excluded??[]),...(dojoIntent?.uncertain??[])]:[]
  const grid=candidates.find(candidate=>!blocked.includes(gridCapability[candidate]))??null
  const dark=(/\bdark\s+(?:theme|background|website|site|design)\b/i.test(scope)||/\bblack\s+(?:theme|background|website|site|design)\b/i.test(scope)&&!/\band\s+black\s+(?:theme|background|website|site|design)\b/i.test(scope))
  const connections=(['booking','payments','checkout','subscriptions','sign-in','account','database'].filter(x=>new RegExp('\\b'+x+'\\b','i').test(scope)))
  const visual=declaredPreviewVisual(scope,dark)
  const intent={name,grid,dark,visual,connections}
  // A new website exposes distinct requested content roles, not duplicate
  // Home clones. Explicit single-page intent and app/workspace previews retain
  // their original one-page composition (unqualified app pages belong to the plan).
  const single=dojoIntent?.kind==='app'||/\b(?:one[- ]page|single[- ]page|landing page)\b/i.test(scope)
  const excluded=general?signedIntentClauses(p).excluded+' '+signedIntentClauses(p).uncertain:''
  const includeAbout=!/\b(?:about|our story)\b/i.test(excluded)
  const includeContact=!/\bcontact(?:\s+page)?\b/i.test(excluded)
  const offerName=dojoIntent?.requested.includes('services')&&!grid?'Services':'About'
  const offerSlug=offerName.toLowerCase()
  const complete=general&&!legacy
  const layout=complete?previewLayoutFor(scope):undefined
  const includeMark=!/\b(?:logo|logos|wordmark|brand mark|brand marks)\b/i.test(excluded)
  const singleSections:SectionId[]=complete?(['hero',...(grid?['journeys']:[]),...(includeAbout?['about']:[]),...(includeContact?['contact']:[])] as SectionId[]):grid==='Gallery'||grid==='Portfolio'?['hero','journeys','about']:grid?['hero','about','journeys']:['hero','about']
  // The Home page is a real overview, with separate dedicated pages for
  // deeper navigation. Do not duplicate owner records or invent business data.
  const sections:SectionId[]=complete||single?singleSections:['hero']
  const pages:SitePage[]=single?[{id:'home',name:'Home',slug:'home',sections}]:[
    {id:'home',name:'Home',slug:'home',sections},
    ...(grid?[{id:grid.toLowerCase(),name:grid,slug:grid.toLowerCase(),sections:['journeys'] as SectionId[]}]:[]),
    ...(includeAbout?[{id:offerSlug,name:offerName,slug:offerSlug,sections:['about'] as SectionId[]}]:[]),
    ...(includeContact?[{id:'contact',name:'Contact',slug:'contact',sections:['contact'] as SectionId[]}]:[])
  ]
  const heroTarget=single?(grid?'#journeys':complete?includeAbout?'#about':includeContact?'#contact-details':'#top':'#about'):grid?'page:'+grid.toLowerCase():includeAbout?'page:'+offerSlug:includeContact?'page:contact':'#top'
  const textOverrides:Site['textOverrides']={'brand':name,'hero-kicker':'Local preview · not published','hero-title':name,'hero-subtitle':'','hero-cta':grid?'View '+grid.toLowerCase():complete&&!includeAbout&&includeContact?'Contact':complete&&!includeAbout&&!includeContact?'Home':'Learn more','header-cta':(!single||complete)&&!includeContact?'Home':'Contact','nav-page-home':'Home','about-label':single?'About':offerName,'about-title':single?'About':offerName,'about-body':'','footer-brand':name,'footer-tagline':'','footer-top':'Back to top'}
  if(grid)Object.assign(textOverrides,{'journeys-label':'Overview','journeys-title':grid,'journeys-all':'View items'})
  if((!single||complete)&&includeContact)Object.assign(textOverrides,{'contact-title':'Contact','contact-body':''})
  const roleStyles=previewRoleStyles(dark,visual)
  const site:Site={title:name,subtitle:'',accent:roleStyles.accent,compact:false,about:complete?includeAbout:true,sections,heroOrder:['kicker','title','subtitle','cta'],journeys:[],pricing:[],testimonials:[],faq:[],pages,activePageId:'home',textOverrides,styles:roleStyles.styles,mediaOverrides:{},linkOverrides:{'hero-cta':heroTarget,...(!single?{'header-cta':includeContact?'page:contact':'page:home'}:complete?{'header-cta':includeContact?'#contact-details':'#top'}:{})},footerSocialLinks:[],branding:{wordmarkOnly:true},modules:[],buildPhase:'local-preview',sourceKind:'axiom.local-preview.v2',previewVisual:visual??undefined}
  const graph:PreviewGraphNode[]=[{id:'intent',parents:[],state:'provisional'},...(visual?[{id:'visual-intent',parents:['intent'],state:visual.status}]:[]),{id:'identity',parents:['intent'],state:name?'provisional':'owner-input'},{id:'hero',parents:['identity'],state:'owner-input'},...(!complete||includeAbout?[{id:'about',parents:['identity'],state:'owner-input' as const}]:[]),...(grid?[{id:'grid',parents:['intent'],state:'owner-input' as const}]:[]),...(!complete||includeContact?[{id:'contact',parents:['identity'],state:'owner-input' as const}]:[]),...connections.map(x=>({id:'connection:'+x,parents:['intent'],state:'unqualified' as const})),{id:'release',parents:['hero',...(!complete||includeAbout?['about']:[]),...(visual?['visual-intent']:[]),...(grid?['grid']:[]),...(!complete||includeContact?['contact']:[]),...connections.map(x=>'connection:'+x)],state:'unqualified'}]
  if(complete){
    site.previewComposition='complete-v1'
    if(layout)site.previewLayout=layout
    if(layout?.architectural){site.textOverrides['hero-title']='Architecture, framed by light.';site.textOverrides['hero-subtitle']='An editorial exploration of space, structure and atmosphere.';site.textOverrides['about-body']='Light reveals texture. Form defines space. Architectural photography brings them together.'}
    // These are provisional rendering capabilities, not owner facts or completed requirements.
    const layoutNodes:PreviewGraphNode[]=[
      ...(includeMark?[{id:'preview-mark',parents:['identity'],state:'provisional' as const}]:[]),
      ...(grid?[{id:'preview-grid-layout',parents:['grid'],state:'provisional' as const}]:[]),
      ...pages.map(page=>({id:'page:'+page.id,parents:['hero',...(page.sections.includes('journeys')?['preview-grid-layout']:[]),...(page.sections.includes('about')?['about']:[]),...(page.sections.includes('contact')?['contact']:[])],state:'provisional' as const}))
    ]
    const release=graph.pop()!
    graph.push(...layoutNodes,{...release,parents:[...release.parents,...layoutNodes.map(node=>node.id)]})
  }
  site.previewCopyKind=previewCopyKind(scope)
  site.previewGraph=graph
  if(dojoIntent){site.dojoIntent=dojoIntent;site.previewArt=derivePreviewArt(scope)}
  const next=complete&&expanded&&dojoIntent?appendRequestedPreviewPages(site,dojoIntent,{explicitAbout:/\babout(?:\s+us)?\s+page\b/i.test(scope)&&includeAbout}):site
  return {intent,graph:next.previewGraph??graph,site:next}
}

export type InitialPreviewPair={a:InitialPreview;b:InitialPreview}
export function composeInitialPreviewPair(prompt:string,legacy=false,expanded=true):InitialPreviewPair|null{
 const a=composeInitialPreview(prompt,true,legacy,expanded)
 if(!a?.site.previewArt)return null
 const b:InitialPreview=structuredClone(a)
 b.site.previewArt=alternatePreviewArt(a.site.previewArt)
 return {a,b}
}
