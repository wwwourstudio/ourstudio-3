/** Bounded, versioned capability recipes for the actual OurStudio source.
 * This is a pure planning and preview registry; no provider or customer-data operations. */
import {normalizeSite} from './builder-data/site-model'
import type {Site} from './builder-data/site-types'
import {attachModuleToSite,cascadeDeleteModule} from './site-modules/lifecycle'
import {buildModuleOwnedKeys,defaultCapabilitiesFor} from './site-modules/model'
import type {BookingModuleData,SiteModule,StoreModuleData} from './site-modules/types'

import {CAPABILITY_RECIPES,recipeKey,type Field,type CapabilityRecipe,type LeafRecipe} from './capabilityRecipes'
export {CAPABILITY_RECIPES,recipeKey,type Field,type CapabilityRecipe,type LeafRecipe} from './capabilityRecipes'

export function validateCapabilityCatalog(recipes: readonly CapabilityRecipe[]) {
  const refs=new Map<string,CapabilityRecipe>(),errors:string[]=[]
  if(!Array.isArray(recipes))return {ok:false,errors:['Malformed catalog'],order:[]}
  for (const r of recipes) {
    if(!r||typeof r.id!=='string'||!Array.isArray(r.dependsOn)||!Array.isArray(r.source)||!Array.isArray(r.leaves)||!Array.isArray(r.parameters)||!Array.isArray(r.runtimeInputs)||!Array.isArray(r.productionBlockers)){errors.push('Malformed recipe');continue}
    const key=recipeKey(r)
    if([...r.parameters,...r.runtimeInputs].some(x=>!x||typeof x.id!=='string'||typeof x.label!=='string'||typeof x.required!=='boolean'||(x.choices!==undefined&&(!Array.isArray(x.choices)||x.choices.some((v:unknown)=>typeof v!=='string'))))||r.leaves.some((x:LeafRecipe)=>!x||typeof x.id!=='string'||typeof x.purpose!=='string'||!Array.isArray(x.inputs)||!Array.isArray(x.outputs)||typeof x.adapter!=='string'||!['declared','demo-unconnected','unavailable'].includes(x.evidence)||typeof x.permission!=='string')||r.dependsOn.some((x:unknown)=>typeof x!=='string')){errors.push('Malformed leaf or dependency '+key);continue}
    if(!/^[a-z][a-z0-9-]*$/.test(r.id)||!Number.isInteger(r.version)||r.version<1||refs.has(key)) errors.push('Invalid/duplicate recipe '+key)
    refs.set(key,r)
    if(!r.source.length||!r.leaves.length||new Set(r.leaves.map((x:LeafRecipe)=>x.id)).size!==r.leaves.length) errors.push('Invalid leaf declarations '+key)
    for(const group of [r.parameters,r.runtimeInputs]) {
      if(new Set(group.map((x:Field)=>x.id)).size!==group.length) errors.push('Duplicate fields '+key)
      if(group.some((x:Field)=>x.choices&&(!x.choices.length||new Set(x.choices).size!==x.choices.length))) errors.push('Invalid choices '+key)
    }
    if(r.parameters.some((x:Field)=>x.transient)) errors.push('Transient data must not be stored '+key)
    if(new Set(r.dependsOn).size!==r.dependsOn.length) errors.push('Duplicate dependencies '+key)
  }
  const visiting=new Set<string>(),done=new Set<string>()
  function visit(key:string) {
    if(visiting.has(key)){errors.push('Circular recipe '+key);return}
    if(done.has(key))return
    const r=refs.get(key)
    if(!r){errors.push('Missing pinned recipe '+key);return}
    visiting.add(key);r.dependsOn.forEach(visit);visiting.delete(key);done.add(key)
  }
  for(const key of refs.keys())visit(key)
  return {ok:errors.length===0,errors,order:[...done]}
}

type Params=Record<string,unknown>
export type CapabilityInstance={id:string;recipe:string;parameters:Params;dependencyIds:string[]}
export type CapabilityState={schema:1;projectId:string;ownerId:string;revision:number;instances:CapabilityInstance[];archive:CapabilityInstance[]}
export type CapabilityQuestion={field:string;question:string;choices?:readonly string[]}
const own=(obj:object,key:string)=>Object.hasOwn(obj,key)
const record=(x:unknown):x is Record<string,unknown>=>Boolean(x&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null))
const str=(x:unknown)=>typeof x==='string'&&x.trim().length>0
const strings=(x:unknown)=>Array.isArray(x)&&x.every(str)
const safeId=(x:unknown)=>typeof x==='string'&&/^[a-z][a-z0-9-]{0,95}$/.test(x)
function exactKeys(data:Record<string,unknown>,required:string[],optional:string[]=[]){return required.every(k=>own(data,k))&&Object.keys(data).every(k=>required.includes(k)||optional.includes(k))}
function validateStore(x:unknown):x is StoreModuleData {
  if(!record(x)||!exactKeys(x,['kind','heading','subtitle','currency','shippingNote','checkoutMode','categories','products'])||x.kind!=='store')return false
  if(!str(x.heading)||!str(x.subtitle)||!str(x.currency)||typeof x.shippingNote!=='string'||!['cart','inquiry'].includes(String(x.checkoutMode))||!strings(x.categories)||!Array.isArray(x.products))return false
  const categories=x.categories as string[],products=x.products
  return categories.length>0&&new Set(categories).size===categories.length&&products.length>0&&new Set(products.map(p=>record(p)?p.id:undefined)).size===products.length&&products.every(p=>record(p)&&exactKeys(p,['id','name','category','price','description','imageIndex','inStock'],['badge'])&&safeId(p.id)&&str(p.name)&&categories.includes(String(p.category))&&typeof p.price==='number'&&Number.isFinite(p.price)&&p.price>0&&str(p.description)&&Number.isInteger(p.imageIndex)&&Number(p.imageIndex)>=0&&Number(p.imageIndex)<=3&&typeof p.inStock==='boolean'&&(!own(p,'badge')||str(p.badge)))
}
function validateBooking(x:unknown):x is BookingModuleData {
  if(!record(x)||!exactKeys(x,['kind','heading','subtitle','timezone','services','timeSlots'])||x.kind!=='booking')return false
  if(!str(x.heading)||!str(x.subtitle)||!str(x.timezone)||!strings(x.timeSlots)||!Array.isArray(x.services))return false
  try{new Intl.DateTimeFormat('en',{timeZone:String(x.timezone)})}catch{return false}
  const times=x.timeSlots as string[]
  return times.length>0&&new Set(times).size===times.length&&x.services.length>0&&new Set(x.services.map(p=>record(p)?p.id:undefined)).size===x.services.length&&x.services.every(p=>record(p)&&exactKeys(p,['id','name','duration','price','provider','description'])&&safeId(p.id)&&str(p.name)&&str(p.duration)&&str(p.price)&&str(p.provider)&&str(p.description))
}
const recipe=(key:string)=>CAPABILITY_RECIPES.find(x=>recipeKey(x)===key)
export function createCapabilityState(ownerId:string,projectId:string):CapabilityState {
  if(!str(ownerId)||!str(projectId))throw new Error('Owner and project required')
  return {schema:1,ownerId,projectId,revision:0,instances:[],archive:[]}
}

function completeParameters(r:CapabilityRecipe,input:Params){
  const errors:string[]=[],questions:CapabilityQuestion[]=[],parameters:Params=Object.create(null)
  if(!record(input))return {errors:['Invalid parameter object'],questions,parameters}
  for(const key of Object.keys(input))if(!r.parameters.some(f=>f.id===key))errors.push('Unknown or transient field '+key)
  for(const field of r.parameters) {
    if(field.when && parameters[field.when.field]!==field.when.value) {
      if(own(input,field.id))errors.push('Field not applicable '+field.id)
      continue
    }
    let value=input[field.id]
    if((value===undefined||value===null||value==='')&&field.choices?.length===1)value=field.choices[0]
    if(value===undefined||value===null||value==='') {
      if(field.required)questions.push({field:field.id,question:field.label,choices:field.choices})
      continue
    }
    const valid=field.choices?typeof value==='string'&&field.choices.includes(value):
      field.id==='data'?(r.id==='store'?validateStore(value):r.id==='booking'?validateBooking(value):false):
      field.id==='slug'?safeId(value)&&String(value).length<=28:field.id==='name'?str(value)&&String(value)===String(value).trim()&&String(value).length<=32:field.id==='destination'||field.id==='formRecipient'?typeof value==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value):
      field.id==='phone'?typeof value==='string'&&/^\+?[\d\s()-]{7,25}$/.test(value):str(value)
    if(!valid){errors.push('Invalid parameter '+field.id);questions.push({field:field.id,question:field.label,choices:field.choices});continue}
    parameters[field.id]=structuredClone(value)
  }
  return {errors,questions,parameters}
}

export function verifyCapabilityState(state:CapabilityState) {
  const errors:string[]=[]
  if(!state||!Array.isArray(state.instances)||!Array.isArray(state.archive))return {structuralVerified:false,errors:['Malformed registry'],order:[],productionAuthorized:false as const,blockers:[]}
  if([...state.instances,...state.archive].some(x=>!record(x)||typeof x.recipe!=='string'||!Array.isArray(x.dependencyIds)||!record(x.parameters)))return {structuralVerified:false,errors:['Malformed capability instance'],order:[],productionAuthorized:false as const,blockers:[]}
  if(state.schema!==1||!str(state.ownerId)||!str(state.projectId)||!Number.isInteger(state.revision)||state.revision<0)errors.push('Invalid registry scope')
  const catalog=validateCapabilityCatalog(CAPABILITY_RECIPES)
  errors.push(...catalog.errors)
  const byId=new Map<string,CapabilityInstance>()
  const archived=new Set(state.archive.map(x=>x.id))
  if(archived.size!==state.archive.length)errors.push('Duplicate archived instances')
  for(const item of state.archive){
    const r=recipe(item.recipe)
    if(!r||!safeId(item.id)){errors.push('Invalid archived instance '+item.id);continue}
    const check=completeParameters(r,item.parameters)
    if(check.errors.length||check.questions.length)errors.push('Invalid archived parameters '+item.id)
  }
  for(const inst of state.instances){
    if(!safeId(inst.id)||byId.has(inst.id)||archived.has(inst.id))errors.push('Duplicate/invalid instance '+inst.id)
    byId.set(inst.id,inst)
  }
  const checked=new Set<string>(),active=new Set<string>(),order:string[]=[]
  function visit(id:string) {
    if(active.has(id)){errors.push('Circular instance '+id);return}
    if(checked.has(id))return
    const inst=byId.get(id)
    if(!inst){errors.push('Missing instance '+id);return}
    const r=recipe(inst.recipe)
    if(!r){errors.push('Missing recipe pin '+inst.recipe);return}
    const input=completeParameters(r,inst.parameters)
    if(input.errors.length||input.questions.length)errors.push('Invalid saved parameters '+id)
    active.add(id)
    inst.dependencyIds.forEach(visit)
    if(inst.dependencyIds.length!==r.dependsOn.length||new Set(inst.dependencyIds).size!==inst.dependencyIds.length||
      r.dependsOn.some(ref=>inst.dependencyIds.filter(dep=>byId.get(dep)?.recipe===ref).length!==1))errors.push('Invalid pinned dependencies '+id)
    active.delete(id);checked.add(id);order.push(id)
  }
  state.instances.forEach(i=>visit(i.id))
  const blockers=state.instances.flatMap(i=>(recipe(i.recipe)?.productionBlockers??[]).map(reason=>({instanceId:i.id,reason})))
  return {structuralVerified:errors.length===0,errors,order,productionAuthorized:false as const,blockers}
}

export function installCapability(state:CapabilityState,args:{ownerId:string;projectId:string;id:string;recipe:string;parameters:Params;dependencyIds:readonly string[]}) {
  const previous=verifyCapabilityState(state)
  const r=recipe(args.recipe)
  const fail=(errors:string[],questions:CapabilityQuestion[]=[])=>({ok:false as const,state,errors,questions})
  if(!previous.structuralVerified)return fail(previous.errors)
  if(args.ownerId!==state.ownerId||args.projectId!==state.projectId)return fail(['Scope mismatch'])
  if(!r||!safeId(args.id)||state.instances.some(i=>i.id===args.id)||state.archive.some(i=>i.id===args.id))return fail(['Unknown recipe pin or duplicate/invalid instance'])
  const parsed=completeParameters(r,args.parameters)
  if(parsed.errors.length||parsed.questions.length)return fail(parsed.errors,parsed.questions)
  const instance:CapabilityInstance={id:args.id,recipe:args.recipe,parameters:parsed.parameters,dependencyIds:[...args.dependencyIds]}
  const next={...state,revision:state.revision+1,instances:[...state.instances,instance]}
  const verified=verifyCapabilityState(next)
  return verified.structuralVerified?{ok:true as const,state:next,instance,verification:verified}:fail(verified.errors)
}

/** Only declared inputs/outputs and owner-protected references; not an execution credential. */
export function capabilityLeaves(state:CapabilityState) {
  const proof=verifyCapabilityState(state)
  if(!proof.structuralVerified)return []
  return state.instances.flatMap(inst=>recipe(inst.recipe)!.leaves.map(leaf=>({
    id:inst.id+'/'+leaf.id,instanceId:inst.id,definitionId:inst.recipe+'/'+leaf.id,
    leaf,dependencyIds:inst.dependencyIds,dojoBinding:'unavailable' as const,productionAuthorized:false as const,
  })))
}

export function runtimeQuestions(state:CapabilityState,id:string) {
  if(!verifyCapabilityState(state).structuralVerified)return []
  const inst=state.instances.find(i=>i.id===id); if(!inst)return []
  return recipe(inst.recipe)!.runtimeInputs.filter(f=>f.required&&(!f.when||inst.parameters[f.when.field]===f.when.value))
    .map(f=>({field:f.id,question:f.label,transient:!!f.transient,choices:f.choices,channel:inst.recipe==='auth@1'?'secure-auth-ui':inst.recipe==='database@1'?'owner-session':'customer-form'}))
}

/** Preview composition only; no customer data writes. No defaults injected into module parameters. */
export function composeCapabilityPreview(raw:Site,state:CapabilityState,id:string) {
  if(!verifyCapabilityState(state).structuralVerified)throw new Error('Invalid registry')
  const inst=state.instances.find(i=>i.id===id)
  const data=inst?.parameters.data
  if(!inst||id.length>28||!(inst.recipe==='store@1'&&validateStore(data)||inst.recipe==='booking@1'&&validateBooking(data)))throw new Error('No qualified preview module recipe')
  const site=normalizeSite(raw)
  if(site.buildPhase==='awaiting-clarification')throw new Error('Complete site plan before preview composition')
  if(site.modules?.some(m=>m.id===id)||site.pages?.some(p=>p.id==='modpage-'+id||p.slug===inst.parameters.slug))throw new Error('Explicit unique module ID and route required')
  const typed={id,type:data.kind,name:String(inst.parameters.name),slug:String(inst.parameters.slug),rootPageId:'modpage-'+id,capabilities:defaultCapabilitiesFor(data.kind),data:structuredClone(data)} satisfies Omit<SiteModule,'ownedKeys'>
  const mod:SiteModule={...typed,ownedKeys:buildModuleOwnedKeys(typed)}
  return {site:{...attachModuleToSite(site,mod),buildPhase:site.buildPhase},instanceId:id,previewOnly:true as const,productionAuthorized:false as const}
}

/** Removing a recipe removes active dependent leaves, not shared prerequisites or stored records. */
export function planCapabilityRemoval(state:CapabilityState,id:string) {
  if(!verifyCapabilityState(state).structuralVerified||!state.instances.some(i=>i.id===id))throw new Error('Invalid removal target')
  const removed=new Set([id])
  let changed=true
  while(changed){changed=false;for(const i of state.instances)if(!removed.has(i.id)&&i.dependencyIds.some(d=>removed.has(d))){removed.add(i.id);changed=true}}
  return {ownerId:state.ownerId,projectId:state.projectId,revision:state.revision,targetId:id,instanceIds:[...removed].sort()}
}
export function applyCapabilityRemoval(state:CapabilityState,plan:ReturnType<typeof planCapabilityRemoval>,explicitApproval:boolean) {
  if(!explicitApproval||JSON.stringify(plan)!==JSON.stringify(planCapabilityRemoval(state,plan.targetId)))throw new Error('Exact current removal approval required')
  const removed=new Set(plan.instanceIds)
  const next={...state,revision:state.revision+1,instances:state.instances.filter(i=>!removed.has(i.id)),archive:[...state.archive,...state.instances.filter(i=>removed.has(i.id)).map(i=>structuredClone(i))]}
  if(!verifyCapabilityState(next).structuralVerified)throw new Error('Removal left dangling capability')
  return next
}

/** Pure UI detach snapshot; retain exact prior module + related overrides for reversible archival. */
export function detachCapabilityPreview(raw:Site,id:string,explicitApproval:boolean) {
  if(!explicitApproval)throw new Error('Explicit preview removal approval required')
  const site=normalizeSite(raw),target=site.modules?.find(m=>m.id===id)
  if(!target)throw new Error('Missing preview module')
  if((site.pages??[]).filter(p=>p.moduleId!==id).length===0)throw new Error('Keep a real existing page; do not invent fallback content')
  const result=cascadeDeleteModule(site,id)
  const links={...site.linkOverrides}
  const removedLinks:Record<string,string>={}
  for(const [key,value] of Object.entries(links)){
    if(key==='nav-page-'+target.rootPageId||key.startsWith('mod-'+id+'-')||value==='page:'+target.rootPageId||value==='#page-'+target.slug){removedLinks[key]=value;delete links[key]}
  }
  const next={...result.site,linkOverrides:links,buildPhase:site.buildPhase}
  function removedOnly<T>(before:Record<string,T>,after:Record<string,T>){return Object.fromEntries(Object.entries(before).filter(([key])=>!own(after,key)))}
  return {
    site:next,archive:{module:structuredClone(target),textOverrides:removedOnly(site.textOverrides,next.textOverrides),
      styles:removedOnly(site.styles,next.styles),mediaOverrides:removedOnly(site.mediaOverrides,next.mediaOverrides),linkOverrides:removedLinks},
    affectedLinkKeys:Object.keys(removedLinks),previewOnly:true as const,productionAuthorized:false as const,businessDataDeleted:false as const,
  }
}
