import test from 'node:test'
import assert from 'node:assert/strict'
import {composeInitialPreview} from '../src/initialPreviewGraph'
import {copyScope,copyDigest} from '../src/localCopyEdit'
import {literalStyleProposal,proposeLocalStyle,verifyLocalStyle,applyStyleProposal,type StyleAction} from '../src/localStyleEdit'
test('exact color proposal and current scope; no CSS or generic generation',async()=>{
 const site=composeInitialPreview('Build a custom app',true)!.site,scope=await copyScope(site,'proj-test-color',1,'synthetic-owner')
 const a:StyleAction={op:'style',scope,site,selection:[],prompt:'Set the headline color to #123456'}
 const expected={id:'hero-title',key:'color',value:'#123456'} as const,r=await proposeLocalStyle(a)
 assert.deepEqual(r.edit,expected);assert.equal(await verifyLocalStyle(a,expected,r),true);assert.deepEqual(applyStyleProposal(site,expected),{...site,styles:{...site.styles,'hero-title':{...site.styles['hero-title'],color:'#123456'}}})
 for(const prompt of ['Change the headline color to red','Set title color to #123','Set title color to #123456; opacity:0','Set body color to #123456','Make my website look better','Set title color to url(https://example.com)'])assert.equal(literalStyleProposal(site,[],prompt),null)
 const changed={...site,styles:{...site.styles,'hero-title':{color:'#123456'}}};assert.equal(literalStyleProposal(changed,[],a.prompt),null)
 const contextual={...site,styles:{...site.styles,'hero-title':{contrastMode:'auto' as const}}};assert.equal(literalStyleProposal(contextual,[],a.prompt),null)
 const edit={...expected,value:'#654321'};assert.equal(await verifyLocalStyle(a,expected,{scope,edit,resultDigest:await copyDigest({scope,edit})}),false)
 assert.equal(await verifyLocalStyle({...a,site:{...site,title:'changed'}},expected,r),false)
 await assert.rejects(()=>proposeLocalStyle({...a,scope:{...scope,siteDigest:'0'.repeat(64)}}))
})
