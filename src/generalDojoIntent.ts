import {compileGeneralDojo, GENERAL_CAPABILITIES, type GoalScope} from './generalDojoGraph.ts'
import type { Site } from './builderData'
const modulesToCapability:Record<string,string>={'app-workspace':'workspace'}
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
 const kind=/\b(?:web app|app|application|portal|dashboard)\b/i.test(scope)?'app':'website'
 const ambiguous=/\b(?:without|omit|exclude|never|not|don't|avoid|except|remove|delete)\b/i.test(scope)
 const requested=new Set<string>()
 if(kind==='app')requested.add('workspace')
 if(!ambiguous){
  const words:Record<string,RegExp>={
   gallery:/\b(?:photography|photographer|gallery)\b/i,portfolio:/\bportfolio\b/i,services:/\bservices?\b/i,
   catalog:/\b(?:products?|catalog)\b/i,store:/\b(?:store|shop|ecommerce|e-commerce|cart|checkout)\b/i,
   booking:/\b(?:booking|appointments?|reservations?)\b/i,rentals:/\brentals?\b/i,listings:/\blistings?\b/i,
   blog:/\b(?:blog|articles?|journal)\b/i,newsletter:/\bnewsletter\b/i,pricing:/\bpricing\b/i,faq:/\bfaq\b/i,
   'sign-in':/\b(?:sign-in|sign in|login|visitor accounts?|user accounts?)\b/i,
   'contact-form':/\bcontact form\b/i,payments:/\bpayments?\b/i,subscriptions:/\bsubscriptions?\b/i,
   database:/\b(?:database|firebase|connected data)\b/i,'ai-tool':/\b(?:ai tool|ai app|ai-powered|image generator|video generator)\b/i,
   'scene-3d':/\b3d\b/i,video:/\b(?:video|videos)\b/i,
  }
  for(const [id,match] of Object.entries(words))if(match.test(scope))requested.add(id)
 }
 return {kind,requested:[...requested].sort(),installed:[],reviewIntent:true}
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
export function generalPlanForSite(site:Site){
 const scope=scopeForSite(site)
 return scope?compileGeneralDojo(scope):null
}
