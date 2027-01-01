import assert from 'node:assert/strict'
import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {validOwnerSourcePublishRequest,type OwnerSourcePublishRequest} from '../src/ownerSourcePublish'
import {createOwnerSourcePublishPort} from '../src/server/githubOwnerSourcePublish'
import type {OwnerCiGrant,OwnerCiRun} from '../src/server/githubOwnerCi'
import type {PrivateAdminStore,PrivateDocument,PrivateTransaction} from '../src/server/firebasePrivateAdmin'
import {pushExactMain,sourcePublishId,verifiedPriorRun} from '../scripts/publish-owner-source.mjs'
import {base,commit,rid,branch,actor,repo,request,original,fixture} from './owner-source-publish-fixture'
test('candidate provider evidence independently reproduces exact label bytes and refuses wrong tree diff, source or request',async()=>{
 const {createHash}=await import('node:crypto'),{candidateRequestId}=await import('../scripts/promote-owner-ci-candidate.mjs'),{verifyCandidateEvidence}=await import('../scripts/publish-owner-source.mjs')
 const sha=(value:string|Buffer)=>createHash('sha256').update(value).digest('hex'),blob=(value:Buffer)=>createHash('sha1').update('blob '+value.length+'\0').update(value).digest('hex')
 const path='src/components/AccountSettingsMenu.tsx',source=Buffer.from('<button>History changelog</button>'),next=Buffer.from('<button>History</button>')
 const fields={schema:'ourstudio.owner-ci-source-qualification.v1',repository:repo,recipe:'account-history-label',base,tree:'d'.repeat(40),path,blob:blob(source),beforeSha256:sha(source),candidateSha256:sha(next),patchSha256:'e'.repeat(64),neoReceiptId:'f'.repeat(64),workerSha256:'1'.repeat(64),checks:['typecheck','tests','build'].map(name=>({name,passed:true,outputSha256:'2'.repeat(64)})),status:'verified-not-pushed',mainChanged:false}
 const receipt={...fields,id:sha(JSON.stringify(fields))},requestId=candidateRequestId(base,undefined),r={...request,requestId,branch:'dojo/source-'+requestId.slice(0,32)}
 const run={id:123,repository:{id:1514777180,full_name:repo},path:'.github/workflows/qualify-source.yml',event:'workflow_dispatch',head_branch:'main',head_sha:base,display_title:'Qualify source account-history-label '+requestId,actor:{login:actor},triggering_actor:{login:actor},status:'completed',conclusion:'success'}
 const jobs={jobs:[{name:'qualify',steps:['Install exact locked dependencies','Run bounded Neo leaf and independent checks without write credentials']},{name:'promote_candidate',steps:['Create exact verified candidate branch']}].map(j=>({...j,steps:j.steps.map(name=>({name,status:'completed',conclusion:'success'})),run_id:123,head_sha:base,status:'completed',conclusion:'success'}))}
 const file=(b:Buffer)=>({type:'file',path,encoding:'base64',content:b.toString('base64'),sha:blob(b)})
 const evidence={repo:{id:1514777180,full_name:repo,default_branch:'main'},run,jobs,mainRef:{ref:'refs/heads/main',object:{type:'commit',sha:base}},branchRef:{ref:'refs/heads/'+r.branch,object:{type:'commit',sha:commit}},c:{sha:commit,parents:[{sha:base}]},compare:{ahead_by:1,behind_by:0,merge_base_commit:{sha:base},commits:[{sha:commit}],files:[{filename:path,status:'modified',sha:blob(next)}]},before:file(source),after:file(next),targetBefore:undefined,targetAfter:undefined}
 assert.deepEqual(verifyCandidateEvidence(evidence,r,receipt,actor),next)
 assert.equal(verifyCandidateEvidence({...evidence,after:file(Buffer.from('wrong'))},r,receipt,actor),null)
 assert.equal(verifyCandidateEvidence({...evidence,compare:{...evidence.compare,files:[...evidence.compare.files,{filename:'extra.tsx'}]}},r,receipt,actor),null)
 assert.equal(verifyCandidateEvidence({...evidence,c:{sha:commit,parents:[{sha:base},{sha:'d'.repeat(40)}]}},r,receipt,actor),null)
 assert.equal(verifyCandidateEvidence(evidence,{...r,requestId:rid,branch},receipt,actor),null)
})

test('actual loopback publish route denies wrong origin, ordinary account, missing explicit click, and owner revocation before dispatch',async()=>{
 const {createServer}=await import('node:net'),{localOwnerCiApp}=await import('../src/server/localOwnerCi')
 const tmp=createServer();await new Promise<void>(resolve=>tmp.listen(0,'127.0.0.1',resolve));const port=(tmp.address() as {port:number}).port;await new Promise<void>(resolve=>tmp.close(()=>resolve()))
 const f=fixture();let revoked=false,calls=0
 const app=localOwnerCiApp({mode:'fixture',dedicatedAdminUid:'owner',readPlatformEvidence:async()=>[],async authenticate(token){if(token==='owner'){calls++;return {uid:'owner',verified:true,platformAdmin:!revoked||calls===1}}return token==='foreign'?{uid:'foreign',verified:true,platformAdmin:true}:null},ownerCi:{...f.port,base:async()=>base,dispatch:async()=>null,status:async()=>null}},port)
 const server=app.listen(port,'127.0.0.1');await new Promise<void>(resolve=>server.once('listening',resolve));const url='http://127.0.0.1:'+port+'/api/admin/source-ci/publish'
 const send=(token:string,body:unknown,origin='https://ourstudio.world')=>fetch(url,{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)})
 try{
  assert.equal((await send('owner',request,'https://foreign.test')).status,403)
  assert.equal((await send('foreign',request)).status,403)
  assert.equal((await send('owner',{...request,explicit:false})).status,400)
  revoked=true;calls=0;assert.equal((await send('owner',request)).status,409);assert.equal(f.writes.length,0)
  revoked=false;const result=await send('owner',request);assert.equal(result.status,202);assert.equal((await result.json()).state,'accepted-not-confirmed');assert.equal(f.writes.length,1)
 }finally{await new Promise<void>(resolve=>server.close(()=>resolve()))}
})

test('verified import candidates send only their exact path to requalification',async()=>{
 const f=fixture();f.candidate={...original,recipe:'repair-import',path:'src/example.ts'};assert.equal((await f.port.publish(request,async()=>true))?.state,'accepted-not-confirmed');assert.equal(f.writes.length,1);const input=f.writes[0].data.inputs;assert.equal(input.recipe,'repair-import');assert.equal(input.source_path,'src/example.ts');assert.equal(input.source_before,undefined);assert.equal(input.source_after,undefined)
})

test('browser rejects forged publication readbacks and reports main only when exact correlated run exists',async()=>{
 const {sourcePublishId:browserId,readExactSourcePublish}=await import('../src/ownerSourcePublish');const publishId=await browserId(request);assert.equal(publishId,sourcePublishId(request));const body={schema:'ourstudio.owner-source-publish.v1',publishId,request,state:'main-verified',runId:456,url:'https://github.com/'+repo+'/actions/runs/456'};assert.deepEqual(await readExactSourcePublish(body,request),body);assert.equal(await readExactSourcePublish({...body,request:{...request,commit:'f'.repeat(40)}},request),null);assert.equal(await readExactSourcePublish({...body,url:'https://example.com'},request),null);assert.equal(await readExactSourcePublish({...body,runId:undefined,url:undefined},request),null);assert.deepEqual(await readExactSourcePublish({...body,state:'unknown'},request),{...body,state:'unknown'});assert.equal(await readExactSourcePublish({...body,state:'published-to-hosting'},request),null)
})

test('import publication rederives exact change and requires same verified target on both revisions',async()=>{
 const {createHash}=await import('node:crypto'),{requestIdForReceipt}=await import('../scripts/promote-owner-ci-candidate.mjs'),{verifyCandidateEvidence}=await import('../scripts/publish-owner-source.mjs')
 const sha=(v:string|Buffer)=>createHash('sha256').update(v).digest('hex'),blob=(v:Buffer)=>createHash('sha1').update('blob '+v.length+'\0').update(v).digest('hex')
 const path='src/components/Fixture.tsx',targetPath='src/components/Existing.ts',source=Buffer.from('import x from "./Misspelled"; export default x;'),next=Buffer.from('import x from "./Existing"; export default x;'),target=Buffer.from('export default 1;'),repair={before:'"./Misspelled"',after:'"./Existing"',targetPath,targetBlob:blob(target),compiler:'esbuild-module-resolution',diagnostic:'Could not resolve "./Misspelled"',line:1,column:14,resolution:'verified-tracked-module'}
 const fields={schema:'ourstudio.owner-ci-source-qualification.v1',repository:repo,recipe:'repair-import',base,tree:'d'.repeat(40),path,blob:blob(source),beforeSha256:sha(source),candidateSha256:sha(next),patchSha256:'e'.repeat(64),neoReceiptId:'f'.repeat(64),workerSha256:'1'.repeat(64),checks:['typecheck','tests','build'].map(name=>({name,passed:true,outputSha256:'2'.repeat(64)})),status:'verified-not-pushed',mainChanged:false,repair};const receipt={...fields,id:sha(JSON.stringify(fields))},requestId=requestIdForReceipt(receipt),r={...request,requestId,branch:'dojo/source-'+requestId.slice(0,32)}
 const run={id:123,repository:{id:1514777180,full_name:repo},path:'.github/workflows/qualify-source.yml',event:'workflow_dispatch',head_branch:'main',head_sha:base,display_title:'Qualify source repair-import '+requestId,actor:{login:actor},triggering_actor:{login:actor},status:'completed',conclusion:'success'}
 const jobs={jobs:[{name:'qualify',steps:['Install exact locked dependencies','Run bounded Neo leaf and independent checks without write credentials']},{name:'promote_candidate',steps:['Create exact verified candidate branch']}].map(j=>({...j,steps:j.steps.map(name=>({name,status:'completed',conclusion:'success'})),run_id:123,head_sha:base,status:'completed',conclusion:'success'}))}
 const file=(p:string,b:Buffer)=>({type:'file',path:p,encoding:'base64',content:b.toString('base64'),sha:blob(b)})
 const evidence={repo:{id:1514777180,full_name:repo,default_branch:'main'},run,jobs,mainRef:{ref:'refs/heads/main',object:{type:'commit',sha:base}},branchRef:{ref:'refs/heads/'+r.branch,object:{type:'commit',sha:commit}},c:{sha:commit,parents:[{sha:base}]},compare:{ahead_by:1,behind_by:0,merge_base_commit:{sha:base},commits:[{sha:commit}],files:[{filename:path,status:'modified',sha:blob(next)}]},before:file(path,source),after:file(path,next),targetBefore:file(targetPath,target),targetAfter:file(targetPath,target)}
 assert.deepEqual(verifyCandidateEvidence(evidence,r,receipt,actor),next);assert.equal(verifyCandidateEvidence({...evidence,targetAfter:file(targetPath,Buffer.from('wrong'))},r,receipt,actor),null);assert.equal(verifyCandidateEvidence({...evidence,targetBefore:undefined},r,receipt,actor),null);assert.equal(verifyCandidateEvidence({...evidence,compare:{...evidence.compare,files:[...evidence.compare.files,{filename:targetPath}]}},r,receipt,actor),null)
})
