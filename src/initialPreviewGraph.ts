// A bounded local composition, not a trained model or an approved release.
// Only declared structure and one explicitly quoted name may cross the boundary.
import type { Site, SectionId, SitePage } from './builderData'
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
export function composeInitialPreview(prompt:string, general=false):InitialPreview|null {
  const p=originalLocalPrompt(prompt.trim())
  const dojoIntent=general?generalNewSiteScope(p):null
  if(general&&!dojoIntent)return null
  if(!general&&(p.length>600||/[\x00-\x1f<>]/.test(p)||! /^(?:(?:please|i want to|i would like to)\s+)?(?:build|make|create|design)(?:\s+me)?\s+/i.test(p)||!/\b(?:website|web site|site|portfolio)\b/i.test(p)||kinds.test(p)||detectCategory(p)!=='unspecified'||/\b(?:without|omit|exclude|never|not|don't|avoid)\b/i.test(p)))return null
  const names=[...p.matchAll(/\b(?:named|called)\s+"([^"]{1,60})"/gi)]
  if(names.length>1)return null
  const name=names[0]?.[1].trim()??''
  if(name&&(!/^[\p{L}\p{N}][\p{L}\p{N} .&'’–-]*$/u.test(name)))return null
  // Do not mistake a quoted business name for a structural instruction.
  const scope=general?signedIntentClauses(p).positive:p.replace(/"[^"]*"/g,'')
  const candidates:PreviewGrid[]=[]
  if(/\b(?:photography|photographer|gallery)\b/i.test(scope))candidates.push('Gallery')
  else if(/\bportfolio\b/i.test(scope))candidates.push('Portfolio')
  if(/\b(?:rentals?|rental company)\b/i.test(scope))candidates.push('Rentals')
  if(/\b(?:products?|catalog|store|shop)\b/i.test(scope))candidates.push('Products')
  if(/\blistings?\b/i.test(scope)&&!candidates.some(x=>x==='Rentals'||x==='Products'))candidates.push('Listings')
  if(!general&&candidates.length>1)return null
  const neglected=/\b(?:without|omit|exclude|never|not|don't|avoid|except|remove|delete)\b/i.test(scope)
  const grid=candidates[0]??null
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
  const singleSections:SectionId[]=grid==='Gallery'||grid==='Portfolio'?['hero','journeys','about']:grid?['hero','about','journeys']:['hero','about']
  const sections:SectionId[]=single?singleSections:['hero']
  const pages:SitePage[]=single?[{id:'home',name:'Home',slug:'home',sections}]:[
    {id:'home',name:'Home',slug:'home',sections:['hero']},
    ...(grid?[{id:grid.toLowerCase(),name:grid,slug:grid.toLowerCase(),sections:['journeys'] as SectionId[]}]:[]),
    ...(includeAbout?[{id:offerSlug,name:offerName,slug:offerSlug,sections:['about'] as SectionId[]}]:[]),
    ...(includeContact?[{id:'contact',name:'Contact',slug:'contact',sections:['contact'] as SectionId[]}]:[])
  ]
  const heroTarget=single?(grid?'#journeys':'#about'):grid?'page:'+grid.toLowerCase():includeAbout?'page:'+offerSlug:includeContact?'page:contact':'#top'
  const textOverrides:Site['textOverrides']={'brand':name,'hero-kicker':'Local preview · not published','hero-title':name,'hero-subtitle':'','hero-cta':grid?'View '+grid.toLowerCase():'Learn more','header-cta':!single&&!includeContact?'Home':'Contact','nav-page-home':'Home','about-label':single?'About':offerName,'about-title':single?'About':offerName,'about-body':'','footer-brand':name,'footer-tagline':'','footer-top':'Back to top'}
  if(grid)Object.assign(textOverrides,{'journeys-label':'Overview','journeys-title':grid,'journeys-all':'View items'})
  if(!single&&includeContact)Object.assign(textOverrides,{'contact-title':'Contact','contact-body':''})
  const roleStyles=previewRoleStyles(dark,visual)
  const site:Site={title:name,subtitle:'',accent:roleStyles.accent,compact:false,about:true,sections,heroOrder:['kicker','title','subtitle','cta'],journeys:[],pricing:[],testimonials:[],faq:[],pages,activePageId:'home',textOverrides,styles:roleStyles.styles,mediaOverrides:{},linkOverrides:{'hero-cta':heroTarget,...(!single?{'header-cta':includeContact?'page:contact':'page:home'}:{})},footerSocialLinks:[],branding:{wordmarkOnly:true},modules:[],buildPhase:'local-preview',sourceKind:'axiom.local-preview.v2',previewVisual:visual??undefined}
  const graph:PreviewGraphNode[]=[{id:'intent',parents:[],state:'provisional'},...(visual?[{id:'visual-intent',parents:['intent'],state:visual.status}]:[]),{id:'identity',parents:['intent'],state:name?'provisional':'owner-input'},{id:'hero',parents:['identity'],state:'owner-input'},{id:'about',parents:['identity'],state:'owner-input'},...(grid?[{id:'grid',parents:['intent'],state:'owner-input' as const}]:[]),{id:'contact',parents:['identity'],state:'owner-input'},...connections.map(x=>({id:'connection:'+x,parents:['intent'],state:'unqualified' as const})),{id:'release',parents:['hero','about',...(visual?['visual-intent']:[]),...(grid?['grid']:[]),'contact',...connections.map(x=>'connection:'+x)],state:'unqualified'}]
  site.previewCopyKind=previewCopyKind(scope)
  site.previewGraph=graph
  if(dojoIntent){site.dojoIntent=dojoIntent;site.previewArt=derivePreviewArt(scope)}
  return {intent,graph,site}
}

export type InitialPreviewPair={a:InitialPreview;b:InitialPreview}
export function composeInitialPreviewPair(prompt:string):InitialPreviewPair|null{
 const a=composeInitialPreview(prompt,true)
 if(!a?.site.previewArt)return null
 const b:InitialPreview=structuredClone(a)
 b.site.previewArt=alternatePreviewArt(a.site.previewArt)
 return {a,b}
}
