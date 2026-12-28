import assert from 'node:assert/strict'
import { test } from 'node:test'
import { original, documentFor, assets } from '../src/builderData'
import { buildCapabilityPreview,removeCapabilityPreview,capabilityReleaseBlockers,detectInstallRequest,neutralProductMedia,type InstallAnswers } from '../src/capabilityInstallFlow'
const store:InstallAnswers={kind:'store',name:'Fixture store',slug:'fixture-store',heading:'Catalog',subtitle:'Explicit products',currency:'$',shippingNote:'Pickup only',checkoutMode:'cart',productName:'Fixture item',productCategory:'General',productPrice:'25.50',description:'Owner supplied',inStock:'yes',placeholder:'neutral'}
const booking:InstallAnswers={kind:'booking',name:'Fixture booking',slug:'fixture-booking',heading:'Book a time',subtitle:'Explicit services',timezone:'America/Chicago',serviceName:'Consult',duration:'30 minutes',price:'$25',provider:'Staff',description:'Owner supplied',timeSlots:'10:00 AM\n11:30 AM'}
test('qualified local questionnaire preview, independent capabilities and explicit removal retain unrelated content and archived source',()=>{
 const first=buildCapabilityPreview(original,undefined,'local','project',store)
 assert.equal(first.site.title,original.title)
 assert.equal(first.site.mediaOverrides['mod-fixture-store-prod-first-product-img'].src,neutralProductMedia)
 assert.equal(first.productionAuthorized,false);assert.equal(capabilityReleaseBlockers(first.bindings).length,1)
 const second=buildCapabilityPreview(first.site,first.bindings,'local','project',booking)
 assert.equal(second.site.modules?.length,2)
 const contact=buildCapabilityPreview(second.site,second.bindings,'local','project',{kind:'contact',method:'email',destination:'public@example.invalid',buttonLabel:'Contact us',approveReplace:'yes'})
 assert.equal(contact.site.linkOverrides?.['header-cta'],'mailto:public@example.invalid')
 assert.equal(contact.site.modules?.length,2)
 assert.equal(capabilityReleaseBlockers(contact.bindings).length,3)
 assert.throws(()=>removeCapabilityPreview(contact.site,contact.bindings,'local','project','fixture-store',false))
 const removed=removeCapabilityPreview(contact.site,contact.bindings,'local','project','fixture-store',true)
 assert.equal(removed.site.modules?.length,1)
 assert.equal(removed.site.modules?.[0].id,'fixture-booking')
 assert.equal(removed.site.textOverrides['header-cta'],'Contact us')
 assert(removed.bindings.archive.some(x=>x.binding.id==='fixture-store'))
 assert(!documentFor(removed.site,assets,{exportMultiPage:true}).includes('mod-fixture-store'))
 const contactRemoved=removeCapabilityPreview(removed.site,removed.bindings,'local','project','contact-link',true)
 assert.equal(contactRemoved.site.textOverrides['header-cta'],original.textOverrides['header-cta'])
 assert.equal(contactRemoved.site.title,original.title)
})
test('unknown, partial or conflicting parameters block; explicit demo labels never confirm a transaction',()=>{
 assert.equal(detectInstallRequest('Add Store module',false),'store')
 assert.equal(detectInstallRequest('add booking and store',false),'choose')
 assert.equal(detectInstallRequest('change the store title',true),null)
 assert.throws(()=>buildCapabilityPreview(original,undefined,'local','project',{...store,productName:''}))
 assert.throws(()=>buildCapabilityPreview(original,undefined,'local','project',{...store,placeholder:'' as 'neutral'}))
 assert.throws(()=>buildCapabilityPreview(original,undefined,'local','project',{kind:'contact',method:'form',destination:'x',buttonLabel:'x',approveReplace:'yes'}))
 const first=buildCapabilityPreview(original,undefined,'local','project',store)
 assert.throws(()=>buildCapabilityPreview(first.site,first.bindings,'other','project',booking))
 assert.throws(()=>buildCapabilityPreview(first.site,first.bindings,'local','project',store))
 const html=documentFor(first.site,assets,{exportMultiPage:true})
 assert(html.includes('No order or payment was made.'))
 assert(!html.includes('Order confirmed'))
 assert(capabilityReleaseBlockers(undefined,first.site).length===1)
})
