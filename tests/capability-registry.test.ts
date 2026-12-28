import assert from 'node:assert/strict'
import { test } from 'node:test'
import { original, documentFor, assets } from '../src/builderData'
import {CAPABILITY_RECIPES,validateCapabilityCatalog,createCapabilityState,installCapability,verifyCapabilityState,capabilityLeaves,runtimeQuestions,composeCapabilityPreview,planCapabilityRemoval,applyCapabilityRemoval,detachCapabilityPreview,type CapabilityState,type CapabilityRecipe} from '../src/capabilityRegistry'

const ownerId='owner-fixture',projectId='project-fixture'
const args=(id:string,recipe:string,parameters:Record<string,unknown>={},dependencyIds:string[]=[])=>({ownerId,projectId,id,recipe,parameters,dependencyIds})
function add(state:CapabilityState,...a:Parameters<typeof args>){const result=installCapability(state,args(...a));assert(result.ok,JSON.stringify(result));return result.state}
const storeData=(name:string,price:number)=>({kind:'store',heading:name,subtitle:'Explicit fixture',currency:'$',shippingNote:'Pickup only',checkoutMode:'cart',categories:['All'],products:[{id:'fixture-product',name,category:'All',price,description:'Supplied fixture',imageIndex:1,inStock:true}]})
const bookingData={kind:'booking',heading:'Fixture bookings',subtitle:'Owner-supplied',timezone:'America/Chicago',services:[{id:'fixture-service',name:'Consultation',duration:'30 min',price:'$25',provider:'Fixture owner',description:'Owner supplied description'}],timeSlots:['10:00 AM','11:00 AM']}
const start=()=>add(createCapabilityState(ownerId,projectId),'shell','site-shell@1')
const installStore=(state:CapabilityState,id='store-a',name='Fixture store',price=25)=>add(state,id,'store@1',{name,slug:id,data:storeData(name,price)},['shell'])

test('catalog validates exact versions/topological closure; missing and circular recipes fail closed',()=>{
  assert.equal(validateCapabilityCatalog(CAPABILITY_RECIPES).ok,true)
  const custom={id:'x',version:1,scope:'generated-preview',source:['fixture'],dependsOn:['missing@1'],parameters:[],runtimeInputs:[],leaves:[{id:'x',purpose:'Fixture',inputs:[],outputs:[],adapter:'logical:fixture',evidence:'unavailable',permission:'none'}],productionBlockers:['fixture']} satisfies CapabilityRecipe
  assert.equal(validateCapabilityCatalog([...CAPABILITY_RECIPES,custom]).ok,false)
  assert.equal(validateCapabilityCatalog([...CAPABILITY_RECIPES,{...custom,dependsOn:['y@1']},{...custom,id:'y',dependsOn:['x@1']}]).ok,false)
  assert.equal(validateCapabilityCatalog([...CAPABILITY_RECIPES,CAPABILITY_RECIPES[0]]).ok,false)
  assert(Object.isFrozen(CAPABILITY_RECIPES[0].leaves))
  assert.equal(validateCapabilityCatalog([null as unknown as CapabilityRecipe]).ok,false)
  assert.equal(verifyCapabilityState({schema:1} as CapabilityState).structuralVerified,false)
})

test('required unknown and unresolved multiple choice ask, only a sole allowed choice bypasses, secrets/transient fields rejected',()=>{
  const initial=start()
  const unknown=installCapability(initial,args('shop','store@1',{},['shell']))
  assert(!unknown.ok); assert.deepEqual(unknown.questions.map(q=>q.field),['name','slug','data']); assert.strictEqual(unknown.state,initial)
  const auth=installCapability(initial,args('auth','auth@1'))
  assert(!auth.ok);assert.deepEqual(auth.questions[0].choices,['google','github','email'])
  const invalid=installCapability(initial,args('auth','auth@1',{provider:'email',password:'not-stored'}))
  assert(!invalid.ok);assert(!JSON.stringify(invalid.state).includes('not-stored'))
  let state=add(initial,'auth','auth@1',{provider:'email'})
  state=add(state,'db','database@1',{},['auth'])
  assert.equal(state.instances.find(i=>i.id==='db')?.parameters.scope,'studio-projects')
  assert.deepEqual(runtimeQuestions(state,'auth').map(q=>q.field),['email','password'])
  assert(runtimeQuestions(state,'auth').every(q=>q.transient&&q.channel==='secure-auth-ui'))
  const form=installCapability(state,args('contact','contact@1',{method:'form'},['shell']))
  assert(!form.ok);assert.equal(form.questions[0].field,'formRecipient')
  const contact=add(state,'contact','contact@1',{method:'footer-anchor'},['shell'])
  assert.equal(runtimeQuestions(contact,'contact').length,0)
})

test('different explicit instance parameter values share one fixed recipe; unknown versions/scope and missing dependencies rejected',()=>{
  const first=installStore(start())
  const state=installStore(first,'store-b','Second shop',75)
  const defs=capabilityLeaves(state).filter(l=>l.instanceId.startsWith('store-'))
  assert.equal(new Set(defs.map(l=>l.definitionId)).size,defs.length/2)
  assert.equal(state.instances.find(i=>i.id==='store-a')?.recipe,state.instances.find(i=>i.id==='store-b')?.recipe)
  assert.notDeepEqual(state.instances[1].parameters,state.instances[2].parameters)
  assert.equal(verifyCapabilityState(state).structuralVerified,true)
  assert.equal(verifyCapabilityState(state).productionAuthorized,false)
  assert(defs.every(l=>l.dojoBinding==='unavailable'&&!l.productionAuthorized))
  assert.equal(installCapability(state,args('bad','store@2')).ok,false)
  assert.equal(installCapability(state,{...args('foreign','contact@1',{method:'footer-anchor'},['shell']),ownerId:'other'}).ok,false)
  assert.equal(installCapability(state,args('bad','booking@1',{name:'B',slug:'bad',data:bookingData},['missing'])).ok,false)
  assert.equal(verifyCapabilityState({...state,instances:state.instances.map(i=>i.id==='store-a'?{...i,dependencyIds:['store-a']}:i)}).structuralVerified,false)
})

test('actual store and booking preview composition preserves owner data and removes dependent leaves, never silently enables production',()=>{
  let state=installStore(start())
  state=add(state,'booking','booking@1',{name:'Book',slug:'booking',data:bookingData},['shell'])
  const shop=composeCapabilityPreview(original,state,'store-a')
  assert(shop.previewOnly&&!shop.productionAuthorized)
  const booked=composeCapabilityPreview(shop.site,state,'booking')
  const shopHtml=documentFor({...booked.site,activePageId:'modpage-store-a'},assets,{exportMultiPage:true})
  assert(shopHtml.includes('Fixture store')&&shopHtml.includes('fixture-product'))
  assert(shopHtml.includes('Fixture bookings')&&shopHtml.includes('fixture-service'))
  const withOverrides={...booked.site,styles:{...booked.site.styles,'mod-store-a-prod-fixture-product':{padding:'8px'},'hero-title':{fontSize:'44px'}},textOverrides:{...booked.site.textOverrides,'mod-store-a-prod-fixture-product-name':'Retained archived content','hero-title':'Shared content'},linkOverrides:{'hero-cta':'page:modpage-store-a','header-cta':'page:modpage-booking'}}
  const detached=detachCapabilityPreview(withOverrides,'store-a',true)
  assert(detached.previewOnly&&!detached.productionAuthorized&&!detached.businessDataDeleted)
  assert.equal(detached.site.modules?.length,1)
  assert.equal(detached.site.modules?.[0].id,'booking')
  assert(!detached.site.pages?.some(p=>p.id==='modpage-store-a'))
  assert.equal(detached.site.styles['hero-title'].fontSize,'44px')
  assert.equal(detached.site.linkOverrides?.['header-cta'],'page:modpage-booking')
  assert(!Object.hasOwn(detached.site.linkOverrides??{},'hero-cta'))
  assert.equal(detached.archive.module.data.kind,'store')
  assert.equal(detached.archive.textOverrides['mod-store-a-prod-fixture-product-name'],'Retained archived content')
  assert.equal(detached.archive.linkOverrides['hero-cta'],'page:modpage-store-a')
  assert(!documentFor(detached.site,assets,{exportMultiPage:true}).includes('mod-store-a'))
  assert.throws(()=>composeCapabilityPreview(booked.site,state,'store-a'))
  assert.throws(()=>detachCapabilityPreview(booked.site,'store-a',false))
})

test('capability removal archives affected instances, keeps shared dependencies; stale/unapproved or tampered plans rejected',()=>{
  let state=installStore(start())
  state=add(state,'booking','booking@1',{name:'Book',slug:'booking',data:bookingData},['shell'])
  state=add(state,'contact','contact@1',{method:'footer-anchor'},['shell'])
  state=add(state,'auth','auth@1',{provider:'google'})
  state=add(state,'db','database@1',{},['auth'])
  const p=planCapabilityRemoval(state,'store-a')
  assert.deepEqual(p.instanceIds,['store-a'])
  assert.throws(()=>applyCapabilityRemoval(state,p,false))
  assert.throws(()=>applyCapabilityRemoval(state,{...p,revision:-1},true))
  assert.throws(()=>applyCapabilityRemoval(state,{...p,instanceIds:['shell']},true))
  const next=applyCapabilityRemoval(state,p,true)
  assert(next.instances.some(i=>i.id==='shell'))
  assert(next.instances.some(i=>i.id==='db'))
  assert.equal(JSON.stringify(next.archive[0].parameters),JSON.stringify(state.instances.find(i=>i.id==='store-a')?.parameters))
  assert(!capabilityLeaves(next).some(l=>l.instanceId==='store-a'))
  const authRemoval=planCapabilityRemoval(next,'auth')
  assert.deepEqual(authRemoval.instanceIds,['auth','db'])
  const next2=applyCapabilityRemoval(next,authRemoval,true)
  assert(next2.instances.some(i=>i.id==='booking'))
  assert.equal(verifyCapabilityState(next2).structuralVerified,true)
  assert.equal(verifyCapabilityState(next2).productionAuthorized,false)
})

test('fresh 40 distinct parameter sets reuse exactly two definitions; malformed business data cannot generate a preview',()=>{
  for(let i=0;i<20;i++){
    const id='shop-'+i
    let state=installStore(start(),id,'Catalog '+i,25+i)
    const booking={...bookingData,heading:'Appointments '+i,services:bookingData.services.map(s=>({...s,price:'$'+(30+i)}))}
    state=add(state,'booking-'+i,'booking@1',{name:'Bookings '+i,slug:'booking-'+i,data:booking},['shell'])
    const shop=composeCapabilityPreview(original,state,id)
    const built=composeCapabilityPreview(shop.site,state,'booking-'+i)
    assert.deepEqual(state.instances.filter(x=>x.id!=='shell').map(x=>x.recipe),['store@1','booking@1'])
    assert(documentFor(built.site,assets,{exportMultiPage:true}).includes('Catalog '+i))
    assert(documentFor(built.site,assets,{exportMultiPage:true}).includes('Appointments '+i))
    assert(!verifyCapabilityState(state).productionAuthorized)
  }
  const base=start()
  const bad=[{...storeData('Bad',30),products:[]},{...storeData('Bad',30),products:[{...storeData('Bad',30).products[0],price:NaN}]},{...storeData('Bad',30),products:[{...storeData('Bad',30).products[0],price:0}]},{...storeData('Bad',30),secret:'not-allowed'}]
  for(const data of bad){
    const result=installCapability(base,args('bad','store@1',{name:'Bad',slug:'bad',data},['shell']))
    assert(!result.ok);assert.equal(result.state.instances.length,1)
  }
})
