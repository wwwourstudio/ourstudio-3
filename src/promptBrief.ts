import {generalNewSiteScope} from './generalDojoIntent.ts'
import {compileGeneralDojo} from './generalDojoGraph.ts'
export type BriefCategory='clinic'|'service'|'catalog'|'unspecified'
export const BRIEF_PALETTES=['Clean blue and white','Minimal black and white','Warm neutral'] as const
export type BriefPalette=typeof BRIEF_PALETTES[number]
export function detectRawCategory(prompt:string):BriefCategory {
 const p=prompt.trim().toLowerCase().replace(/[.!?]+$/,'').replace(/\s+/g,' ')
 // Explicit supported category or a tightly anchored request only. Other text is never uploaded or interpreted as fact.
 const subject='(?:doctor|doctors|doctor\'s office|doctor office|clinic|medical practice|healthcare clinic)'
 const lead='(?:(?:i want to |i would like to |please )?(?:create|build|make|design)(?: me)? )?(?:a |an |the )?'
 if(new RegExp('^'+lead+'(?:'+subject+' (?:website|site)|(?:website|site) for (?:a |an |the )?'+subject+')$').test(p))return 'clinic'
 if(/^((create|build|make|design)( me)? (a |an |the )?)?(service[- ]business|service) (website|site)$/.test(p))return 'service'
 if(/^((create|build|make|design)( me)? (a |an |the )?)?(product catalog|catalog) (website|site)$/.test(p))return 'catalog'
 return 'unspecified'
}

/** Only exact supported palette suffixes are recognized, and still require owner confirmation. */
export function inspectGraphRequest(prompt:string){
 const m=/^(.*) with (clean blue and white|minimal black and white|warm neutral) colors[.!?]?$/i.exec(prompt.trim())
 const base=m?m[1]:prompt
 const category=detectRawCategory(base)
 const requestedPalette=category!=='unspecified'&&m?BRIEF_PALETTES.find(p=>p.toLowerCase()===m[2].toLowerCase()):undefined
 return {category,requestedPalette}
}
export function matchDirectBlog(brief:string){
 return /^(?:(?:i want to |i would like to |please )?(?:make|build|create|design|start)(?: me)? )?(?:my |a |an |the )?(?:(dark|light|minimal|modern|personal|travel|food|photography) )?(?:blog(?: website| site)?|custom editorial website with a blog)(?: (?:called|named) [“"]?([\p{L}\p{N} &'-]{1,56})[”"]?)?[.!]?$/iu.exec(brief.trim())
}
export type LocalPromptBrief={
 original:string
 category:Exclude<BriefCategory,'unspecified'>|'blog'|'general'
 requestedPalette?:BriefPalette
 requestedStyle?:string
 declaredTitle?:string
 unknown:string[]
 graph:string[]
 text:string
}
const separator='\n\nLocal website brief (review before sending):\n'
const inlineSeparator='\n\nBuild requirements: '
/** Pure, bounded local structure; no provider, model, facts or approval. */
export function createLocalPromptBrief(original:string):LocalPromptBrief|null {
 if(typeof original!=='string'||original!==original.trim()||!original||original.length>1000||(original.includes(separator)||original.includes(inlineSeparator)))return null
 const {category,requestedPalette}=inspectGraphRequest(original)
 const blog=category==='unspecified'?matchDirectBlog(original):null
 if(!blog&&category==='unspecified'){
  const scope=generalNewSiteScope(original)
  if(!scope)return null
  const compiled=compileGeneralDojo(scope)
  const graph=compiled.nodes.map(n=>n.id)
  const unknown=['Review the original request','Public identity and content','Public contact','Visual direction','Owner dashboard and authorized service connections']
  const details=[`Scope: Custom ${scope.kind}`,`Requested functional branches: ${compiled.capabilities.join(', ')||'none confirmed'}`, 'Required: custom design, owner dashboard, active-capability controls, responsive checks and owner-approved release.',`Unresolved: ${unknown.join('; ')}`, 'No assumed facts, connected services, approval or publication.']
  const text=original+separator+details.join('\n')
  if(text.length>1000)return null
  return {original,category:'general',unknown,graph,text}
 }
 const kind=blog?'blog':category as Exclude<BriefCategory,'unspecified'>
 const requestedStyle=blog?.[1]?.toLowerCase(), declaredTitle=blog?.[2]?.trim()
 const unknown=kind==='blog'?[...(!declaredTitle?['Public blog name']:[]),'Introduction','Articles and authors']:['Exact public name',kind==='catalog'?'Public product details':'Public service details','Public contact',requestedPalette?'Confirm requested palette':'Visual brand direction']
 const graph=kind==='blog'?['Blog draft','Categories','Article search and reader','Local article editor']:['Brand','Identity','Offering','Contact','Header','Content','Footer','Site']
 const label=({clinic:'Doctor or clinic website',service:'Service-business website',catalog:'Product catalog website',blog:'Blog website'})[kind]
 const details=[`Scope: ${label}`,...(requestedPalette?[`Requested palette: ${requestedPalette} (confirm before build)`]:[]),...(requestedStyle?[`Requested blog style: ${requestedStyle}`]:[]),...(declaredTitle?[`Declared title: ${declaredTitle}`]:[]),`Local graph: ${(kind==='blog'?graph.join('; '):'Brand + Identity → Header; Brand + Offering → Content; Brand + Contact → Footer; Header + Content + Footer → Site')}`,`Unresolved: ${unknown.join('; ')}`,'Use only confirmed public details. No assumed facts, connected services, approval or publication.']
 const text=original+separator+details.join('\n')
 if(text.length>1000)return null
 return {original,category:kind,requestedPalette,requestedStyle,declaredTitle,unknown,graph,text}
}
/** Natural editable representation of the same bounded graph. Prior saved
 * structured briefs remain valid; only an exact projection unwraps. */
export function createInlinePromptBrief(original:string):LocalPromptBrief|null {
 const brief=createLocalPromptBrief(original)
 if(!brief)return null
 const scope=brief.category==='general'?generalNewSiteScope(original):null
 const capabilities=scope?compileGeneralDojo(scope).capabilities:[]
 const requirements=scope
   ? `Plan a bespoke ${scope.kind} with ${capabilities.length?`the requested ${capabilities.join(', ')} functional branches`:'no additional functional branches assumed'}. Include the owner dashboard and controls required by active capabilities, responsive checks, and an owner-approved release.`
   : brief.category==='blog'
     ? 'Plan a custom blog with a draft, categories, article search and reader, and a local article editor.'
     : 'Plan the custom site with brand and identity informing the header, brand and offering informing the content, and brand and contact informing the footer. Compose those three into the site.'
 const confirmed=[brief.requestedPalette?`Use the requested ${brief.requestedPalette} palette only after confirmation.`:'',brief.requestedStyle?`Retain the requested ${brief.requestedStyle} blog style.`:'',brief.declaredTitle?`Retain the declared title ${brief.declaredTitle}.`:''].filter(Boolean).join(' ')
 const paragraph=[requirements,confirmed,`Clarify only unresolved information: ${brief.unknown.join('; ')}.`, 'Use confirmed public details only; do not assume facts, services, permissions or publication.'].filter(Boolean).join(' ')
 const text=original+inlineSeparator+paragraph
 return text.length<=1000?{...brief,text}:null
}

/** Unwrap only the exact locally reproducible projection. Any edited notes remain ordinary text. */
export function originalLocalPrompt(text:string):string{
 const i=text.indexOf(separator)
 if(i>=0){const original=text.slice(0,i);return createLocalPromptBrief(original)?.text===text?original:text}
 const j=text.indexOf(inlineSeparator)
 if(j<0)return text
 const original=text.slice(0,j)
 return createInlinePromptBrief(original)?.text===text?original:text
}

/** Client-only projection. Keep the actual qualified private planner source
 * and its runtime pins byte-identical; an exact local enhanced brief is
 * unwrapped before calling that pinned contract, never sent as raw text. */
export function advisoryPromptFor(text:string):string{
 const original=originalLocalPrompt(text)
 const requested=inspectGraphRequest(original)
 return requested.category!=='unspecified'&&requested.requestedPalette
  ?original.replace(/ with (clean blue and white|minimal black and white|warm neutral) colors[.!?]?$/i,'')
  :original
}
