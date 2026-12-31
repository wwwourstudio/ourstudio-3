import {test} from 'node:test'
import assert from 'node:assert/strict'
import {makeOwnerSourceCandidateReceipt,sourceCandidateScopeDigest,recoveredSourcePublishRequest} from '../src/ownerSourceCandidateReceiptStore'
import {ownerCiRequestIdentity,type OwnerCiDispatchRequest} from '../src/ownerSourceCi'
import {sha256} from '../src/releaseProtocol'
import type {OwnerCiRun} from '../src/server/githubOwnerCi'
const label={path:'src/components/AccountSettingsMenu.tsx',before:'Fixture old',after:'Fixture new'}
const request:OwnerCiDispatchRequest={recipe:'static-label',base:'a'.repeat(40),label,candidateBranch:true}
test('verified source receipt exact request, run and candidate binding; no label or code retained',async()=>{
 const requestId=await sha256(ownerCiRequestIdentity(request)),run:OwnerCiRun={...request,schema:'ourstudio.owner-ci-run.v1',requestId,state:'candidate-branch-verified',runId:123,url:'https://github.com/wwwourstudio/ourstudio-3/actions/runs/123',branch:'dojo/source-'+requestId.slice(0,32),commit:'b'.repeat(40)}
 const receipt=await makeOwnerSourceCandidateReceipt('fixture-owner',run)
 assert.equal(receipt.requestId,requestId);assert.equal(receipt.path,label.path);assert.equal(receipt.base,request.base);assert.equal(receipt.runId,123);assert.equal(receipt.commit,run.commit);assert.equal(receipt.authority,'candidate-only');assert.equal(receipt.productionAuthorized,false);assert.equal(receipt.scopeDigest,await sourceCandidateScopeDigest('fixture-owner'));assert.notEqual(receipt.scopeDigest,await sourceCandidateScopeDigest('other-owner'))
 assert(!JSON.stringify(receipt).includes(label.before));assert(!JSON.stringify(receipt).includes(label.after));assert(!JSON.stringify(receipt).includes('fixture-owner'))
 for(const bad of [{...run,state:'checks-passed'},{...run,requestId:'0'.repeat(64)},{...run,branch:'main'},{...run,commit:run.base},{...run,runId:124},{...run,label:{...label,after:'Other'}},{...run,url:'https://evil.test/run/123'}])await assert.rejects(makeOwnerSourceCandidateReceipt('fixture-owner',bad as OwnerCiRun))
})

test('verified import repair candidate retains exact path and run without a label',async()=>{
 const request:OwnerCiDispatchRequest={recipe:'repair-import',base:'c'.repeat(40),path:'src/components/AccountSettingsMenu.tsx',candidateBranch:true}
 const id=await sha256(ownerCiRequestIdentity(request)),run:OwnerCiRun={...request,schema:'ourstudio.owner-ci-run.v1',requestId:id,state:'candidate-branch-verified',runId:124,url:'https://github.com/wwwourstudio/ourstudio-3/actions/runs/124',branch:'dojo/source-'+id.slice(0,32),commit:'d'.repeat(40)}
 const receipt=await makeOwnerSourceCandidateReceipt('fixture-owner',run);assert.equal(receipt.path,request.path);assert.equal(receipt.requestId,id);assert.equal(receipt.productionAuthorized,false)
 await assert.rejects(makeOwnerSourceCandidateReceipt('fixture-owner',{...run,path:'src/components/Other.tsx'}))
})

test('reopen exact encrypted owner history as candidate publication review; forged receipt or foreign owner denied',async()=>{const requestId=await sha256(ownerCiRequestIdentity(request)),run:OwnerCiRun={...request,schema:'ourstudio.owner-ci-run.v1',requestId,state:'candidate-branch-verified',runId:123,url:'https://github.com/wwwourstudio/ourstudio-3/actions/runs/123',branch:'dojo/source-'+requestId.slice(0,32),commit:'b'.repeat(40)},receipt=await makeOwnerSourceCandidateReceipt('fixture-owner',run);assert.deepEqual(await recoveredSourcePublishRequest('fixture-owner',receipt),{base:run.base,requestId,runId:123,branch:run.branch,commit:run.commit,explicit:true});assert.equal(await recoveredSourcePublishRequest('other-owner',receipt),null);assert.equal(await recoveredSourcePublishRequest('fixture-owner',{...receipt,commit:'c'.repeat(40)}),null);assert.equal(await recoveredSourcePublishRequest('fixture-owner',{...receipt,productionAuthorized:true} as any),null)})
