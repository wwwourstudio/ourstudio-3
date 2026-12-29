import assert from 'node:assert/strict'
import {test} from 'node:test'
import express from 'express'
import type {User} from 'firebase/auth'
import {createStageOwnerRouter,checkedStageOwnerIdentity,type StageOwnerPort,type StageOwnerTarget,type StageOwnerTransaction} from '../src/server/stageOwnerStorage.ts'
import {stageOwnerTarget,stageFirestorePort} from '../src/server/firebaseStageOwnerPort.ts'
import {preparePrivateProject} from '../src/privateProjectManifest.ts'
import {createBlankProject} from '../src/projectStorage.ts'
import {createStageOwnerClient} from '../src/stageOwnerClient.ts'
import {checkedStageBundle} from '../src/stageOwnerProtocol.ts'
const target:StageOwnerTarget={purpose:'review-owner-only',projectId:'ourstudio-dojo-staging',databaseId:'(default)',ownerUid:'owner-fixture'}
type Doc=Record<string,unknown>
class Fixture implements StageOwnerPort{
 docs=new Map<string,Doc>();writes=0;reads=0;transactions=0;readOnlyTransactions=0;breakReadback=false;foreignList=false
 timestamp(){return 'fixture-server-time'}
 async verifyToken(token:string){return token==='verified-fixture'?{uid:target.ownerUid,verified:true as const}:token==='foreign-fixture'?{uid:'foreign-fixture',verified:true as const}:null}
 async listOwnerProjects(uid:string){assert.equal(uid,target.ownerUid);return [...this.docs].filter(([path,d])=>path.split('/').length===2&&path.startsWith('projects/')&&(this.foreignList||d.ownerId===uid)).map(([p])=>p.split('/')[1])}
 async transaction<T>(fn:(tx:StageOwnerTransaction)=>Promise<T>,readOnly=false):Promise<T>{
  this.transactions++;if(readOnly)this.readOnlyTransactions++
  const copy=structuredClone(this.docs);let writes=0,seenWrite=false
  const result=await fn({
   get:async path=>{assert(!seenWrite,'all reads precede writes');this.reads++;const value=copy.get(path);if(readOnly&&this.breakReadback&&value&&path.startsWith('projects/')&&path.split('/').length===2)return {...value,revision:'0'.repeat(64)};return value??null},
   create:(path,value)=>{assert(!readOnly&&!copy.has(path));seenWrite=true;writes++;copy.set(path,structuredClone(value))},
   set:(path,value)=>{assert(!readOnly);seenWrite=true;writes++;copy.set(path,structuredClone(value))}
  })
  if(!readOnly){this.docs=copy;this.writes+=writes}
  return result
 }
}
async function host(fixture?:Fixture){
 const app=express();app.use('/api/stage-owner',createStageOwnerRouter(fixture?target:undefined,fixture))
 const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));const addr=server.address();assert(addr&&typeof addr!=='string');const base='http://127.0.0.1:'+addr.port
 return {base,close:()=>new Promise<void>(r=>server.close(()=>r())),call:(path:string,body?:unknown,token?:string)=>fetch(base+'/api/stage-owner/'+path,{method:body===undefined?'GET':'POST',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:typeof body==='string'?body:JSON.stringify(body)})})}
}
const user={uid:target.ownerUid,emailVerified:true,displayName:'Synthetic owner',photoURL:null,getIdToken:async()=> 'verified-fixture'} as unknown as User
const project={...createBlankProject('Synthetic private site'),id:'proj-fixture-one'}
test('default deny, exact dedicated verified owner before parsing, exact issuer/audience/tenant and environment gates',async()=>{
 const denied=await host();try{assert.equal((await denied.call('projects','malformed')).status,503)}finally{await denied.close()}
 const f=new Fixture(),h=await host(f);try{
  assert.equal((await h.call('projects/proj-fixture-one','malformed')).status,401)
  assert.equal((await h.call('projects/proj-fixture-one','malformed','foreign-fixture')).status,403)
  assert.equal(f.reads,0);assert.equal(f.writes,0)
  assert.equal((await h.call('session',undefined,'verified-fixture')).status,200)
  assert.equal((await h.call('projects/proj-fixture-one','malformed','verified-fixture')).status,400)
  assert.equal((await h.call('delete','{}','verified-fixture')).status,503)
 }finally{await h.close()}
 const claim={uid:target.ownerUid,sub:target.ownerUid,aud:target.projectId,iss:'https://securetoken.google.com/'+target.projectId,email_verified:true,firebase:{sign_in_provider:'password'}}
 assert(checkedStageOwnerIdentity(target,claim))
 for(const invalid of [{uid:'other'},{sub:'other'},{aud:'legacy'},{iss:'wrong'},{email_verified:false},{firebase:{tenant:'foreign',sign_in_provider:'password'}},{firebase:{sign_in_provider:'anonymous'}}])assert.equal(checkedStageOwnerIdentity(target,{...claim,...invalid}),null)
 assert.equal(stageOwnerTarget({NODE_ENV:'production'}),null)
 const env={NODE_ENV:'production',OURSTUDIO_RENDER_STAGE:'review-only',OURSTUDIO_STAGE_OWNER_STORAGE:'review-owner-only',OURSTUDIO_STAGE_OWNER_AUTHORITY:'managed-keyless-adc',OURSTUDIO_STAGE_OWNER_FIREBASE_PROJECT:target.projectId,OURSTUDIO_STAGE_OWNER_DATABASE:'(default)',OURSTUDIO_STAGE_OWNER_UID:target.ownerUid,VITE_OURSTUDIO_STAGING_PROJECT_ID:target.projectId,VITE_OURSTUDIO_STAGING_DATABASE_ID:'(default)'}
 assert.deepEqual(stageOwnerTarget(env),target)
 for(const patch of [{NODE_ENV:'development'},{OURSTUDIO_STAGE_OWNER_FIREBASE_PROJECT:'legacy'},{OURSTUDIO_STAGE_OWNER_UID:''},{GOOGLE_CLOUD_PROJECT:'legacy'},{OURSTUDIO_STAGE_OWNER_AUTHORITY:''},{VITE_OURSTUDIO_STAGING_DRAFT_STORAGE:'firebase-owner-direct'},{GOOGLE_APPLICATION_CREDENTIALS:'/synthetic/unapproved-credential-file'},{FIRESTORE_EMULATOR_HOST:'127.0.0.1:8080'},{FIREBASE_AUTH_EMULATOR_HOST:'127.0.0.1:9099'}])assert.throws(()=>stageOwnerTarget({...env,...patch}))
})
test('actual staged client and loopback route: explicit save, full exact server readback, refresh, CAS and immutable history',async()=>{
 const f=new Fixture(),h=await host(f)
 let current:User|null=user
 const client=createStageOwnerClient(()=>current,(path,init)=>fetch(h.base+String(path),init))
 try{
  assert.deepEqual(await client.list(user),[])
  await client.profile(user,project.id);assert.equal(f.docs.get('users/'+target.ownerUid)?.activeProjectId,'')
  const first=await client.save(user,project);assert.equal(f.docs.get('projects/'+project.id)?.revision,first.revision)
  assert(f.readOnlyTransactions>0)
  await client.profile(user,project.id);assert.equal(f.docs.get('users/'+target.ownerUid)?.activeProjectId,project.id)
  const list=await client.list(user);assert.equal(list[0].cloudRevision,first.revision);assert.deepEqual(list[0].versions[0].site,project.versions[0].site)
  const second=await client.save(user,{...project,name:'Updated private name',cloudRevision:first.revision});assert.notEqual(second.revision,first.revision)
  const before=f.writes
  await assert.rejects(client.save(user,{...project,name:'Stale edit',cloudRevision:first.revision}),/changed on another session/);assert.equal(f.writes,before)
  const reloaded=await client.list(user);assert.equal(reloaded[0].name,'Updated private name')
  assert.equal((await client.save(user,{...project,name:'Updated private name',cloudRevision:second.revision})).revision,second.revision);assert.equal(f.writes,before)
  current=null;await assert.rejects(client.list(user),/account changed/)
 }finally{await h.close()}
})
test('tampered manifest/snapshot, missing content, cross-owner and postcommit readback mismatch never confirm save',async()=>{
 const f=new Fixture(),h=await host(f),bundle=await preparePrivateProject(project),path='projects/'+project.id
 const post=(b:unknown)=>h.call(path,b,'verified-fixture')
 try{
  for(const bad of [{...bundle,revision:'0'.repeat(64)},{...bundle,snapshots:[]},{...bundle,snapshots:[{...bundle.snapshots[0],body:'{}'}]},{...bundle,snapshots:[...bundle.snapshots,bundle.snapshots[0]]}]){
   assert.equal((await post({expectedRevision:null,bundle:bad})).status,400)
  }
  assert.equal(f.writes,0)
  f.docs.set(path,{schema:'private-project-v2',ownerId:'foreign-fixture',name:project.name,manifest:bundle.manifest,revision:bundle.revision})
  assert.equal((await post({expectedRevision:bundle.revision,bundle})).status,403)
  f.foreignList=true;assert.equal((await h.call('projects',undefined,'verified-fixture')).status,403);f.foreignList=false
  f.docs.delete(path)
  f.breakReadback=true;const response=await post({expectedRevision:null,bundle});assert.notEqual(response.status,200);assert.notEqual((await response.json()).state,'readback-verified')
  // Commit may have occurred; the local caller never receives a false success, reload required.
  assert(f.docs.has(path));f.breakReadback=false
  const actual=await h.call('projects',undefined,'verified-fixture');assert.equal(actual.status,200)
  const id=path+'/snapshots/'+bundle.snapshots[0].digest;f.docs.set(id,{...f.docs.get(id),ownerId:'foreign-fixture'})
  assert.notEqual((await h.call('projects',undefined,'verified-fixture')).status,200)
  assert.notEqual((await post({expectedRevision:bundle.revision,bundle})).status,200)
 }finally{await h.close()}
})
test('Firebase Admin transaction adapter scopes exact paths, owner query, read-only calls and prohibits immutable snapshot overwrite',async()=>{
 let options:unknown;const calls:string[]=[]
 const sdk={doc(path:string){return path},runTransaction:async(fn:(t:unknown)=>Promise<unknown>,opts:unknown)=>{options=opts;return fn({get:async(path:string)=>{calls.push('get:'+path);return {exists:false}},create:(path:string)=>calls.push('create:'+path),set:(path:string)=>calls.push('set:'+path)})},collection(name:string){assert.equal(name,'projects');return {where(field:string,op:string,uid:string){assert.deepEqual([field,op,uid],['ownerId','==',target.ownerUid]);return {limit(n:number){assert.equal(n,21);return {get:async()=>({docs:[]})}}}}}}}
 const port=stageFirestorePort(sdk as never,target,async()=>null)
 assert.deepEqual(await port.listOwnerProjects(target.ownerUid),[]);await assert.rejects(port.listOwnerProjects('wrong'))
 const row='projects/proj-fixture-one/snapshots/'+'a'.repeat(64)
 await port.transaction(async tx=>{await tx.get(row)},true);assert.deepEqual(options,{readOnly:true})
 await port.transaction(async tx=>{await tx.get(row);tx.create(row,{})});assert.deepEqual(options,{readOnly:false,maxAttempts:3})
 await assert.rejects(port.transaction(async tx=>tx.set(row,{})))
 await assert.rejects(port.transaction(async tx=>tx.create(row,{}),true))
 await assert.rejects(port.transaction(async tx=>tx.get('users/foreign')))
 await assert.rejects(port.transaction(async tx=>tx.get('published/site')))
 assert(calls.includes('create:'+row))
 await assert.rejects(checkedStageBundle({manifest:'{}',revision:'0'.repeat(64),snapshots:[]}))
})
