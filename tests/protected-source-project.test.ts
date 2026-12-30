import {test} from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,readdirSync,rmSync,symlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createAdminRouter} from '../src/server/adminRoutes.ts'
import {createProtectedGitSource} from '../src/server/protectedGitSource.ts'
import {SYSTEM_PROJECT_ID,allowedSystemSource,applyScopedSourceChange,readSystemProject,readSystemFile,readSystemProposal,type SourceChange} from '../src/protectedSystemProject.ts'
import {readDojoSourceReceipt} from '../src/dojoSourceContract.ts'
import {STAGE_PROJECT} from '../src/stageOwnerProtocol.ts'
const remote='https://github.com/wwwourstudio/ourstudio-3.git'
export function systemFixture(directory:string){
 const root=join(directory,'source'),store=join(directory,'proposals');mkdirSync(root);mkdirSync(store,{mode:0o700});mkdirSync(join(root,'src'));mkdirSync(join(root,'src','credentials'))
 const script='export const testTitle = "Original"\nexport const duplicate = "echo echo"\n';writeFileSync(join(root,'src','fixture.ts'),script);writeFileSync(join(root,'src','credentials','key.ts'),'private fixture');writeFileSync(join(root,'src','.env'),'private fixture');symlinkSync('/etc/passwd',join(root,'src','linked.ts'))
 const git=(...args:string[])=>execFileSync('git',['-C',root,...args],{stdio:['ignore','pipe','pipe']}).toString().trim()
 git('init','-q');git('config','user.name','Synthetic');git('config','user.email','synthetic@example.test');git('remote','add','origin',remote);git('add','.');git('commit','-qm','Source fixture')
 return {root,store,git,script,revision:git('rev-parse','HEAD')}
}
test('protected singleton is exact canonical Git metadata, not an ordinary project; source changes are persisted in separate immutable proposal store',t=>{
 const d=mkdtempSync(join(tmpdir(),'os-system-test-'));t.after(()=>rmSync(d,{recursive:true,force:true}));const f=systemFixture(d)
 const source=createProtectedGitSource({checkout:f.root,revision:f.revision,proposalDirectory:f.store,mode:'fixture'}),project=source.project();assert.equal(project.id,SYSTEM_PROJECT_ID);assert.equal(project.protected,true);assert(!STAGE_PROJECT.test(project.id));assert.equal(project.tree,f.git('rev-parse','HEAD^{tree}'));assert.deepEqual(project.files.map(x=>x.path),['src/fixture.ts']);assert.deepEqual(readSystemProject(project),project)
 assert.equal(readSystemProject({...project,id:'proj-fake'}),null);assert.equal(readSystemProject({...project,protected:false}),null);assert.equal(readSystemProject({...project,files:[{path:'src/../.env',blob:'a'.repeat(40)}]}),null);assert(!allowedSystemSource('src/.git/config.ts'));assert(!allowedSystemSource('src/credentials/key.ts'))
 const file=source.file(project.revision,'src/fixture.ts')!;assert.deepEqual(readSystemFile(file,project,project.files[0]),file);assert.equal(file.text,f.script);assert.equal(file.blob,f.git('rev-parse','HEAD:src/fixture.ts'));assert.equal(source.file('1'.repeat(40),'src/fixture.ts'),null);assert.equal(source.file(project.revision,'src/linked.ts'),null)
 const change:SourceChange={revision:project.revision,tree:project.tree,path:file.path,blob:file.blob,before:'"Original"',after:'"Updated"'}
 assert.equal(source.stage('owner',{...change,before:'echo'}),null);assert.equal(source.stage('owner',{...change,blob:'a'.repeat(40)}),null);assert.equal(applyScopedSourceChange(file.text,{...change,before:'Original',after:'Original'}),null)
 const receipt=source.stage('owner',change)!;assert.deepEqual(readSystemProposal(receipt,change),receipt);assert.equal(receipt.status,'staged-not-applied');assert.deepEqual(source.stage('owner',change),receipt);assert.deepEqual(readdirSync(f.store),[receipt.id+'.json']);assert.equal(JSON.parse(readFileSync(join(f.store,receipt.id+'.json'),'utf8')).candidate,file.text.replace('"Original"','"Updated"'));assert.equal(f.git('status','--porcelain'),'');assert.equal(f.git('rev-parse','HEAD'),f.revision);assert.equal(readFileSync(join(f.root,'src','fixture.ts'),'utf8'),f.script)
 const restarted=createProtectedGitSource({checkout:f.root,revision:f.revision,proposalDirectory:f.store,mode:'fixture'});assert.deepEqual(restarted.stage('owner',change),receipt)
 writeFileSync(join(f.store,receipt.id+'.json'),'tampered');assert.throws(()=>restarted.stage('owner',change),/readback/);f.git('remote','set-url','origin','https://github.com/unrelated/project.git');assert.throws(()=>source.project(),/pin changed/)
})
test('dedicated verified owner plus independently enrolled device required for every system source read and proposal; delete and ordinary draft IDs denied',async t=>{
 const d=mkdtempSync(join(tmpdir(),'os-system-route-'));t.after(()=>rmSync(d,{recursive:true,force:true}));const f=systemFixture(d),source=createProtectedGitSource({checkout:f.root,revision:f.revision,proposalDirectory:f.store,mode:'fixture'}),project=source.project(),file=source.file(project.revision,'src/fixture.ts')!
 let reads=0,writes=0,revoked=false,checks=0,revokeOnSecond=false
 const authority={mode:'fixture' as const,dedicatedAdminUid:'owner',authenticate:async(token:string)=>({uid:token==='ordinary'?'ordinary':'owner',verified:token!=='unverified',platformAdmin:token!=='no-role'}),readPlatformEvidence:async()=>[],protectedSource:{port:{project(){reads++;return source.project()},file(revision:string,path:string){reads++;return source.file(revision,path)},stage(uid:string,change:SourceChange,neoReceipt?:import('../src/dojoSourceContract.ts').DojoSourceReceipt){writes++;return source.stage(uid,change,neoReceipt)}},async verifyDeviceSession(token:string,uid:string){checks++;if(revoked||token==='no-device'||revokeOnSecond&&checks%2===0)return null;return {uid,verified:true as const,enrolled:true as const,expiresAt:token==='expired'?Date.now()-1:Date.now()+60_000}}}}
 const app=express();app.use('/default',createAdminRouter());app.use('/api/admin',createAdminRouter(authority));const listener=app.listen(0,'127.0.0.1');await new Promise(r=>listener.once('listening',r));t.after(()=>new Promise<void>(r=>listener.close(()=>r())));const base='http://127.0.0.1:'+(listener.address() as {port:number}).port
 const req=(path:string,token:string='',method='GET',body?:unknown)=>fetch(base+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})})
 const endpoint='/api/admin/system-project'
 assert.equal((await req(endpoint)).status,401);assert.equal((await req('/default/system-project','owner')).status,503);for(const token of ['ordinary','no-role','no-device','expired','unverified'])assert.equal((await req(endpoint,token)).status,token==='unverified'?401:403);assert.equal(reads,0)
 const good=await req(endpoint,'owner');assert.equal(good.status,200);assert.equal(good.headers.get('cache-control'),'no-store');assert.deepEqual(await good.json(),project)
 assert.equal((await req(endpoint+'/file?revision='+project.revision+'&path='+encodeURIComponent('../.env'),'owner')).status,400);assert.deepEqual(await (await req(endpoint+'/file?revision='+project.revision+'&path='+encodeURIComponent(file.path),'owner')).json(),file)
 assert.equal((await req(endpoint,'owner','DELETE')).status,404);assert.equal((await req(endpoint+'/proposals','owner','DELETE')).status,404)
 const change={revision:project.revision,tree:project.tree,path:file.path,blob:file.blob,before:'"Original"',after:'"Updated"'};assert.equal((await req(endpoint+'/proposals','owner','POST',{...change,execute:'git push'})).status,400)
 checks=0;revokeOnSecond=true;assert.equal((await req(endpoint+'/proposals','owner','POST',change)).status,403);assert.equal(writes,0);revokeOnSecond=false
 const chat=endpoint+'/dojo',prepare={action:'prepare',change};assert.equal((await req(chat,'ordinary','POST',prepare)).status,403);assert.equal((await req(chat,'no-device','POST',prepare)).status,403);assert.equal((await req(chat,'owner','POST',{...prepare,execute:'git push'})).status,400)
 const bad=await req(chat,'owner','POST',{action:'prepare',change:{...change,after:'const ='}});assert.equal(bad.status,409);assert.equal(writes,0)
 const prepared=await req(chat,'owner','POST',prepare);assert.equal(prepared.status,200);const leaf=readDojoSourceReceipt(await prepared.json(),change)!;assert(leaf);assert.equal(leaf.graph[1].actor,'Neo adapter');assert.equal(leaf.graph[2].status,'unavailable');assert.equal(leaf.graph[5].status,'unavailable');assert.equal(leaf.axiomSourcePin,'c2cbb6109e4cbb66a634839ea9ac7df28638344c');assert.match(leaf.workerSha256,/^[a-f0-9]{64}$/);assert.notEqual(leaf.afterSha256,leaf.beforeSha256);assert.equal(writes,0)
 assert.equal((await req(chat,'owner','POST',{action:'stage',change,receiptId:'a'.repeat(64)})).status,409);assert.equal(writes,0)
 const compiled=await req(chat,'owner','POST',{action:'stage',change,receiptId:leaf.id});assert.equal(compiled.status,200);const compiledBody=await compiled.json();assert.equal(compiledBody.result.id,leaf.id);assert.equal(compiledBody.proposal.candidateSha256,leaf.afterSha256);assert.equal(writes,1)
 const result=await req(endpoint+'/proposals','owner','POST',change);assert.equal(result.status,200);assert.equal((await result.json()).status,'staged-not-applied');assert.equal(writes,2);revoked=true;assert.equal((await req(endpoint,'owner')).status,403);assert.equal((await req(endpoint+'/proposals','owner','POST',change)).status,403);assert.equal(writes,2);assert.equal(f.git('status','--porcelain'),'')
})

test('runtime adapter authenticates exact verified Firebase owner and existing platform claim without assigning or creating device sessions',async t=>{
 const {createRuntimeProtectedSourceAuthority}=await import('../src/server/runtimeProtectedSourceAuthority.ts')
 const d=mkdtempSync(join(tmpdir(),'os-runtime-source-'));t.after(()=>rmSync(d,{recursive:true,force:true}));const f=systemFixture(d)
 const projectId='ourstudio-dojo-staging',uid='fixture-owner';let revokedCheck=false,identity:Record<string,unknown>={uid,aud:projectId,iss:'https://securetoken.google.com/'+projectId,email_verified:true,platformAdmin:true},deny=false
 const auth={async verifyIdToken(_token:string,check?:boolean){revokedCheck=check===true;if(deny)throw Error('revoked');return identity as unknown as import('firebase-admin/auth').DecodedIdToken}}
 const authority=createRuntimeProtectedSourceAuthority({firebaseProjectId:projectId,dedicatedAdminUid:uid,auth,verifyDeviceSession:async()=>null,readPlatformEvidence:async()=>[],checkout:f.root,revision:f.revision,proposalDirectory:f.store})
 assert.equal(authority.mode,'runtime');assert.deepEqual(await authority.authenticate('synthetic-token'),{uid,verified:true,platformAdmin:true});assert.equal(revokedCheck,true);assert.equal(await authority.protectedSource!.verifyDeviceSession('synthetic-token',uid),null)
 for(const patch of [{uid:'other'},{aud:'other'},{iss:'https://securetoken.google.com/other'},{email_verified:false},{platformAdmin:false}]){const old=identity;identity={...old,...patch};assert.equal(await authority.authenticate('synthetic-token'),null);identity=old}
 deny=true;assert.equal(await authority.authenticate('synthetic-token'),null);assert.equal(authority.protectedSource!.port.project().mode,'runtime');assert.deepEqual(readdirSync(f.store),[])
})
