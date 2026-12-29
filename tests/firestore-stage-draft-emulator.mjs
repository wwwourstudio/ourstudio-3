// Explicit local-only qualification. No project/account credentials or cloud calls.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {createReadStream,readFileSync,mkdtempSync,writeFileSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import net from 'node:net'
import {initializeApp,deleteApp} from 'firebase/app'
import {getFirestore,connectFirestoreEmulator,terminate,doc,getDocFromServer,getDocsFromServer,collection,setDoc,updateDoc,deleteDoc,serverTimestamp,query,limit} from 'firebase/firestore'
import {renderStageDraftRules} from '../scripts/render-stage-draft-rules.ts'
import {createDirectStageDraftClient} from '../src/directStageDraftClient.ts'
import {createBlankProject} from '../src/projectStorage.ts'
import {preparePrivateProject} from '../src/privateProjectManifest.ts'
import {canonicalJson,sha256} from '../src/releaseProtocol.ts'
const projectId='demo-ourstudio-stage-drafts',ownerId='fixture-direct-owner'
const uid='fixture-direct-owner',foreign='fixture-direct-foreign'
const jar=process.env.OURSTUDIO_FIRESTORE_EMULATOR_JAR
const jarSha='4a117fc297b1441eac1b7756e80442e86ef88865b9e3caf6f59eabf83da574f8'
async function verifyJar(){assert(jar,'Set exact official emulator fixture path');assert.equal(statSync(jar).size,123046947);const h=createHash('sha256');for await(const chunk of createReadStream(jar))h.update(chunk);assert.equal(h.digest('hex'),jarSha)}
const template=readFileSync('config/firestore.stage-draft.rules.template','utf8')
const allocations=[]
const claims=(sub,patch={})=>({sub,user_id:sub,iat:Math.floor(Date.now()/1000),email_verified:true,firebase:{sign_in_provider:'google.com',identities:{}},...patch})
async function freePort(){const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p}
async function start(rules){
 await verifyJar();const dir=mkdtempSync(join(tmpdir(),'os-draft-emulator-')),file=join(dir,'fixture.rules');writeFileSync(file,rules,{mode:0o600})
 const port=await freePort(),child=spawn('java',['-Xmx512m','-XX:+IgnoreUnrecognizedVMOptions','-XX:UseAVX=2','-Duser.language=en','-jar',jar,'--host','127.0.0.1','--port',String(port),'--project_id',projectId,'--single_project_mode','true','--single_project_mode_error','true','--rules',file],{cwd:dir,stdio:['ignore','pipe','pipe']})
 let log='';for(const stream of [child.stdout,child.stderr])stream.on('data',b=>{log=(log+b.toString()).slice(-12000)})
 try{
  for(let n=0;n<150;n++){assert.equal(child.exitCode,null,log);const ready=await new Promise(r=>{const socket=net.connect(port,'127.0.0.1');socket.once('connect',()=>{socket.destroy();r(true)});socket.once('error',()=>r(false))});if(ready)return {port,child,dir};await new Promise(r=>setTimeout(r,200))}
  throw Error('Emulator failed to start: '+log)
 }catch(e){child.kill();rmSync(dir,{recursive:true,force:true});throw e}
}
function dbFor(port,name,token){const app=initializeApp({projectId,apiKey:'fixture-only-not-a-real-key'},name);const db=getFirestore(app);connectFirestoreEmulator(db,'127.0.0.1',port,token?{mockUserToken:token}:{});allocations.push({app,db});return db}
async function close(em){
 for(const {app,db} of allocations.splice(0)){await terminate(db);await deleteApp(app)}
 if(em.child.exitCode===null){em.child.kill();await new Promise(r=>{const t=setTimeout(()=>{em.child.kill('SIGKILL');r()},3000);em.child.once('exit',()=>{clearTimeout(t);r()})})}
 rmSync(em.dir,{recursive:true,force:true})
}
const blocked=fn=>assert.rejects(fn,e=>e?.code==='permission-denied')
const user={uid:ownerId,emailVerified:true,displayName:'Synthetic Google owner',photoURL:null,providerData:[{providerId:'google.com'}]}
test('official local emulator: unrendered rules template denies even the dedicated synthetic user',async()=>{
 const em=await start(template);try{const db=dbFor(em.port,'deny-default',claims(uid));await blocked(()=>getDocFromServer(doc(db,'stageDrafts','proj-fixture-one')));assert.throws(()=>renderStageDraftRules(template,'bad"uid'));assert.throws(()=>renderStageDraftRules(template.replace('false /* OWNER_UID_BINDING */','true'),uid))}finally{await close(em)}
})
test('official local Firestore emulator + actual web SDK: exact owner draft persistence, immutable CAS, denied foreign/anonymous/unverified/privileged paths, tampered readback',async()=>{
 const em=await start(renderStageDraftRules(template,uid));let current=user
 try{
  const o=dbFor(em.port,'owner',claims(uid)),f=dbFor(em.port,'foreign',claims(foreign)),u=dbFor(em.port,'unauth',null),n=dbFor(em.port,'unverified',claims(uid,{email_verified:false})),other=dbFor(em.port,'other-provider',claims(uid,{firebase:{sign_in_provider:'password',identities:{}}})),tenant=dbFor(em.port,'tenant',claims(uid,{firebase:{sign_in_provider:'google.com',identities:{},tenant:'foreign'}}))
  const direct=createDirectStageDraftClient(o,()=>current)
  const id='proj-fixture-one',project={...createBlankProject('Synthetic private project'),id,messages:[{prompt:'synthetic prompt',reply:'synthetic response'}]}
  const ref=db=>doc(db,'stageDrafts',id)
  for(const db of [f,u,n,other,tenant]){await blocked(()=>getDocFromServer(ref(db)));await blocked(()=>setDoc(ref(db),{ownerId:uid}));await blocked(()=>getDocFromServer(doc(db,'stageDraftProfiles',uid)))}
  assert.deepEqual(await direct.list(user),[])
  await direct.profile(user,id);assert.equal((await getDocFromServer(doc(o,'stageDraftProfiles',uid))).data().activeProjectId,'')
  const first=await direct.save(user,project);const created=(await getDocFromServer(ref(o))).data();assert.equal(created.revision,first.revision);assert.equal(created.previousRevision,null);assert.equal(created.schema,'stage-owner-draft-v1')
  await direct.profile(user,id);assert.equal((await getDocFromServer(doc(o,'stageDraftProfiles',uid))).data().activeProjectId,id)
  const restored=await direct.list(user);assert.equal(restored[0].cloudRevision,first.revision);assert.deepEqual(restored[0].messages,project.messages)
  const second=await direct.save(user,{...project,name:'Edited private project',cloudRevision:first.revision});assert.notEqual(first.revision,second.revision)
  const updated=(await getDocFromServer(ref(o))).data();assert.equal(updated.previousRevision,first.revision);assert.equal(updated.revision,second.revision)
  await assert.rejects(direct.save(user,{...project,name:'Stale attempt',cloudRevision:first.revision}),/revision changed/)
  assert.equal((await direct.list(user))[0].name,'Edited private project')
  assert.equal((await direct.save(user,{...project,name:'Edited private project',cloudRevision:second.revision})).revision,second.revision)
  await blocked(()=>updateDoc(ref(o),{revision:'a'.repeat(64),previousRevision:first.revision,updatedAt:serverTimestamp()}))
  await blocked(()=>updateDoc(ref(o),{ownerId:foreign,previousRevision:second.revision,revision:'a'.repeat(64),updatedAt:serverTimestamp()}))
  await blocked(()=>updateDoc(ref(o),{productionAuthorized:true,previousRevision:second.revision,revision:'a'.repeat(64),updatedAt:serverTimestamp()}))
  await blocked(()=>deleteDoc(ref(o)))
  const bundle=await preparePrivateProject(project),snap=doc(o,'stageDrafts',id,'snapshots',bundle.snapshots[0].digest)
  await blocked(()=>updateDoc(snap,{body:'tampered'}));await blocked(()=>deleteDoc(snap))
  await blocked(()=>getDocsFromServer(query(collection(o,'stageDrafts',id,'snapshots'),limit(20))))
  await blocked(()=>getDocsFromServer(query(collection(o,'stageDrafts'),limit(21))))
  for(const path of ['projects/proj-fixture-one','serverDojoClaims/'+('a'.repeat(64)),'published/fixture','admin/fixture','users/'+uid]){await blocked(()=>getDocFromServer(doc(o,path)));await blocked(()=>setDoc(doc(o,path),{ownerId:uid,productionAuthorized:true}))}
  current=null;await assert.rejects(direct.list(user),/owner changed/);current=user
  // Rules cannot hash a JSON string. An owner can create damaged private bytes in their own
  // namespace, but this client will reject them on exact server readback, not issue a receipt.
  const corruptId='proj-fixture-corrupt',bad=await preparePrivateProject({...project,id:corruptId}),badRef=doc(o,'stageDrafts',corruptId)
  await setDoc(badRef,{schema:'stage-owner-draft-v1',ownerId:uid,name:project.name,manifest:bad.manifest,revision:bad.revision,previousRevision:null,createdAt:serverTimestamp(),updatedAt:serverTimestamp()})
  for(const snap of bad.snapshots)await setDoc(doc(badRef,'snapshots',snap.digest),{ownerId:uid,digest:snap.digest,kind:snap.kind,body:snap.kind==='version'?'{}':snap.body,createdAt:serverTimestamp()})
  await assert.rejects(direct.list(user),/Invalid exact private revision/)
  // The previous valid project's exact server pointer remains, not changed by corrupt record.
  assert.equal((await getDocFromServer(ref(o))).data().revision,second.revision)
  console.log('PASS actual loopback Firebase Firestore emulator and web SDK; dedicated Google verified synthetic owner only, first create/readback/update, stale and tampered refusal, all authority namespaces denied. No real auth or provider.')
 }finally{await close(em)}
})
