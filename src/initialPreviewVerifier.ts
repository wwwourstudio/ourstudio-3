// Structural qualification only, independent of the local composer.
import {appendRequestedPreviewPages,requestedStaticRoutes} from './requestedPreviewPages'
import {previewCopyKind} from './previewStarterCopy'
import {buildDependencyMap} from './dependencyMap'
import {documentFor} from './builderData'
import {paletteFromAccent} from './brandPalette'
import {contrastRatio} from './branding'
import {derivePreviewArt,validPreviewArt,alternatePreviewArt} from './initialPreviewArt'
import {generalNewSiteScope,generalPlanForSite,signedIntentClauses} from './generalDojoIntent'
import {originalLocalPrompt} from './promptBrief'
import {composeInitialPreview,composeInitialPreviewPair,previewDeclaredName,previewLayoutFor,type InitialPreview,type InitialPreviewPair} from './initialPreviewGraph'
import type {Site} from './builderData'
import {canonicalJson} from './releaseProtocol'
// The owner store canonicalizes object keys at readback. Structural equality
// must preserve exact values and array order, not transient insertion order.
const same=(a:unknown,b:unknown)=>a===undefined||b===undefined?a===b:canonicalJson(a)===canonicalJson(b)
export function verifyInitialPreview(prompt:string,candidate:InitialPreview,general=false,variant:'A'|'B'='A',legacy=false,expanded=true):boolean{
 try{
  prompt=originalLocalPrompt(prompt.trim())
  const {site,intent,graph}=candidate
  const required=general?generalNewSiteScope(prompt):null
  if(general&&(!required||!same(site.dojoIntent,required)||generalPlanForSite(site)?.releaseReady!==false))return false
  if(!general&&(site.dojoIntent||site.previewArt))return false
  const complete=general&&!legacy
  if(complete&&expanded&&required){
   const base=composeInitialPreview(prompt,true,false,false);if(!base)return false
   if(variant==='B'&&base.site.previewArt)base.site.previewArt=alternatePreviewArt(base.site.previewArt)
   const expected=appendRequestedPreviewPages(base.site,required,{explicitAbout:/\babout(?:\s+us)?\s+page\b/i.test(signedIntentClauses(prompt).positive)&&!/\b(?:about|our story)\b/i.test(signedIntentClauses(prompt).excluded+' '+signedIntentClauses(prompt).uncertain)})
   if(expected!==base.site){
    if(!verifyInitialPreview(prompt,base,true,variant,false,false)||!same(candidate.intent,base.intent)||!same(site,expected)||!same(graph,site.previewGraph))return false
    const actualPages=site.pages??[],existing=new Set(base.site.pages?.map(p=>p.id)),added=actualPages.filter(p=>!existing.has(p.id)),requested=requestedStaticRoutes(required)
    if(!added.length||added.some(p=>!requested.some(r=>same(p,r))&&!(p.id==='about'&&p.sections.join(',')==='about'&&/\babout(?:\s+us)?\s+page\b/i.test(prompt))))return false
    if(site.journeys.length||site.modules?.length||site.logo||site.buildPhase!=='local-preview')return false
    const html=documentFor(site,[],{exportMultiPage:true});const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);if(ids.length!==new Set(ids).size||added.some(p=>!html.includes('data-export-page="'+p.id+'"')||!html.includes('data-page-link="'+p.id+'"')))return false
    return !buildDependencyMap(site).compiled
   }
  }
  if(site.previewComposition!==(complete?'complete-v1':undefined))return false
  if(general){
   const expectedArt=derivePreviewArt(signedIntentClauses(prompt).positive)
   if(variant==='B')expectedArt.composition=expectedArt.composition==='split'?'stacked':'split'
   if(!validPreviewArt(site.previewArt)||!same(site.previewArt,expectedArt))return false
  }
  if(site.sourceKind!=='axiom.local-preview.v2'||site.buildPhase!=='local-preview'||site.logo||site.branding?.wordmarkOnly!==true||site.buildPlan||site.subtitle||site.title!==intent.name||site.textOverrides.brand!==intent.name||site.textOverrides['footer-brand']!==intent.name)return false
  if(previewDeclaredName(prompt,complete)!==intent.name)return false
  if(intent.name&&!/^[\p{L}\p{N}][\p{L}\p{N} .&'’–-]*$/u.test(intent.name))return false
  const scope=general?signedIntentClauses(prompt).positive:prompt.replace(/"[^"]*"/g,'')
  if(site.previewCopyKind!==previewCopyKind(scope))return false
  const layout=complete?previewLayoutFor(scope):undefined
  if(!same(site.previewLayout,layout))return false
  const gridRecs={Gallery:/\b(?:photography|photographer|gallery)\b/i,Portfolio:/\bportfolio\b/i,Rentals:/\brentals?\b/i,Products:/\b(?:products?|catalog|store|shop)\b/i,Listings:/\blistings?\b/i}
  const capabilityFor:Record<string,string>={Gallery:'gallery',Portfolio:'portfolio',Rentals:'rentals',Products:'catalog',Listings:'listings'}
  const excludedCapability=complete?[...(required?.excluded??[]),...(required?.uncertain??[])]:[]
  const found=Object.entries(gridRecs).filter(([key,r])=>r.test(scope)&&!excludedCapability.includes(capabilityFor[key])).map(([k])=>k)
  const expectedGrid=found.includes('Gallery')?'Gallery':found.includes('Portfolio')?'Portfolio':found.includes('Rentals')?'Rentals':found.includes('Products')?'Products':found.includes('Listings')?'Listings':null
  const negated=false
  if(intent.grid!==(negated?null:expectedGrid)||intent.dark!==(/\bdark\s+(?:theme|background|website|site|design)\b/i.test(scope)||/\bblack\s+(?:theme|background|website|site|design)\b/i.test(scope)&&!/\band\s+black\s+(?:theme|background|website|site|design)\b/i.test(scope)))return false
  const single=required?.kind==='app'||/\b(?:one[- ]page|single[- ]page|landing page)\b/i.test(scope)
  const excluded=general?signedIntentClauses(prompt).excluded+' '+signedIntentClauses(prompt).uncertain:''
  const about=!/\b(?:about|our story)\b/i.test(excluded),contact=!/\bcontact(?:\s+page)?\b/i.test(excluded)
  const includeMark=!/\b(?:logo|logos|wordmark|brand mark|brand marks)\b/i.test(excluded)
  const role=required?.requested.includes('services')&&!intent.grid?'Services':'About',slug=role.toLowerCase()
  const expectedSections=complete?['hero',...(intent.grid?['journeys']:[]),...(about?['about']:[]),...(contact?['contact']:[])]:single?(intent.grid==='Gallery'||intent.grid==='Portfolio'?['hero','journeys','about']:intent.grid?['hero','about','journeys']:['hero','about']):['hero']
  const expectedPages=[{id:'home',name:'Home',slug:'home',sections:expectedSections}]
  if(!single){
   if(intent.grid)expectedPages.push({id:intent.grid.toLowerCase(),name:intent.grid,slug:intent.grid.toLowerCase(),sections:['journeys']})
   if(about)expectedPages.push({id:slug,name:role,slug,sections:['about']})
   if(contact)expectedPages.push({id:'contact',name:'Contact',slug:'contact',sections:['contact']})
  }
  const target=single?(intent.grid?'#journeys':complete?about?'#about':contact?'#contact-details':'#top':'#about'):intent.grid?'page:'+intent.grid.toLowerCase():about?'page:'+slug:contact?'page:contact':'#top'
  if(!same(site.sections,expectedSections)||!same(site.pages,expectedPages)||site.activePageId!=='home'||site.about!==(complete?about:true)||!same(site.heroOrder,['kicker','title','subtitle','cta']))return false
  if([site.journeys,site.pricing,site.testimonials,site.faq,site.modules,site.footerSocialLinks].some(x=>!Array.isArray(x)||x.length!==0)||Object.keys(site.mediaOverrides).length||!same(site.linkOverrides,{'hero-cta':target,...(!single?{'header-cta':contact?'page:contact':'page:home'}:complete?{'header-cta':contact?'#contact-details':'#top'}:{})}))return false
  const text={"brand":intent.name,"hero-kicker":"Local preview · not published","hero-title":intent.name,"hero-subtitle":"","hero-cta":intent.grid?'View '+intent.grid.toLowerCase():complete&&!about&&contact?'Contact':complete&&!about&&!contact?'Home':'Learn more',"header-cta":(!single||complete)&&!contact?'Home':'Contact',"nav-page-home":"Home","about-label":single?'About':role,"about-title":single?'About':role,"about-body":"","footer-brand":intent.name,"footer-tagline":"","footer-top":"Back to top",...(intent.grid?{'journeys-label':'Overview','journeys-title':intent.grid,'journeys-all':'View items'}:{}),...((!single||complete)&&contact?{'contact-title':'Contact','contact-body':''}:{})}
  if(layout?.architectural)Object.assign(text,{'hero-title':'Architecture, framed by light.','hero-subtitle':'An editorial exploration of space, structure and atmosphere.','about-body':'Light reveals texture. Form defines space. Architectural photography brings them together.'})
  if(!same(Object.keys(site.textOverrides).sort(),Object.keys(text).sort())||Object.entries(text).some(([key,value])=>site.textOverrides[key]!==value))return false
  const requested=[...new Set((scope.match(/\b(?:blue|green|red|yellow|orange|purple|pink|brown|white|black|gray|grey|teal|navy|gold|silver|beige|cyan|magenta)\b/gi)??[]).map(x=>x.toLowerCase()))]
  // Independently bind each declared color name to its stable seed and role.
  const seed:Record<string,string>={blue:'#2563eb',green:'#16a34a',red:'#dc2626',yellow:'#eab308',orange:'#ea580c',purple:'#9333ea',pink:'#db2777',brown:'#795548',white:'#f8fafc',black:'#111111',gray:'#64748b',grey:'#64748b',teal:'#0d9488',navy:'#172554',gold:'#ca8a04',silver:'#94a3b8',beige:'#d6c7a8',cyan:'#0891b2',magenta:'#c026d3'}
  const exactColors=scope.match(/\b(blue|green|red|yellow|orange|purple|pink|brown|white|black|gray|grey|teal|navy|gold|silver|beige|cyan|magenta)(?:\s+and\s+(blue|green|red|yellow|orange|purple|pink|brown|white|black|gray|grey|teal|navy|gold|silver|beige|cyan|magenta))?\s+(?:website|web site|site|theme|design)\b/i)
  const first=exactColors?.[1]?.toLowerCase(),second=exactColors?.[2]?.toLowerCase()
  const roles=!intent.dark&&first&&requested.length===(second?2:1)&&(!second||seed[first]!==seed[second])?{primarySeed:seed[first],secondarySeed:seed[second??first]}:undefined
  const visual=!requested.length||(intent.dark&&requested.length===1&&requested[0]==='black')?null:{requested,status:roles?'provisional':'owner-input',...(roles?{roles}:{})}
  if(!same(intent.visual,visual)||!same(site.previewVisual,visual??undefined))return false
  const p=roles?paletteFromAccent(roles.primarySeed):null,q=roles?paletteFromAccent(roles.secondarySeed):null
  const fg=p?.bodyText??(intent.dark?'#f6f6f6':'#151515'),bg=p?.bodyBg??(intent.dark?'#151515':'#f6f6f6')
  const hb=p?.headerBg??'#151515',ht=p?.headerText??'#ffffff',gb=q?.heroBg??(intent.dark?'#222222':'#e6e6e6'),gt=q?.heroText??fg
  const cb=p?.accent??fg,ct=p?'#ffffff':bg
  if(site.accent!==(p?.accent??'#ffffff')||!same(site.styles,{body:{backgroundColor:bg,color:fg,fontFamily:'Arial, sans-serif'},header:{backgroundColor:hb,color:ht},footer:{backgroundColor:hb,color:ht},'section-hero':{backgroundColor:gb,color:gt,colorSource:'preview-role'},'hero-cta':{backgroundColor:cb,color:ct},'section-journeys':{backgroundColor:bg,color:fg},'section-about':{backgroundColor:bg,color:fg}}))return false
  if([[fg,bg],[ht,hb],[gt,gb],[ct,cb]].some(([a,b])=>contrastRatio(a,b)<4.5))return false
  const expectedConnections=negated?[]:['booking','payments','checkout','subscriptions','sign-in','account','database'].filter(x=>new RegExp('\\b'+x+'\\b','i').test(scope))
  if(!same(intent.connections,expectedConnections)||!same(graph,site.previewGraph))return false
  const seen=new Set<string>();for(const node of graph){if(seen.has(node.id)||node.parents.some(p=>!seen.has(p)))return false;seen.add(node.id)}
  const layoutNodes=complete?[...(includeMark?['preview-mark']:[]),...(intent.grid?['preview-grid-layout']:[]),...expectedPages.map(p=>'page:'+p.id)]:[]
  if(!same([...seen],['intent',...(visual?['visual-intent']:[]),'identity','hero',...(!complete||about?['about']:[]),...(intent.grid?['grid']:[]),...(!complete||contact?['contact']:[]),...expectedConnections.map(x=>'connection:'+x),...layoutNodes,'release']))return false
  const parentsFor:Record<string,string[]>={intent:[],'visual-intent':['intent'],identity:['intent'],hero:['identity'],about:['identity'],grid:['intent'],contact:['identity'],'preview-mark':['identity'],'preview-grid-layout':['grid'],release:['hero',...(!complete||about?['about']:[]),...(visual?['visual-intent']:[]),...(intent.grid?['grid']:[]),...(!complete||contact?['contact']:[]),...expectedConnections.map(x=>'connection:'+x),...layoutNodes]}
  for(const page of expectedPages)parentsFor['page:'+page.id]=['hero',...(page.sections.includes('journeys')?['preview-grid-layout']:[]),...(page.sections.includes('about')?['about']:[]),...(page.sections.includes('contact')?['contact']:[])]
  for(const n of graph)if(!same(n.parents,n.id.startsWith('connection:')?['intent']:parentsFor[n.id]))return false
  for(const n of graph)if(n.state!==(n.id==='visual-intent'?visual?.status:n.id==='intent'||(n.id==='identity'&&intent.name)||layoutNodes.includes(n.id)?'provisional':n.id==='release'||n.id.startsWith('connection:')?'unqualified':'owner-input'))return false
  const map=buildDependencyMap(site)
  if(visual?.status==='owner-input'&&map.nodeMap['leaf-preview-visual-intent']?.ownStatus!=='warning')return false
  if(map.compiled||map.nodeMap['leaf-local-preview-qualification']?.ownStatus!=='error')return false
  for(const x of expectedConnections)if(map.nodeMap['leaf-preview-connection-'+x]?.ownStatus!=='error')return false
  const html=documentFor(site,[],{exportMultiPage:true})
  if(/Northline|Dolomites|Canadian Rockies|images\.unsplash\.com|fonts\.googleapis\.com/.test(html)||!html.includes('Local preview · not published')||/\[(?:Add your|Business name|Describe what)/.test(html))return false
  return true
 }catch{return false}
}

/** Both full drafts pass exact independent scope checks; the only permitted
 * difference is the declared visual composition. */
export function verifyInitialPreviewPair(prompt:string,pair:InitialPreviewPair,legacy=false,expanded=true):boolean{
 try{
  if(!pair||Object.keys(pair).sort().join(',')!=='a,b'||!verifyInitialPreview(prompt,pair.a,true,'A',legacy,expanded)||!verifyInitialPreview(prompt,pair.b,true,'B',legacy,expanded))return false
  const {previewArt:aArt,...aSite}=pair.a.site,{previewArt:bArt,...bSite}=pair.b.site
  return aArt?.composition!==bArt?.composition&&same(aSite,bSite)&&same(pair.a.intent,pair.b.intent)&&same(pair.a.graph,pair.b.graph)
 }catch{return false}
}

// Requalify stored choices after reload before showing or committing either.
export function verifySavedPreviewPair(prompt:string,a:Site,b:Site):boolean{
 const legacy=a.previewComposition===undefined&&b.previewComposition===undefined
 const expanded=a.previewComposition==='complete-v2'&&b.previewComposition==='complete-v2'
 const expected=composeInitialPreviewPair(prompt,legacy,expanded)
 return Boolean(expected&&verifyInitialPreviewPair(prompt,{a:{...expected.a,site:a},b:{...expected.b,site:b}},legacy,expanded))
}
