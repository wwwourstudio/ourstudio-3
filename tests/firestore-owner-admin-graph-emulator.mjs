import assert from 'node:assert/strict'
import {test} from 'node:test'
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,mkdtempSync,writeFileSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import net from 'node:net'
import {initializeApp,deleteApp} from 'firebase/app'
import {getFirestore,connectFirestoreEmulator,terminate,doc,getDocFromServer,getDocsFromServer,collection,setDoc,updateDoc,deleteDoc,serverTimestamp,query,limit,writeBatch} from 'firebase/firestore'
import {initializeApp as initAdmin,deleteApp as deleteAdmin} from 'firebase-admin/app'
import {getFirestore as adminFirestore} from 'firebase-admin/firestore'
import {renderStageDraftRules} from '../scripts/render-stage-draft-rules.ts'
import {migrateOwnerAdminGraph} from '../src/server/ownerAdminGraphMigration.ts'
import {createDirectOwnerAdminGraphClient} from '../src/directOwnerAdminGraphClient.ts'
const uid='fixture-owner-admin',foreign='fixture-other-admin',project='demo-ourstudio-admin-graph',jar=process.env.OURSTUDIO_FIRESTORE_EMULATOR_JAR
const rules=renderStageDraftRules(readFileSync('config/firestore.stage-draft.rules.template','utf8'),uid)
const seed=Buffer.from(JSON.stringify({root:'root',nodes:[{id:'root',label:'OurStudio',state:'L',children:['leaf'],dependsOn:['leaf']},{id:'leaf',label:'Private import fixture',state:'O',children:[],dependsOn:[]}]})),sha=createHash('sha256').update(seed).digest('hex')
const claims=(sub,role=true)=>({sub,user_id:sub,iat:Math.floor(Date.now()/1000),email_verified:true,platformAdmin:role,firebase:{sign_in_provider:'google.com',identities:{}}})
const blocked=p=>assert.rejects(p,e=>e?.code==='permission-denied'||String(e).includes('PERMISSION_DENIED'))
async function freePort(){const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p}
test('actual local Firestore rules enforce dedicated owner role, immutable graph receipts, exact planned task CAS and no pairing',async()=>{
 assert(jar);assert.equal(statSync(jar).size,123046947);assert.equal(createHash('sha256').update(readFileSync(jar)).digest('hex'),'4a117fc297b1441eac1b7756e80442e86ef88865b9e3caf6f59eabf83da574f8')
 const port=await freePort(),dir=mkdtempSync(join(tmpdir(),'os-admin-emulator-')),ruleFile=join(dir,'rules');writeFileSync(ruleFile,rules,{mode:0o600});const child=spawn(process.env.OURSTUDIO_TEST_JAVA||'java',['-Xmx512m','-XX:+IgnoreUnrecognizedVMOptions','-XX:UseAVX=2','-Duser.language=en','-jar',jar,'--host','127.0.0.1','--port',String(port),'--project_id',project,'--single_project_mode','true','--single_project_mode_error','true','--rules',ruleFile],{cwd:dir,stdio:['ignore','pipe','pipe']});let log='';for(const stream of [child.stdout,child.stderr])stream.on('data',b=>{log=(log+b.toString()).slice(-12000)});const clients=[];let admin=null;const prev=process.env.FIRESTORE_EMULATOR_HOST
 try{for(let n=0;n<150;n++){assert.equal(child.exitCode,null,log);const ready=await new Promise(r=>{const s=net.connect(port,'127.0.0.1');s.once('connect',()=>{s.destroy();r(true)});s.once('error',()=>r(false))});if(ready)break;if(n===149)throw Error(log);await new Promise(r=>setTimeout(r,200))}
  // Admin SDK bound strictly to loopback demo emulator; fixture provisioning only.
  process.env.FIRESTORE_EMULATOR_HOST='127.0.0.1:'+port;admin=initAdmin({projectId:project},'fixture-operator');const adb=adminFirestore(admin),plan=migrateOwnerAdminGraph(uid,seed,sha,null),batch=adb.batch();for(const entry of [...plan.chunks,plan.manifestDoc,plan.taskState])batch.set(adb.doc(entry.path),entry.data);await batch.commit()
  const dbFor=(name,token)=>{const app=initializeApp({projectId:project,apiKey:'fixture-not-real'},name),db=getFirestore(app);connectFirestoreEmulator(db,'127.0.0.1',port,token?{mockUserToken:token}:{});clients.push({app,db});return db}
  const owner=dbFor('owner',claims(uid)),ordinary=dbFor('ordinary',claims(uid,false)),other=dbFor('other',claims(foreign)),guest=dbFor('guest'),user={uid,emailVerified:true,getIdTokenResult:async()=>({claims:{platformAdmin:true}})},client=createDirectOwnerAdminGraphClient(owner,u=>u===user)
  assert.equal(await client.checkOwnerAdminGraphAccess(user),true);const initial=await client.readOwnerAdminGraph(user);assert.equal(initial.nodes.length,2);assert.equal(initial.nodes[1].status,'planned');assert.equal(initial.nodes[1].receipt,null)
  for(const denied of [ordinary,other,guest]){await blocked(getDocFromServer(doc(denied,'ownerAdminGraphs',uid)));await blocked(getDocFromServer(doc(denied,'ownerAdminGraphs',uid,'snapshots',plan.manifest.revision,'chunks','0')))}
  await blocked(getDocsFromServer(query(collection(owner,'ownerAdminGraphs'),limit(20))));await blocked(updateDoc(doc(owner,'ownerAdminGraphs',uid),{enabled:false}));await blocked(updateDoc(doc(owner,'ownerAdminGraphs',uid,'snapshots',plan.manifest.revision,'chunks','0'),{base64:'tampered'}));await blocked(deleteDoc(doc(owner,'ownerAdminGraphs',uid)))
  const one=await client.addOwnerAdminTask(user,'Add private planned task');assert.equal(one.nodes.length,7);assert.equal(one.nodes.filter(n=>n.receipt||n.sourceReceipt).length,0);const state=doc(owner,'ownerAdminGraphs',uid,'taskState','current');assert.equal((await getDocFromServer(state)).data().revision,1)
  await blocked(updateDoc(state,{revision:2,lastTaskId:'task-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',updatedAt:serverTimestamp()}))
  const id='task-bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',row=doc(owner,'ownerAdminGraphs',uid,'tasks',id);await blocked(setDoc(row,{ownerUid:uid,id,index:2,label:'orphan',status:'planned',createdAt:serverTimestamp()}));let forged=writeBatch(owner);forged.set(row,{ownerUid:uid,id,index:2,label:'fake receipt',status:'verified',receipt:{digest:sha},createdAt:serverTimestamp()});forged.update(state,{revision:2,lastTaskId:id,updatedAt:serverTimestamp()});await blocked(forged.commit());assert.equal((await getDocFromServer(state)).data().revision,1)
  const two=await client.addOwnerAdminTask(user,'Second private task');assert.equal(two.nodes.length,12);await blocked(updateDoc(doc(owner,'ownerAdminGraphs',uid,'tasks',(await getDocFromServer(state)).data().lastTaskId),{status:'verified'}));assert.equal((await client.readOwnerAdminGraph(user)).nodes.filter(n=>n.receipt).length,0)
  console.log('PASS owner Firebase primary direct graph, exact owner + role, immutable receipts, CAS tasks, no local pairing; synthetic emulator only.')
 }finally{for(const c of clients){await terminate(c.db);await deleteApp(c.app)}if(admin)await deleteAdmin(admin);if(prev===undefined)delete process.env.FIRESTORE_EMULATOR_HOST;else process.env.FIRESTORE_EMULATOR_HOST=prev;child.kill();await new Promise(r=>setTimeout(r,100));rmSync(dir,{recursive:true,force:true})}
})
