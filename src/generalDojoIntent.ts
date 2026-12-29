import {compileGeneralDojo, GENERAL_CAPABILITIES, type GoalScope} from './generalDojoGraph'
import type { Site } from './builderData'
const modulesToCapability:Record<string,string>={'app-workspace':'workspace'}
/** Recognize explicit creation syntax, not a category classifier. Ambiguous or
 * negated feature language remains for owner review, never creates endpoints. */
export function generalNewSiteScope(prompt:string):GoalScope|null{
 const p=prompt.trim()
 if(!p||p.length>600||/[<>\x00-\x1f]/.test(p))return null
 const scope=p.replace(/"[^"]*"/g,'')
 if(!/^(?:(?:please\s+)?(?:i want to\s+|i would like to\s+)?(?:build|make|create|design|start|launch)(?:\s+me)?\s+|i (?:want|need|would like)\s+)/i.test(scope)||!/\b(?:website|web site|site|web app|app|application|portal|dashboard|portfolio|blog|store|shop)\b/i.test(scope))return null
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
