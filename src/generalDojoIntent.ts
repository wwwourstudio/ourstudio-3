import {compileGeneralDojo, GENERAL_CAPABILITIES, type GoalScope} from './generalDojoGraph.ts'
import {validResponsiveEvidence,type ResponsiveEvidence} from './responsiveVerification'
import {hasRequestedPage} from './requestedPreviewPages'
import type { Site } from './builderData'
const modulesToCapability:Record<string,string>={'app-workspace':'workspace'}
/** Persistent signed clause state. Known connective syntax only; unknown
 * or contradictory intentions remain questions. Quoted names cannot activate
 * capabilities and no private text is sent to Matrix. */
export function signedIntentClauses(prompt:string){
 const source=prompt.replace(/"[^"]*"/g,' ')
 const clauses:{sign:'include'|'exclude'|'ask';text:string}[]=[]
 let sign:'include'|'exclude'|'ask'='include',offset=0
 const marker=/\b(?:but\s+(?:do\s+not|don['’]t)\s+(?:include|add|take|use|have|want)|rather\s+than|instead\s+of|but\s+not|without|do\s+not\s+(?:include|add|take|use|have|want)|don['’]t\s+(?:include|add|take|use|have|want)|leave\s+out|exclude|omit|no\s+need\s+for|not\s+sure\s+(?:about|if)|not\s+only|not\s+necessarily|no|not|never|except|avoid|maybe|perhaps|possibly|consider|but\s+(?:with|include|add|do|take)|also\s+(?:include|add)|do\s+include)\b/gi
 for(const m of source.matchAll(marker)){
   const text=source.slice(offset,m.index).trim();if(text)clauses.push({sign,text})
   const cue=m[0].toLowerCase()
   sign=/^(?:maybe|perhaps|possibly|consider|not\s+sure|not\s+only|not\s+necessarily)/.test(cue)?'ask':/^(?:but\s+(?:with|include|add|do|take)|also\s+(?:include|add)|do\s+include)$/.test(cue)?'include':'exclude'
   offset=m.index!+m[0].length
 }
 const tail=source.slice(offset).trim();if(tail)clauses.push({sign,text:tail})
 if((prompt.match(/"/g)??[]).length%2!==0)return {positive:'',excluded:'',uncertain:source,clauses:[{sign:'ask' as const,text:source}]}
 return {positive:clauses.filter(c=>c.sign==='include').map(c=>c.text).join(' '),excluded:clauses.filter(c=>c.sign==='exclude').map(c=>c.text).join(' '),uncertain:clauses.filter(c=>c.sign==='ask').map(c=>c.text).join(' '),clauses}
}
/** Recognize explicit creation syntax, not a category classifier. Ambiguous or
 * negated feature language remains for owner review, never creates endpoints. */
export function generalNewSiteScope(prompt:string):GoalScope|null{
 const p=prompt.trim()
 if(!p||p.length>600||/[<>\x00-\x1f]/.test(p))return null
 const scope=p.replace(/"[^"]*"/g,'')
 const target=/\b(?:website|web site|site|web app|app|application|portal|dashboard|portfolio|blog|store|shop)\b/i
 const creation=/^(?:(?:please\s+)?(?:i want to\s+|i would like to\s+)?(?:build|make|create|design|start|launch)(?:\s+me)?\s+|i (?:want|need|would like)\s+)/i
 // The homepage is a build input, so a declarative noun phrase is sufficient.
 // Questions and existing-project actions are not silently interpreted as new work.
 const nounPhrase=!/\?/.test(scope)&&!/^(?:what|why|how|which|when|where|who|can|could|should|is|are|do|does|delete|remove|edit|change|update|fix|publish|open|show|review|connect|install|download|add)\b/i.test(scope)&&/^[\p{L}\p{N}][\p{L}\p{N} .,&'’–-]*$/u.test(scope)
 if(!target.test(scope)||(!creation.test(scope)&&!nounPhrase))return null
 const signed=signedIntentClauses(p)
 const kind=/\b(?:web app|app|application|portal|dashboard)\b/i.test(signed.positive)?'app':'website'
 const requested=new Set<string>(),excluded=new Set<string>(),uncertain=new Set<string>()
 if(kind==='app')requested.add('workspace')
 {
  const words:Record<string,RegExp>={
   gallery:/\b(?:photography|photographer|gallery)\b/i,portfolio:/\bportfolio\b/i,services:/\bservices?\b/i,
   catalog:/\b(?:products?|catalog)\b/i,store:/\b(?:store|shop|ecommerce|e-commerce|cart)\b/i,checkout:/\bcheckout\b/i,
   booking:/\b(?:booking|appointments?|reservations?)\b/i,rentals:/\brentals?\b/i,listings:/\blistings?\b/i,
   blog:/\b(?:blog|articles?|journal)\b/i,newsletter:/\bnewsletter\b/i,pricing:/\bpricing\b/i,faq:/\bfaq\b/i,
   'sign-in':/\b(?:sign-in|sign in|login|visitor accounts?|user accounts?)\b/i,
   'contact-form':/\bcontact form\b/i,payments:/\bpayments?\b/i,subscriptions:/\bsubscriptions?\b/i,
   database:/\b(?:database|firebase|connected data)\b/i,'ai-tool':/\b(?:ai tool|ai app|ai-powered|image generator|video generator)\b/i,
   'scene-3d':/\b3d\b/i,video:/\b(?:video|videos)\b/i,
  }
  for(const [id,match] of Object.entries(words)){
   if(match.test(signed.positive))requested.add(id)
   if(match.test(signed.excluded))excluded.add(id)
   if(match.test(signed.uncertain))uncertain.add(id)
  }
  for(const id of [...requested])if(excluded.has(id)||uncertain.has(id)){requested.delete(id);excluded.delete(id);uncertain.add(id)}
  for(const id of [...excluded])if(uncertain.has(id))excluded.delete(id)
 }
 return {kind,requested:[...requested].sort(),installed:[],reviewIntent:true,excluded:[...excluded].sort(),uncertain:[...uncertain].sort()}
}
/** Recompute from the actual active modules. Planned controls are visibly
 * planned; installed previews are still unqualified. Never create a login. */
export function scopeForSite(site:Site):GoalScope|null{
 if(!site.dojoIntent)return null
 const known=new Set(GENERAL_CAPABILITIES.map(x=>x.id))
 const installed=[...new Set((site.modules??[]).map(m=>modulesToCapability[m.type]??m.type))].filter(x=>known.has(x)).sort()
 const scope={...site.dojoIntent,installed}
 compileGeneralDojo(scope)
 return scope
}
export function followUpForScope(scope:GoalScope){
 const uncertain=scope.uncertain??[]
 const plan=compileGeneralDojo(scope)
 const conflicts=(scope.excluded??[]).filter(id=>plan.capabilities.includes(id))
 const names=(ids:string[])=>ids.map(id=>GENERAL_CAPABILITIES.find(c=>c.id===id)?.label??id).join(', ')
 if(conflicts.length)return 'Your brief excludes '+names(conflicts)+', but another requested feature depends on it. Should we remove the dependent feature or keep the prerequisite? Nothing is activated.'
 if(uncertain.length)return 'Would you like to include '+names(uncertain)+'? You can answer in chat with “add '+uncertain[0]+' to plan” or “remove '+uncertain[0]+' from plan”. The question remains unresolved until you decide.'
 return ''
}
export function generalPlanForSite(site:Site,responsiveEvidence?:ResponsiveEvidence|null){
 const scope=scopeForSite(site);if(!scope)return null
 const plan=compileGeneralDojo(scope),verifiedRequirements:string[]=[]
 // The geometry receipt is exact-revision browser evidence. It proves rendered
 // routes only, never owner data, dashboard authorization, a live endpoint or publication.
 if(validResponsiveEvidence(site,responsiveEvidence)){
  verifiedRequirements.push('responsive')
  if(site.pages?.some(p=>p.id==='home'&&p.sections.length))verifiedRequirements.push('home')
  for(const n of plan.nodes)if(n.kind==='page'&&hasRequestedPage(site,n.id))verifiedRequirements.push(n.id)
 }
 return compileGeneralDojo(scope,GENERAL_CAPABILITIES,{verifiedRequirements})
}
