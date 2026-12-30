import test from 'node:test'
import assert from 'node:assert/strict'
import {composeInitialPreview} from '../src/initialPreviewGraph'
import {copyScope,copyDigest,proposeLocalCopy,verifyLocalCopy,type CopyAction} from '../src/localCopyEdit'
test('pure local Neo literal proposal and independent owning receipt comparison',async()=>{
 const site=composeInitialPreview('Build a custom app',true)!.site
 const scope=await copyScope(site,'proj-test-copy',1,null)
 const action:CopyAction={op:'copy',scope,site,selection:[],prompt:'Set the headline to “Exact user words”'}
 const expected={id:'hero-title',text:'Exact user words'}
 const result=await proposeLocalCopy(action)
 assert.equal(await verifyLocalCopy(action,expected,result),true)
 assert.equal(await verifyLocalCopy(action,expected,{...result,extra:true}),false)
 for(const edit of [{id:'hero-subtitle',text:expected.text},{id:expected.id,text:'Invented text'}])assert.equal(await verifyLocalCopy(action,expected,{scope,edit,resultDigest:await copyDigest({scope,edit})}),false)
 const wrongScope={...scope,baseVersion:2};assert.equal(await verifyLocalCopy(action,expected,{scope:wrongScope,edit:expected,resultDigest:await copyDigest({scope:wrongScope,edit:expected})}),false)
 const wrongOwner=await copyScope(site,'proj-test-copy',1,'synthetic-other-owner');assert.equal(await verifyLocalCopy(action,expected,{scope:wrongOwner,edit:expected,resultDigest:await copyDigest({scope:wrongOwner,edit:expected})}),false)
 assert.equal(await verifyLocalCopy({...action,site:{...site,title:'Newer edit'}},expected,result),false)
 await assert.rejects(()=>proposeLocalCopy({...action,scope:{...scope,siteDigest:'0'.repeat(64)}}),/revision changed/)
 await assert.rejects(()=>proposeLocalCopy({...action,prompt:'Make the website better'}),/Unqualified copy edit/)
})
