// Explicit, privacy-minimized advisory request. No raw prompt, site object, answers or customer data leaves the browser.
export const PLAN_PROTOCOL='ourstudio.axiom.advisory-plan.v1' as const
export const AXIOM_PLAN_BLOB='8a8cc594812141a3898c90b6dbae5e2450cc3cf5' as const
export const AXIOM_EVIDENCE_BLOB='67051edd3748fbe1fc14f15ca339de0d79cfa78c' as const
export const AXIOM_EVIDENCE_SHA='9c96b3d4f74d002dd0d49d9d2c0694477738da7992b31419237421b28351e1fa' as const
export const TEMPLATE_SHA='24764711b682dc1162e2213b0531e0427540ca0d90101c284d05fc4a024e7d7d' as const
export const ADVISORY_STATUS={protocol:PLAN_PROTOCOL,plannerBlob:AXIOM_PLAN_BLOB,templateSha256:TEMPLATE_SHA,scope:'typed-advisory-only',execution:'none',productionAuthorized:false} as const
export type Category='clinic'|'service'|'catalog'|'unspecified'
export type Field='identity'|'offer'|'contact'|'brand'
export const BRAND_CHOICES=['Clean blue and white','Minimal black and white','Warm neutral','You decide the creative direction'] as const
const categoryChoice='What kind of website would you like to plan?'
const labels={clinic:'Doctor or clinic website',service:'Service-business website',catalog:'Product catalog website'} as const
const fields:Field[]=['identity','offer','contact','brand']
const q=(category:Exclude<Category,'unspecified'>,field:Field)=>{
 const prefix=labels[category]
 const question=field==='identity'?'What is the exact public business or practice name?':
 field==='offer'?(category==='clinic'?'What services may the public website describe? No patient details.':category==='catalog'?'What products may the public catalog describe?':'What services may the public site describe?'):
 field==='contact'?'What public contact method should the site display? No private records.':
 'What visual brand or style should the site use?'
 return {question:prefix+': '+question,options:field==='brand'?[...BRAND_CHOICES]:[]}
}
export function questionsFor(category:Category,missing:Field[]=fields){
 return category==='unspecified'?[{question:categoryChoice,options:Object.values(labels)}]:missing.map(f=>q(category,f))
}
export type PlanInput={protocol:typeof PLAN_PROTOCOL,category:Category,phase:'auto'|'review',answers:Array<{field:Field,reference:string,source:'explicit-owner-reference'|'delegated-creative-choice'}>}
export function detectCategory(prompt:string):Category {
 const p=prompt.trim().toLowerCase().replace(/[.!?]+$/,'').replace(/\s+/g,' ')
 // Explicit supported category or a tightly anchored request only. Other text is never uploaded or interpreted as fact.
 const subject='(?:doctor|doctors|doctor\'s office|doctor office|clinic|medical practice|healthcare clinic)'
 const lead='(?:(?:i want to |i would like to |please )?(?:create|build|make|design)(?: me)? )?(?:a |an |the )?'
 if(new RegExp('^'+lead+'(?:'+subject+' (?:website|site)|(?:website|site) for (?:a |an |the )?'+subject+')$').test(p))return 'clinic'
 if(/^((create|build|make|design)( me)? (a |an |the )?)?(service[- ]business|service) (website|site)$/.test(p))return 'service'
 if(/^((create|build|make|design)( me)? (a |an |the )?)?(product catalog|catalog) (website|site)$/.test(p))return 'catalog'
 return 'unspecified'
}
const plausible=(s:string)=>s.trim().length>=1&&s.trim().length<=256&&!/^(?:skipped|skip|unknown|not sure|i don.t know|i do not know|tbd|n\/a|none|you decide(?: the creative direction)?)$/i.test(s.trim())
export type LocalAnswerBinding={field:Field,value:string,salt:string,reference:string,source:PlanInput['answers'][number]['source']}
export type LocalPlanBinding={input:PlanInput,answers:LocalAnswerBinding[]}
export async function encodePlanInputWithBinding(payload:{phase?:string,intent:string,prompt:string,answeredAssumptions?:Array<{question:string,answer:string}>}):Promise<LocalPlanBinding|null>{
 if(payload.intent!=='new-site'||!(payload.phase===undefined||payload.phase==='auto'||payload.phase==='review')||typeof payload.prompt!=='string'||payload.prompt.length>4000||!Array.isArray(payload.answeredAssumptions??[])||(payload.answeredAssumptions??[]).length>16)return null
 const answers=payload.answeredAssumptions??[]
 let category=detectCategory(payload.prompt)
 const categorySelections=answers.filter(a=>a?.question===categoryChoice).map(a=>Object.entries(labels).find(([,v])=>v===a.answer)?.[0]).filter(Boolean)
 if(new Set(categorySelections).size>1)return null
 if(category==='unspecified'&&categorySelections.length)category=categorySelections[0] as Category
 // If the user supplied an explicit category on a previous questionnaire, App preserves that answer across rounds.
 const seen=new Set<Field>(),typed:PlanInput['answers']=[],local:LocalAnswerBinding[]=[]
 if(category!=='unspecified'){
  for(const a of answers){
   if(!a||typeof a.question!=='string'||typeof a.answer!=='string')return null
   const f=fields.find(f=>q(category as Exclude<Category,'unspecified'>,f).question===a.question)
   if(!f)continue
   if(seen.has(f))return null
   seen.add(f)
   const delegated=f==='brand'&&a.answer==='You decide the creative direction'
   if(f==='brand'&&!BRAND_CHOICES.includes(a.answer as typeof BRAND_CHOICES[number]))continue
   if(f==='identity'&&a.answer.trim().length>140)continue
   if(!delegated&&!plausible(a.answer))continue
   // Use random 16-byte salt for per-call opaque references
   // never sent as raw text; prevents dictionary recovery of public names and phone numbers.
   const salt=crypto.getRandomValues(new Uint8Array(16))
   const value=new TextEncoder().encode(a.answer.trim())
   const bytes=new Uint8Array(salt.length+value.length);bytes.set(salt);bytes.set(value,salt.length)
   const reference=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
   const source=delegated?'delegated-creative-choice':'explicit-owner-reference'
   typed.push({field:f,reference,source})
   local.push({field:f,value:a.answer.trim(),salt:Array.from(salt,b=>b.toString(16).padStart(2,'0')).join(''),reference,source})
  }
 }
 return {input:{protocol:PLAN_PROTOCOL,category,phase:payload.phase==='review'?'review':'auto',answers:typed},answers:local}
}
export async function encodePlanInput(payload:Parameters<typeof encodePlanInputWithBinding>[0]):Promise<PlanInput|null>{return (await encodePlanInputWithBinding(payload))?.input??null}
const exact=(x:unknown,keys:string[]):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(x,k))
const categories:Category[]=['clinic','service','catalog','unspecified']
export function validatePlanInput(x:unknown):x is PlanInput {
 if(!exact(x,['protocol','category','phase','answers'])||x.protocol!==PLAN_PROTOCOL||!categories.includes(x.category as Category)||!(x.phase==='auto'||x.phase==='review')||!Array.isArray(x.answers)||x.answers.length>4||(x.category==='unspecified'&&x.answers.length!==0))return false
 const seen=new Set<Field>()
 for(const a of x.answers){
  if(!exact(a,['field','reference','source'])||!fields.includes(a.field as Field)||seen.has(a.field as Field)||typeof a.reference!=='string'||!/^[a-f0-9]{64}$/.test(a.reference)||!(a.source==='explicit-owner-reference'||(a.field==='brand'&&a.source==='delegated-creative-choice')))return false
  seen.add(a.field as Field)
 }
 return true
}
export type PlannerStage={id:'scope'|'required-inputs'|'advisory-frontier'|'generation',status:'complete'|'waiting'|'pending'|'unavailable'}
export type PlanEvidence={method:typeof PLAN_PROTOCOL,receiptDigest:string,stages:PlannerStage[]}
export type AdvisoryResponse={stage:'clarify',reply:string,questions:Array<{question:string,options:string[]}>,evidence:PlanEvidence}|{stage:'planning-complete',reply:string,evidence:PlanEvidence}
export function readAdvisoryResponse(x:unknown):AdvisoryResponse|null{
 if(!x||typeof x!=='object')return null
 const a=x as Record<string,unknown>,stage=a.stage
 if(!(stage==='clarify'||stage==='planning-complete')||!exact(a,stage==='clarify'?['stage','reply','questions','evidence']:['stage','reply','evidence'])||typeof a.reply!=='string'||a.reply.length>1500||!exact(a.evidence,['method','receiptDigest','stages'])||a.evidence.method!==PLAN_PROTOCOL||typeof a.evidence.receiptDigest!=='string'||!/^[a-f0-9]{64}$/.test(a.evidence.receiptDigest)||!Array.isArray(a.evidence.stages)||a.evidence.stages.length!==4)return null
 const stages=a.evidence.stages
 const order=['scope','required-inputs','advisory-frontier','generation']
 if(!stages.every((s,i)=>exact(s,['id','status'])&&s.id===order[i]&&['complete','waiting','pending','unavailable'].includes(s.status as string)))return null
 if(stages[3].status!=='unavailable'||(stage==='planning-complete'&&!stages.slice(0,3).every(s=>s.status==='complete')))return null
 if(stage==='clarify'&&!((stages[0].status==='waiting'&&stages[1].status==='pending')||(stages[0].status==='complete'&&stages[1].status==='waiting')))return null
 if(stage==='clarify'&&stages[2].status!=='pending')return null
 if(stage==='clarify'&&(!Array.isArray(a.questions)||!a.questions.length||a.questions.length>4||!a.questions.every(q=>exact(q,['question','options'])&&typeof q.question==='string'&&q.question.length<=220&&Array.isArray(q.options)&&q.options.every(o=>typeof o==='string'&&o.length<=60))))return null
 return a as unknown as AdvisoryResponse
}
