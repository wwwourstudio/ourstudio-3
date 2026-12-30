import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {MOTION_IDS,RECIPES,prepareMotionDraft,requestMotionDraft,revalidateMotionDraft,type InkParameters,type KineticParameters,type LocalApproval} from '../src/capabilities/verifiedMotion/registry'
const scope={ownerId:'owner-one',projectId:'site-one',revision:1},approval:LocalApproval={...scope,permission:'local-preview',approvedDeviceCompute:false}
const ink:InkParameters={seed:41,colors:['#1c2b21','#647b4e','#c3ae6f','#eedfb8'],stroke:8,combine:0,blend:0,stage:23,animate:false}
const type:KineticParameters={words:['FORM','MAKES','SPACE','FEEL','ALIVE'],surface:'#b4d76b',text:'#20261f',duration:450,ambient:true}
test('exact source pins bind fixed known renderer sources',()=>{
 for(const [i,files] of [['inkShader.ts','inkRenderer.ts','InkPreview.tsx','VerifiedMotionPreview.tsx'],['KineticPreview.tsx','VerifiedMotionPreview.tsx']].entries()){let h=createHash('sha256');for(const f of files){h.update(f+'\0');h.update(readFileSync(new URL('../src/capabilities/verifiedMotion/'+f,import.meta.url)));h.update('\0')}assert.equal(h.digest('hex'),RECIPES[i].sourceDigest)}
})
test('local draft scope, explicit consent, immutable typed parameters and no production claim',()=>{
 for(const [id,params] of [[MOTION_IDS[0],ink],[MOTION_IDS[1],type]] as const){
 const input=requestMotionDraft(id,scope,params),valid=prepareMotionDraft(input,scope,approval);assert.equal(valid.ok,true)
 if(!valid.ok)throw Error()
 assert.equal(valid.draft.canonicalExecution,false);assert.equal(valid.draft.publishAuthorized,false);assert.equal(valid.draft.approvedDeviceCompute,false);assert.ok(Object.isFrozen(valid.draft.parameters.values));assert.ok(revalidateMotionDraft(valid.draft,scope,approval))
 for(const wrong of [{...scope,revision:2},{...scope,ownerId:'foreign'},{...scope,projectId:'foreign'}])assert.equal(prepareMotionDraft(input,wrong,approval).ok,false)
 assert.equal(prepareMotionDraft({...input,sourceDigest:'bad'},scope,approval).ok,false);assert.equal(prepareMotionDraft({...input,version:2},scope,approval).ok,false)
 assert.equal(prepareMotionDraft({...input,parameters:{...params,code:'alert(1)'}},scope,approval).ok,false)
 assert.equal(revalidateMotionDraft({...valid.draft,publishAuthorized:true},scope,approval),null);assert.equal(revalidateMotionDraft({...valid.draft,approvedDeviceCompute:true},scope,approval),null)
 }
})
test('reject malicious, missing and out of bounds typed parameters',()=>{
 for(const patch of [{seed:-1},{seed:Infinity},{stroke:50},{combine:5},{blend:6},{stage:24},{colors:['url(https://bad)','red']},{animate:'true'}])assert.equal(prepareMotionDraft({...requestMotionDraft(MOTION_IDS[0],scope,ink),parameters:{...ink,...patch}},scope,approval).ok,false)
 for(const patch of [{words:['<script>','A','B','C','D']},{words:['A','B']},{text:'#b4d76b'},{duration:0},{ambient:'true'},{surface:'url(x)'}])assert.equal(prepareMotionDraft({...requestMotionDraft(MOTION_IDS[1],scope,type),parameters:{...type,...patch}},scope,approval).ok,false)
})
