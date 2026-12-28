import type { Site } from './builderData'
import { createCapabilityState, installCapability, composeCapabilityPreview, detachCapabilityPreview, verifyCapabilityState, type CapabilityState } from './capabilityRegistry'

export type InstallKind='store'|'booking'|'contact'|'choose'
export type InstallRequest={kind:InstallKind;projectId:string;versionIndex:number;status:'pending'|'complete'|'cancelled'}
type ContactMethod='footer-anchor'|'email'|'phone'
type Binding={id:string;recipe:'store@1'|'booking@1'|'contact@1';contact?:{method:ContactMethod;appliedHref:string;appliedText:string;previousHref?:string;previousText?:string}}
export type CapabilityBindings={schema:1;projectId:string;ownerScope:string;active:Binding[];archive:Array<{binding:Binding;snapshot:unknown}>}
export type InstallAnswers =
 | {kind:'store';name:string;slug:string;heading:string;subtitle:string;currency:string;shippingNote:string;checkoutMode:'cart'|'inquiry';productName:string;productCategory:string;productPrice:string;description:string;inStock:'yes'|'no';placeholder:'neutral'}
 | {kind:'booking';name:string;slug:string;heading:string;subtitle:string;timezone:string;serviceName:string;duration:string;price:string;provider:string;description:string;timeSlots:string}
 | {kind:'contact';method:'footer-anchor'|'email'|'phone'|'form';destination:string;buttonLabel:string;approveReplace:'yes'}

export const neutralProductMedia = 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="#e4e4e4"/><path d="M260 180h80v60h-80z" fill="none" stroke="#797979" stroke-width="3"/><text x="300" y="272" font-family="sans-serif" font-size="18" text-anchor="middle" fill="#555">Product photo pending</text></svg>')
export function detectInstallRequest(text:string,hasSelection:boolean):InstallKind|null {
  if(hasSelection||!/^\s*(?:please\s+)?(?:add|install|attach|include)\b/i.test(text))return null
  const matched=[/\b(?:store|shop|commerce)\b/i,/\b(?:booking|appointment|calendar|reservation)\b/i,/\bcontact\b/i].map((r,i)=>r.test(text)?(['store','booking','contact'] as const)[i]:null).filter(Boolean)
  return matched.length===1?matched[0]!:matched.length>1||/\bcapabilit(?:y|ies)\b/i.test(text)?'choose':null
}

function registryFor(site:Site,existing:CapabilityBindings|undefined,ownerScope:string,projectId:string) {
  const meta:CapabilityBindings=existing??{schema:1,projectId,ownerScope,active:[],archive:[]}
  if(meta.schema!==1||meta.projectId!==projectId||meta.ownerScope!==ownerScope||!Array.isArray(meta.active)||!Array.isArray(meta.archive))throw new Error('Capability ownership changed. Reopen the correct project.')
  let state=createCapabilityState(ownerScope,projectId)
  const add=(id:string,recipe:string,parameters:Record<string,unknown>,dependencyIds:string[])=>{
    const r=installCapability(state,{ownerId:ownerScope,projectId,id,recipe,parameters,dependencyIds})
    if(!r.ok)throw new Error(r.questions[0]?.question??r.errors[0]??'Capability definition is invalid.')
    state=r.state
  }
  add('shared-shell','site-shell@1',{},[])
  for(const binding of meta.active) {
    if(binding.recipe==='contact@1'){
      const c=binding.contact
      if(!c||site.linkOverrides?.['header-cta']!==c.appliedHref||site.textOverrides['header-cta']!==c.appliedText)throw new Error('Contact link changed independently. Review the existing link before editing capabilities.')
      const parameters=c.method==='email'?{method:c.method,destination:c.appliedHref.slice(7)}:c.method==='phone'?{method:c.method,phone:c.appliedHref.slice(4)}:{method:c.method}
      add(binding.id,binding.recipe,parameters,['shared-shell'])
    }else{
      const mod=site.modules?.find(m=>m.id===binding.id&&m.type===binding.recipe.split('@')[0])
      if(!mod)throw new Error('A saved capability is missing its exact module. Resolve the dependency first.')
      add(binding.id,binding.recipe,{name:mod.name,slug:mod.slug,data:mod.data},['shared-shell'])
    }
  }
  if(!verifyCapabilityState(state).structuralVerified)throw new Error('Capability dependencies did not compile.')
  return {meta,state,add,current:()=>state}
}

export function buildCapabilityPreview(site:Site,existing:CapabilityBindings|undefined,ownerScope:string,projectId:string,answers:InstallAnswers) {
  if(site.buildPhase==='awaiting-clarification')throw new Error('Confirm the initial site plan first.')
  const registry=registryFor(site,existing,ownerScope,projectId)
  const meta=registry.meta
  const requireText=(value:unknown,label:string)=>{if(typeof value!=='string'||!value.trim())throw new Error(label+' is required.');return value.trim()}
  if(answers.kind==='contact'){
    if(meta.active.some(x=>x.recipe==='contact@1'))throw new Error('Contact is already attached; remove the prior binding before replacing it.')
    if(answers.method==='form')throw new Error('Contact form delivery is unavailable. Use a public email, phone, or footer link for a local preview.')
    if(answers.approveReplace!=='yes')throw new Error('Confirm the shared header action change.')
    const label=requireText(answers.buttonLabel,'Header button label')
    const destination=answers.method==='footer-anchor'?'':requireText(answers.destination,'Public contact destination')
    const parameters=answers.method==='email'?{method:answers.method,destination}:answers.method==='phone'?{method:answers.method,phone:destination}:{method:answers.method}
    const id='contact-link'
    registry.add(id,'contact@1',parameters,['shared-shell'])
    const href=answers.method==='email'?'mailto:'+destination:answers.method==='phone'?'tel:'+destination:'#contact'
    const binding:Binding={id,recipe:'contact@1',contact:{method:answers.method,appliedHref:href,appliedText:label,previousHref:site.linkOverrides?.['header-cta'],previousText:site.textOverrides['header-cta']}}
    return {site:{...site,linkOverrides:{...site.linkOverrides,'header-cta':href},textOverrides:{...site.textOverrides,'header-cta':label}},bindings:{...meta,active:[...meta.active,binding]},label:'Contact link preview',productionAuthorized:false as const}
  }
  const id=requireText(answers.slug,'Route')
  if(meta.archive.some(row=>row.binding.id===id))throw new Error('That route belongs to an archived capability. Choose a new route.')
  const name=requireText(answers.name,'Display name')
  if(answers.kind==='store'){
    if(answers.placeholder!=='neutral')throw new Error('Select the neutral photo placeholder. Upload a real image later.')
    const price=Number(requireText(answers.productPrice,'Product price'))
    if(!Number.isFinite(price)||price<=0)throw new Error('Enter a positive product price.')
    if(answers.inStock!=='yes'&&answers.inStock!=='no')throw new Error('Choose stock availability.')
    if(!['cart','inquiry'].includes(answers.checkoutMode))throw new Error('Choose the preview checkout style.')
    const category=requireText(answers.productCategory,'Product category')
    registry.add(id,'store@1',{name,slug:id,data:{kind:'store',heading:answers.heading,subtitle:answers.subtitle,currency:answers.currency,shippingNote:answers.shippingNote,checkoutMode:answers.checkoutMode,categories:[...new Set(['All',category])],products:[{id:'first-product',name:answers.productName,category,price,description:answers.description,imageIndex:0,inStock:answers.inStock==='yes'}]}},['shared-shell'])
    const draft=composeCapabilityPreview(site,registry.current(),id)
    draft.site={...draft.site,mediaOverrides:{...draft.site.mediaOverrides,['mod-'+id+'-prod-first-product-img']:{kind:'image',src:neutralProductMedia}}}
    return {site:draft.site,bindings:{...meta,active:[...meta.active,{id,recipe:'store@1' as const}]},label:'Store preview',productionAuthorized:false as const}
  }
  const slots=requireText(answers.timeSlots,'Offered time slots').split(/[\n,]/).map(s=>s.trim()).filter(Boolean)
  registry.add(id,'booking@1',{name,slug:id,data:{kind:'booking',heading:answers.heading,subtitle:answers.subtitle,timezone:answers.timezone,services:[{id:'first-service',name:answers.serviceName,duration:answers.duration,price:answers.price,provider:answers.provider,description:answers.description}],timeSlots:slots}},['shared-shell'])
  const draft=composeCapabilityPreview(site,registry.current(),id)
  return {site:draft.site,bindings:{...meta,active:[...meta.active,{id,recipe:'booking@1' as const}]},label:'Booking preview',productionAuthorized:false as const}
}

export function removeCapabilityPreview(site:Site,existing:CapabilityBindings,ownerScope:string,projectId:string,id:string,approved:boolean) {
  if(!approved)throw new Error('Explicit removal approval is required.')
  const {meta}=registryFor(site,existing,ownerScope,projectId)
  const target=meta.active.find(x=>x.id===id)
  if(!target)throw new Error('Select an installed registry capability.')
  const active=meta.active.filter(x=>x.id!==id)
  const archive=(snapshot:unknown)=>{const next=[...meta.archive,{binding:target,snapshot}];if(JSON.stringify(next).length>500_000)throw new Error('Local capability archive capacity reached. Export or preserve existing data before removing another capability.');return next}
  if(target.recipe==='contact@1'){
    const contact=target.contact!
    const links={...site.linkOverrides},texts={...site.textOverrides}
    if(contact.previousHref===undefined)delete links['header-cta'];else links['header-cta']=contact.previousHref
    if(contact.previousText===undefined)delete texts['header-cta'];else texts['header-cta']=contact.previousText
    return {site:{...site,linkOverrides:links,textOverrides:texts},bindings:{...meta,active,archive:archive(contact)},label:'Contact preview removed'}
  }
  const result=detachCapabilityPreview(site,id,true)
  return {site:result.site,bindings:{...meta,active,archive:archive(result.archive)},label:'Capability preview removed'}
}

export function capabilityReleaseBlockers(bindings:CapabilityBindings|undefined,site?:Site) {
  if(bindings&&(bindings.schema!==1||!Array.isArray(bindings.active)))return ['Capability binding metadata is invalid.']
  const blockers=(bindings?.active??[]).map(binding=>binding.recipe==='store@1'
    ? 'Store preview is not connected to verified checkout, inventory or payment services.'
    :binding.recipe==='booking@1'?'Booking preview is not connected to verified availability or reservation services.'
    :'Contact preview has no verified delivery/endpoint receipt.')
  // Cloud and legacy versions may not carry registry metadata. Existing demo module
  // rendering is never evidence of a connected customer service.
  for(const module of site?.modules??[]){
    if(module.type==='store'&&!blockers.some(x=>x.startsWith('Store')))blockers.push('Store preview is not connected to verified checkout, inventory or payment services.')
    if(module.type==='booking'&&!blockers.some(x=>x.startsWith('Booking')))blockers.push('Booking preview is not connected to verified availability or reservation services.')
  }
  return blockers
}
