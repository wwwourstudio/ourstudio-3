import test from 'node:test'
import assert from 'node:assert/strict'
import {composeInitialPreview} from '../src/initialPreviewGraph'
import {copyScope,copyDigest} from '../src/localCopyEdit'
import {literalNameProposal,proposeLocalName,verifyLocalName,applyNameProposal,type NameAction} from '../src/localNameEdit'
test('exact site name and only public wordmark fields, independent result scope',async()=>{
 const site=composeInitialPreview('Build a custom app',true)!.site,scope=await copyScope(site,'proj-test-name',1,null),oldName='Custom app',name='Cedar Studio'
 const a:NameAction={op:'name',scope,site,selection:[],projectName:oldName,prompt:'Rename the site to "Cedar Studio"'},expected={oldName,name},r=await proposeLocalName(a)
 assert.deepEqual(r.edit,expected);assert.equal(await verifyLocalName(a,expected,r),true);assert.deepEqual(applyNameProposal(site,expected),{...site,textOverrides:{...site.textOverrides,brand:name,'footer-brand':name}})
 for(const prompt of ['Rename the site to Cedar Studio','Rename the site to "<script>"','Rename the site to "Untitled project"','Rename the headline to "Cedar Studio"','Rename the site and publish it','Rename the site to "Cedar/Studio"'])assert.equal(literalNameProposal(site,oldName,[],prompt),null)
 const logoSite={...site,logo:{kind:'existing'} as any};assert.equal(literalNameProposal(logoSite,oldName,[],a.prompt),null)
 const edit={oldName,name:'Different Studio'};assert.equal(await verifyLocalName(a,expected,{scope,edit,resultDigest:await copyDigest({scope,edit})}),false)
 assert.equal(await verifyLocalName({...a,projectName:'Other record'},expected,r),false)
 await assert.rejects(()=>proposeLocalName({...a,scope:{...scope,siteDigest:'0'.repeat(64)}}))
})
