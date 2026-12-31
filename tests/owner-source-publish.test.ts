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
const base='a'.repeat(40),commit='b'.repeat(40),rid='c'.repeat(64),branch='dojo/source-'+rid.slice(0,32),actor='fixture-app[bot]',repo='wwwourstudio/ourstudio-3'
const request:OwnerSourcePublishRequest={base,requestId:rid,runId:123,branch,commit,explicit:true}
const original:OwnerCiRun={schema:'ourstudio.owner-ci-run.v1',state:'candidate-branch-verified',recipe:'account-history-label',base,requestId:rid,runId:123,url:'https://github.com/'+repo+'/actions/runs/123',candidateBranch:true,branch,commit}
function fixture(){
 const docs=new Map<string,PrivateDocument>(),writes:any[]=[];let current=base,candidate:OwnerCiRun|null=original,grant:OwnerCiGrant|null={token:'synthetic-actions-only',actor,repositoryId:1514777180,expiresAt:Date.now()+100000,permissions:{actions:'write',contents:'read',metadata:'read'}},providerStatus=204
 let queue=Promise.resolve()
 const store:PrivateAdminStore={async get(p){return docs.get(p)??null},transaction<T>(fn:(tx:PrivateTransaction)=>Promise<T>){const job=queue.then(()=>fn({async get(p){return docs.get(p)??null},set(p,v){docs.set(p,v)},create(p,v){assert(!docs.has(p));docs.set(p,v)}}));queue=job.then(()=>{},()=>{});return job}}
 const fetched=async(input:any,init:any)=>{const u=new URL(String(input));assert.equal(u.origin,'https://api.github.com');assert.equal(init.headers.Authorization,'Bearer synthetic-actions-only')
  if(init.method==='POST'){writes.push({path:u.pathname,data:JSON.parse(init.body)});return new Response(null,{status:providerStatus})}
  if(u.pathname.endsWith('/runs'))return Response.json({workflow_runs:[{id:456,repository:{id:1514777180,full_name:repo},path:'.github/workflows/publish-owner-source.yml',head_branch:'main',head_sha:base,event:'workflow_dispatch',actor:{login:actor},triggering_actor:{login:actor},display_title:'Publish source '+sourcePublishId(request),html_url:'https://github.com/'+repo+'/actions/runs/456',status:'completed',conclusion:'success'}]})
  if(u.pathname.endsWith('/jobs'))return Response.json({jobs:[{name:'requalify',steps:['Install exact locked dependencies','Repeat independent source qualification without write credentials']},{name:'publish_exact',steps:['Verify prior run, exact candidate and non-force main readback']}].map(j=>({...j,steps:j.steps.map(name=>({name,status:'completed',conclusion:'success'})),run_id:456,head_sha:base,status:'completed',conclusion:'success'}))})
  throw Error('Unexpected provider call')
 }
 const port=createOwnerSourcePublishPort({uid:'fixture-owner',root:'local-owner-ci',store,grant:async()=>grant,readMain:async()=>current,readCandidate:async()=>candidate,fetcher:fetched as typeof fetch})
 return {port,writes,set current(v:string){current=v},set candidate(v:OwnerCiRun|null){candidate=v},set providerStatus(v:number){providerStatus=v},set grant(v:OwnerCiGrant|null){grant=v}}
}
test('exact owner candidate and explicit click dispatch one Actions workflow; publication only after verified jobs and exact main readback',async()=>{
 const f=fixture(),yes=async()=>true
 assert(validOwnerSourcePublishRequest(request));assert(!validOwnerSourcePublishRequest({...request,explicit:false}));assert(!validOwnerSourcePublishRequest({...request,branch:'main'}))
 const [a,b]=await Promise.all([f.port.publish(request,yes),f.port.publish(request,yes)])
 assert(a&&b);assert.equal(f.writes.length,1);assert.equal(f.writes[0].path,'/repos/'+repo+'/actions/workflows/publish-owner-source.yml/dispatches');assert.deepEqual(f.writes[0].data,{ref:'main',inputs:{recipe:'account-history-label',base,request_id:rid,candidate_run_id:'123',candidate_source_branch:branch,candidate_commit:commit,publish_id:sourcePublishId(request)}})
 assert.equal((await f.port.publishStatus(sourcePublishId(request)))?.state,'unknown')
 f.current=commit;assert.equal((await f.port.publishStatus(sourcePublishId(request)))?.state,'main-verified');assert.equal(f.writes.length,1)
})
test('missing current owner, wrong candidate, stale base, no grant and uncertain dispatch are fail-closed',async()=>{
 const f=fixture(),yes=async()=>true
 assert.equal(await f.port.publish(request,async()=>false),null)
 f.candidate={...original,commit:'e'.repeat(40)};assert.equal(await f.port.publish(request,yes),null)
 f.candidate=original;f.current='f'.repeat(40);assert.equal(await f.port.publish(request,yes),null);f.current=base
 f.grant=null;assert.equal(await f.port.publish(request,yes),null);assert.equal(f.writes.length,0)
 const g=fixture();g.providerStatus=503;assert.equal((await g.port.publish(request,yes))?.state,'unknown');assert.equal((await g.port.publish(request,yes))?.state,'unknown');assert.equal(g.writes.length,1)
})
test('real disposable bare Git only permits exact sole-parent non-force main advance; rejects stale rewind and nonparent',()=>{
 const home=mkdtempSync(join(tmpdir(),'ourstudio-publish-fixture-')),root=join(home,'work'),remote=join(home,'bare')
 try{
  mkdirSync(root);const git=(...args:string[])=>execFileSync('git',['-C',root,...args],{stdio:['ignore','pipe','pipe']}).toString().trim()
  execFileSync('git',['init','--bare',remote],{stdio:'ignore'});git('init','-b','main');git('config','user.name','fixture');git('config','user.email','fixture@example.invalid')
  writeFileSync(join(root,'fixture.txt'),'first');git('add','fixture.txt');git('commit','-m','first');const older=git('rev-parse','HEAD')
  writeFileSync(join(root,'fixture.txt'),'base');git('commit','-am','base');const parent=git('rev-parse','HEAD');git('remote','add','origin',remote);git('push','origin','main')
  writeFileSync(join(root,'fixture.txt'),'candidate');git('commit','-am','candidate');const child=git('rev-parse','HEAD'),r={...request,base:parent,commit:child}
  const main=()=>execFileSync('git',['--git-dir='+remote,'rev-parse','refs/heads/main']).toString().trim()
  // An ancestor rewind would be a valid ordinary FF without the exact advertised-base hook.
  execFileSync('git',['--git-dir='+remote,'update-ref','refs/heads/main',older,parent]);assert.throws(()=>pushExactMain({root,request:r,mode:'fixture',token:undefined}),/not confirmed/);assert.equal(main(),older)
  assert.throws(()=>pushExactMain({root,request:{...r,base:older},mode:'fixture',token:undefined}),/sole parent/)
  execFileSync('git',['--git-dir='+remote,'update-ref','refs/heads/main',parent,older]);
  // The receive-pack old-OID comparison must also reject a ref change after
  // advertisement and before application. Only this disposable fixture rewinds.
  const raceHook=join(remote,'hooks','pre-receive')
  writeFileSync(raceHook,`#!/bin/sh\nunset GIT_QUARANTINE_PATH GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES\ngit update-ref refs/heads/main ${older} ${parent}\n`,{mode:0o700})
  assert.throws(()=>pushExactMain({root,request:r,mode:'fixture',token:undefined}),/not confirmed/);assert.equal(main(),older)
  rmSync(raceHook);execFileSync('git',['--git-dir='+remote,'update-ref','refs/heads/main',parent,older])
  const result=pushExactMain({root,request:r,mode:'fixture',token:undefined});assert.deepEqual(result,{main:child,verified:true});assert.equal(main(),child)
  assert.throws(()=>pushExactMain({root,request:r,mode:'fixture',token:undefined}),/not confirmed/);assert.equal(main(),child)
 }finally{rmSync(home,{recursive:true,force:true})}
})
test('prior qualification must be exact successful workflow, actor, request and candidate job',()=>{
 const run={id:123,repository:{id:1514777180,full_name:repo},path:'.github/workflows/qualify-source.yml',event:'workflow_dispatch',head_branch:'main',head_sha:base,display_title:'Qualify source account-history-label '+rid,actor:{login:actor},triggering_actor:{login:actor},status:'completed',conclusion:'success'}
 const jobs={jobs:[{name:'qualify',steps:['Install exact locked dependencies','Run bounded Neo leaf and independent checks without write credentials']},{name:'promote_candidate',steps:['Create exact verified candidate branch']}].map(j=>({...j,steps:j.steps.map(name=>({name,status:'completed',conclusion:'success'})),run_id:123,head_sha:base,status:'completed',conclusion:'success'}))}
 assert(verifiedPriorRun(run,jobs,request,'account-history-label',actor));assert(!verifiedPriorRun({...run,triggering_actor:{login:'foreign'}},jobs,request,'account-history-label',actor));assert(!verifiedPriorRun(run,{jobs:jobs.jobs.slice(0,1)},request,'account-history-label',actor));assert(!verifiedPriorRun({...run,conclusion:'failure'},jobs,request,'account-history-label',actor))
})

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
