import test from 'node:test'
import assert from 'node:assert/strict'
import {normalizeSite,original} from '../src/builderData.ts'
import {applyDojoGraphEdit,proposeDojoGraphEdit,verifyDojoGraphResult,type GraphEditPlan} from '../src/dojoGraphEdit.ts'
import {copyScope} from '../src/localCopyEdit.ts'
test('typed Neo edits preserve unrelated state; exact digest and owner/revision proof',async()=>{
 const site=normalizeSite(structuredClone(original)),scope=await copyScope(site,'proj-unified-fixture',0,null)
 const plan:GraphEditPlan={kind:'style',id:'hero-title',shared:false,key:'fontSize',value:'48px'},action={scope,site,plan},r=await proposeDojoGraphEdit(action)
 assert.equal(await verifyDojoGraphResult(action,r),true)
 assert.deepEqual(r.candidate,{...site,styles:{...site.styles,'hero-title':{fontSize:'48px'}}})
 assert.equal(await verifyDojoGraphResult(action,{...r,candidate:{...r.candidate,subtitle:'forged sibling'}}),false)
 assert.equal(await verifyDojoGraphResult(action,{...r,scope:{...scope,baseVersion:2}}),false)
 await assert.rejects(proposeDojoGraphEdit({...action,scope:{...scope,siteDigest:'a'.repeat(64)}}))
})
test('reject arbitrary CSS, forged shared scope, script content and ambiguous structural duplicates',()=>{
 const site=normalizeSite(structuredClone(original))
 for(const plan of [
 {kind:'style',id:'hero-title',shared:false,key:'backgroundColor',value:'url(https://evil.test)'},
 {kind:'style',id:'hero-title',shared:true,key:'color',value:'#123456'},
 {kind:'text',id:'hero-title',shared:false,value:'<script>alert(1)</script>'},
 {kind:'structure',section:'about',placement:'page'}, {kind:'accent',value:'#123'}
 ] as GraphEditPlan[])assert.throws(()=>applyDojoGraphEdit(site,plan))
})
test('contact page has exact owner text, no invented records and unchanged existing pages',()=>{
 const site=normalizeSite(structuredClone(original)),r=applyDojoGraphEdit(site,{kind:'structure',section:'contact',placement:'page'})
 assert.equal(r.textOverrides['contact-body'],'');assert.equal(r.textOverrides['contact-title'],'Contact');assert.deepEqual(r.pages?.slice(0,-1),site.pages);assert.equal(r.activePageId,'contact');assert.deepEqual(r.journeys,site.journeys)
})

test('attach existing About content to Home without creating a second page',()=>{const site=normalizeSite(structuredClone(original));const r=applyDojoGraphEdit(site,{kind:'structure',section:'about',placement:'section'});assert.equal(r.pages?.length,site.pages?.length);assert.deepEqual(r.pages?.slice(1),site.pages?.slice(1));assert.deepEqual(r.pages?.[0].sections,[...site.pages![0].sections,'about']);assert.equal(r.activePageId,'home');assert.throws(()=>applyDojoGraphEdit(r,{kind:'structure',section:'about',placement:'section'}))})
