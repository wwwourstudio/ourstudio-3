import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createServer} from 'node:http'
import {createNativeNeoLeaf} from '../src/server/nativeNeoLeaf.ts'
const executable=process.env.NATIVE_NEO_TEST_EXECUTABLE,sha256=process.env.NATIVE_NEO_TEST_SHA
const sha=(s:string)=>createHash('sha256').update(s).digest('hex')
const scope={taskId:'test-group',leafId:'teacher-leaf',attemptId:'attempt-1',sourceRevision:'a'.repeat(40)}
const teacher={kind:'canonical-teacher-plan' as const,state:[.1,.2,.3,.4,.5,.6]}
const before='old',after='new',base='let text="old";',candidate='let text="new";'
const source={kind:'exact-source-replacement' as const,before,after,base,candidate,baseSha256:sha(base),candidateSha256:sha(candidate)}
const options=()=>({isCurrent:()=>true,signal:new AbortController().signal})
function binding(r:any){const {receiptSha256,...body}=r;assert.equal(sha(JSON.stringify(body)),receiptSha256);assert.equal(r.outputSha256,sha(JSON.stringify(r.output)));assert.equal(r.productionAuthorized,false)}
test('actual native loopback exact authenticated fixture: Metal proposals and CPU source checks only',{skip:!executable||!sha256},async()=>{
 const adapter=createNativeNeoLeaf({executable:executable!,sha256:sha256!})
 let calls=0
 // Synthetic local authority fixture; production uses existing owner verifier, never this token.
 const server=createServer(async(req,res)=>{
  res.setHeader('content-type','application/json')
  const host='127.0.0.1:'+(server.address() as import('node:net').AddressInfo).port
  if(req.socket.remoteAddress!=='127.0.0.1'||req.headers.host!==host||req.headers.origin!=='http://'+host||req.headers['sec-fetch-site']!=='same-origin'||req.headers.authorization!=='Bearer fixture-owner'||req.method!=='POST'||req.url!=='/native-leaf'){res.writeHead(403).end('{}');return}
  const abort=new AbortController();res.on('close',()=>abort.abort())
  try{
   let data='';for await(const chunk of req){data+=chunk;if(data.length>4096)throw Error('large')}
   const body=JSON.parse(data);calls++
   const receipt=await adapter.run(body.scope,body.request,{signal:abort.signal,isCurrent:()=>!abort.signal.aborted});res.end(JSON.stringify(receipt))
  }catch{res.writeHead(409).end('{}')}
 })
 await new Promise<void>(r=>server.listen(0,'127.0.0.1',r))
 try{
  const port=(server.address() as import('node:net').AddressInfo).port,url='http://127.0.0.1:'+port
  const send=(request:unknown,s=scope,auth='Bearer fixture-owner')=>fetch(url+'/native-leaf',{method:'POST',headers:{origin:url,'sec-fetch-site':'same-origin',authorization:auth,'content-type':'application/json'},body:JSON.stringify({scope:s,request})})
  assert.equal((await send(teacher,scope,'Bearer foreign')).status,403);assert.equal(calls,0)
  const t=await send(teacher);assert.equal(t.status,200);const tr:any=await t.json();binding(tr);assert.deepEqual(tr.scope,scope);assert.equal(tr.output.backend,'native-rust-wgpu-metal');assert.equal(tr.output.dispatches,7);assert.equal(tr.output.subject,'Nat')
  const c=await send(source,{...scope,leafId:'candidate-leaf',attemptId:'attempt-2'});assert.equal(c.status,200);const cr:any=await c.json();binding(cr);assert.equal(cr.output.backend,'native-rust-cpu');assert.equal(cr.output.occurrenceCount,1);assert.equal(cr.output.authority,'candidate-only')
  assert.equal((await send({...source,candidate:candidate+'!',candidateSha256:sha(candidate+'!')})).status,409)
  assert.equal((await send({...teacher,state:[-1,0,0,0,0,0]})).status,409)
  assert.equal((await send({kind:'website_plan'})).status,409)
  assert.equal((await send({...teacher,extra:true})).status,409)
  assert.equal((await send(teacher,{...scope,attemptId:'../../wrong'})).status,409)
  await assert.rejects(createNativeNeoLeaf({executable:executable!,sha256:'0'.repeat(64)}).run(scope,teacher,options()))
  const abort=new AbortController();abort.abort();await assert.rejects(adapter.run(scope,teacher,{signal:abort.signal,isCurrent:()=>true}))
  const pending=adapter.run(scope,teacher,options());await assert.rejects(adapter.run(scope,teacher,options()));binding(await pending)
  console.log('native loopback fixture: owner only; real Metal 7 dispatches; exact Rust CPU candidate; denied foreign, input mutations, unsupported kind, bad pin, aborted, concurrent')
 }finally{await new Promise<void>((r,j)=>server.close(e=>e?j(e):r()))}
})

test('actual existing owner local server registers native teacher and protects source verification gate',{skip:!executable||!sha256},async t=>{
 const {startOwnerLocalProtectedSource}=await import('../src/server/ownerLocalProtectedSource.ts')
 const {createProtectedGitSource}=await import('../src/server/protectedGitSource.ts')
 const {execFileSync}=await import('node:child_process')
 const {mkdtempSync,mkdirSync,writeFileSync,readdirSync,readFileSync,rmSync}=await import('node:fs')
 const {tmpdir}=await import('node:os');const {join}=await import('node:path')
 const dir=mkdtempSync(join(tmpdir(),'native-neo-actual-owner-server-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const repo=join(dir,'source'),proposals=join(dir,'proposals'),dist=join(dir,'dist');mkdirSync(repo);mkdirSync(dist);mkdirSync(proposals,{mode:0o700});mkdirSync(join(repo,'src'))
 writeFileSync(join(dist,'index.html'),'<html>test</html>');const text='export const message = "Original"\n';writeFileSync(join(repo,'src','main.ts'),text)
 const git=(...a:string[])=>execFileSync('git',['-C',repo,...a],{stdio:['ignore','pipe','pipe']}).toString().trim()
 git('init','-q');git('config','user.name','Fixture');git('config','user.email','fixture@example.test');git('remote','add','origin','https://github.com/wwwourstudio/ourstudio-3.git');git('add','.');git('commit','-qm','Test')
 const revision=git('rev-parse','HEAD'),port=createProtectedGitSource({checkout:repo,revision,proposalDirectory:proposals,mode:'fixture'})
 const info=port.file(revision,'src/main.ts')!,change={revision,tree:info.tree,path:info.path,blob:info.blob,before:'Original',after:'Updated'}
 const authority:import('../src/server/adminRoutes.ts').AdminAuthority={mode:'runtime',dedicatedAdminUid:'owner',authenticate:async token=>token==='owner'||token==='no-device'?{uid:'owner',verified:true,platformAdmin:true}:token==='ordinary'?{uid:'ordinary',verified:true,platformAdmin:false}:null,readPlatformEvidence:async()=>[],nativeNeo:{leaf:createNativeNeoLeaf({executable:executable!,sha256:sha256!}),revision},protectedSource:{port,verifyDeviceSession:async(token,uid)=>token==='owner'?{uid,verified:true,enrolled:true,expiresAt:Date.now()+60_000}:null}}
 const server=startOwnerLocalProtectedSource(authority,dist);await new Promise<void>(r=>server.once('listening',r));t.after(()=>new Promise<void>(r=>server.close(()=>r())))
 const url='http://127.0.0.1:'+(server.address() as import('node:net').AddressInfo).port+'/api/admin',origin=new URL(url).origin
 const post=(path:string,body:unknown,token='owner',o=origin)=>fetch(url+path,{method:'POST',headers:{origin:o,'sec-fetch-site':o===origin?'same-origin':'cross-site','content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify(body)})
 const teacherBody={explicit:true,revision,state:teacher.state},tp='/native-neo/teacher',sp='/system-project/dojo'
 assert.equal((await post(tp,teacherBody,'ordinary')).status,403);assert.equal((await post(tp,teacherBody,'owner','https://other.invalid')).status,403)
 assert.equal((await post(tp,{...teacherBody,revision:'b'.repeat(40)})).status,400)
 const actual=await post(tp,teacherBody);assert.equal(actual.status,200);const r:any=await actual.json();binding(r);assert.equal(r.scope.taskId,'training:axiom:teacher-plan');assert.equal(r.scope.sourceRevision,revision);assert.equal(r.output.dispatches,7)
 assert.equal((await post(sp,{action:'prepare',change},'no-device')).status,403)
 const plan=await post(sp,{action:'prepare',change});assert.equal(plan.status,200);const planBody:any=await plan.json();binding(planBody.nativeVerification);assert.equal(planBody.nativeVerification.output.backend,'native-rust-cpu');assert.equal(planBody.nativeVerification.scope.taskId,planBody.jobId);assert.equal(planBody.nativeVerification.output.candidateSha256,planBody.afterSha256)
 assert.equal(readdirSync(proposals).length,0)
 const staged=await post(sp,{action:'stage',change,receiptId:planBody.id});assert.equal(staged.status,200);const result:any=await staged.json();binding(result.nativeVerification);assert.equal(result.result.id,planBody.id);assert.notEqual(result.nativeVerification.scope.attemptId,planBody.nativeVerification.scope.attemptId);assert.equal(result.proposal.status,'staged-not-applied');assert.equal(readdirSync(proposals).length,1)
 // Native binary mismatch blocks candidate qualification; no downgrade to ordinary proof.
 authority.nativeNeo={leaf:createNativeNeoLeaf({executable:executable!,sha256:'0'.repeat(64)}),revision}
 assert.equal((await post(sp,{action:'prepare',change})).status,409)
 assert.equal(readFileSync(join(repo,'src','main.ts'),'utf8'),text);assert.equal(git('status','--porcelain'),'');assert.equal(readdirSync(proposals).length,1)
 console.log('existing registered owner local route fixture: actual teacher and source receipt; source stage requires existing device grant; source checkout and publication unchanged')
})
