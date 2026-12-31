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

test('official local emulator: guest recovery copy keeps source, fresh destination, idempotent readback, no overwrite',async()=>{
 const {prepareGuestRecovery,currentDeviceDraft,recoveryDisposition,assertGuestRecoveryCapacity}=await import('../src/guestDraftRecovery.ts')
 const {GUEST_ACTIVE_KEY,GUEST_STORAGE_KEY}=await import('../src/projectStorage.ts')
 const em=await start(renderStageDraftRules(template,uid));let current=user
 try{
  const direct=createDirectStageDraftClient(dbFor(em.port,'recovery-owner',claims(uid)),()=>current)
  const denied=createDirectStageDraftClient(dbFor(em.port,'recovery-foreign',claims(foreign)),()=>({...user,uid:foreign}))
  const source={...createBlankProject('Synthetic device photo draft'),messages:[{prompt:'synthetic user prompt',reply:'synthetic reply'}]}
  source.versions.push({...source.versions[0],site:{...source.versions[0].site,title:'synthetic updated title'},label:'Second version'});source.current=1
  const guestBytes=JSON.stringify([source]),storage={getItem:key=>key===GUEST_ACTIVE_KEY?source.id:key===GUEST_STORAGE_KEY?guestBytes:null}
  const prepared=await prepareGuestRecovery(currentDeviceDraft(storage),uid)
  assert.notEqual(prepared.project.id,source.id);assert.equal(recoveryDisposition(undefined,prepared.revision),'create')
  await assertGuestRecoveryCapacity(await direct.list(user),prepared.project)
  await blocked(()=>denied.save({...user,uid:foreign},prepared.project))
  assert.deepEqual(await direct.list(user),[])
  const save=await direct.save(user,prepared.project);assert.equal(save.revision,prepared.revision)
  let projects=await direct.list(user);assert.equal(projects.length,1);assert.equal(projects[0].id,prepared.project.id);assert.equal(projects[0].current,source.current)
  assert.equal(canonicalJson(projects[0].versions.map(v=>v.site)),canonicalJson(source.versions.map(v=>v.site)));assert.equal(canonicalJson(projects[0].messages),canonicalJson(source.messages))
  assert.equal(recoveryDisposition(projects[0],prepared.revision),'open')
  await assert.rejects(direct.save(user,prepared.project),/revision changed/)
  await direct.save(user,{...projects[0],name:'Edited recovered draft'});projects=await direct.list(user)
  assert.equal(projects.length,1);assert.equal(recoveryDisposition(projects[0],prepared.revision),'conflict');assert.equal(storage.getItem(GUEST_STORAGE_KEY),guestBytes)
  console.log('PASS actual official emulator and SDK guest recovery: exact fresh owner scope, full version/chat readback, retry idempotent, changed copy protected, original intact.')
 }finally{await close(em)}
})

test('official local emulator: exact owner tombstone, retained history, no resurrection, stale revision and foreign owner denied',async()=>{
 const em=await start(renderStageDraftRules(template,uid));let current=user
 try {
  const own=dbFor(em.port,'delete-owner',claims(uid)),foreignDb=dbFor(em.port,'delete-foreign',claims(foreign))
  const direct=createDirectStageDraftClient(own,()=>current)
  const foreignClient=createDirectStageDraftClient(foreignDb,()=>({...user,uid:foreign}))
  const project={...createBlankProject('Synthetic owner deletion'),id:'proj-delete-fixture',messages:[{prompt:'safe fixture',reply:'history retained'}]}
  const first=await direct.save(user,project)
  const second=await direct.save(user,{...project,name:'Latest synthetic revision',cloudRevision:first.revision})
  await direct.profile(user,project.id)
  const ref=doc(own,'stageDrafts',project.id)
  const before=(await getDocFromServer(ref)).data()
  await assert.rejects(direct.archive(user,project.id,first.revision),/revision changed/)
  await assert.rejects(foreignClient.archive({...user,uid:foreign},project.id,second.revision))
  await blocked(()=>updateDoc(ref,{schema:'stage-owner-draft-deleted-v1',name:'Tampered',updatedAt:serverTimestamp()}))
  assert.equal((await direct.list(user)).length,1)
  assert.equal((await direct.archive(user,project.id,second.revision)).revision,second.revision)
  const after=(await getDocFromServer(ref)).data()
  assert.equal(after.schema,'stage-owner-draft-deleted-v1')
  for(const k of ['manifest','name','revision','previousRevision','ownerId'])assert.equal(before[k],after[k])
  assert.deepEqual(await direct.list(user),[])
  assert.equal((await getDocFromServer(doc(own,'stageDraftProfiles',uid))).data().activeProjectId,'')
  const oldBundle=await preparePrivateProject(project)
  const snap=doc(own,'stageDrafts',project.id,'snapshots',oldBundle.snapshots[0].digest)
  assert.equal((await getDocFromServer(snap)).data().body,oldBundle.snapshots[0].body)
  await blocked(()=>deleteDoc(ref))
  await blocked(()=>deleteDoc(snap))
  await blocked(()=>updateDoc(ref,{schema:'stage-owner-draft-v1',updatedAt:serverTimestamp()}))
  await assert.rejects(direct.save(user,{...project,cloudRevision:second.revision}),/revision changed/)
  await assert.rejects(direct.save(user,project),/revision changed/)
  assert.equal((await direct.archive(user,project.id,second.revision)).revision,second.revision)
  // Two independently connected exact-owner sessions cannot both advance the
  // same acknowledged revision into incompatible live/update vs tombstone states.
  const race={...project,id:'proj-delete-race'}
  const raceFirst=await direct.save(user,race)
  const peer=createDirectStageDraftClient(dbFor(em.port,'delete-peer',claims(uid)),()=>user)
  const outcomes=await Promise.allSettled([direct.archive(user,race.id,raceFirst.revision),peer.save(user,{...race,name:'Concurrent edit',cloudRevision:raceFirst.revision})])
  assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1)
  const raceRow=(await getDocFromServer(doc(own,'stageDrafts',race.id))).data()
  if(outcomes[0].status==='fulfilled'){assert.equal(raceRow.schema,'stage-owner-draft-deleted-v1');assert.equal(raceRow.revision,raceFirst.revision)}
  else{assert.equal(raceRow.schema,'stage-owner-draft-v1');assert.notEqual(raceRow.revision,raceFirst.revision)}
  current=null;await assert.rejects(direct.archive(user,project.id,second.revision),/owner changed/)
  console.log('PASS owner-only logical removal exact latest revision, archived snapshots retained, terminal no resurrection, foreign/stale denied; no real account')
 }finally{await close(em)}
})

test('official local emulator: exact signed-owner name and brand combined manifest save, no stale overwrite',async()=>{
 const {composeInitialPreview}=await import('../src/initialPreviewGraph.ts')
 const {copyScope,copyDigest}=await import('../src/localCopyEdit.ts')
 const {proposeLocalName,verifyLocalName,literalNameProposal}=await import('../src/localNameEdit.ts')
 const {runScopedLeafGraph}=await import('../src/localCopyGraph.ts')
 const {saveVerifiedOwnerName}=await import('../src/ownerNameCommit.ts')
 const em=await start(renderStageDraftRules(template,uid));let current=user,scopeCurrent=true
 try{
  const o=dbFor(em.port,'rename-owner',claims(uid)),f=dbFor(em.port,'rename-foreign',claims(foreign)),direct=createDirectStageDraftClient(o,()=>current)
  const site=composeInitialPreview('Build a custom app',true).site,id='proj-name-fixture'
  const project={...createBlankProject('Original site'),id,versions:[{site,label:'Existing website'}]}
  const first=await direct.save(user,project),record={...(await direct.list(user))[0]}
  assert.equal(first.revision,record.cloudRevision)
  const actualSite=record.versions[0].site,scope=await copyScope(actualSite,id,0,uid),prompt='Rename the site to "Cedar Studio"',edit={oldName:record.name,name:'Cedar Studio'},action={op:'name',scope,site:actualSite,projectName:record.name,selection:[],prompt}
  const nodes=[{id:'scope',deps:[]},{id:'literal-name',deps:['scope']},{id:'neo-name',deps:['literal-name']},{id:'independent-render-check',deps:['scope','literal-name','neo-name']}]
  // Node cannot render DOM: real browser renderer was checked separately in guest suite.
  // This test checks actual typed proposal and the official owner-direct transaction.
  const {result,evidence}=await runScopedLeafGraph(action,edit,uid,'ourstudio.dojo.name-graph.v1',nodes,(a,e)=>canonicalJson(literalNameProposal(a.site,a.projectName,a.selection,a.prompt))===canonicalJson(e),proposeLocalName,verifyLocalName)
  const execution={policy:'matrix.local-admission.v1',device:'local-cpu',leaseScope:'tab-only',operation:'name',requestId:'synthetic-emulator-name-fixture',...scope,resultDigest:result.resultDigest,elapsedMs:0,verified:true,graph:evidence}
  let saves=0;const save=async next=>{saves++;return direct.save(user,next)}
  scopeCurrent=false;await assert.rejects(saveVerifiedOwnerName(record,uid,edit,execution,prompt,()=>scopeCurrent,save));assert.equal(saves,0)
  scopeCurrent=true;await assert.rejects(saveVerifiedOwnerName(record,foreign,edit,execution,prompt,()=>scopeCurrent,save));assert.equal(saves,0)
  const result2=await saveVerifiedOwnerName(record,uid,edit,execution,prompt,()=>scopeCurrent,save);assert.equal(saves,1);assert.equal(result2.scopeCurrent,true)
  const read=(await direct.list(user))[0];assert.equal(read.cloudRevision,result2.record.cloudRevision);assert.equal(read.name,'Cedar Studio');assert.equal(read.id,id);assert.equal(read.current,1);assert.deepEqual(read.versions[0],record.versions[0]);assert.deepEqual(read.versions[1].site,{...actualSite,textOverrides:{...actualSite.textOverrides,brand:'Cedar Studio','footer-brand':'Cedar Studio'}});assert.equal(read.messages.at(-1).localNameExecution.resultDigest,execution.resultDigest)
  await assert.rejects(saveVerifiedOwnerName(record,uid,edit,execution,prompt,()=>scopeCurrent,save),/revision changed/);assert.equal((await direct.list(user))[0].cloudRevision,read.cloudRevision)
  const laterSite=read.versions[read.current].site,scope2=await copyScope(laterSite,id,read.current,uid),prompt2='Rename the site to "Juniper Studio"',edit2={oldName:read.name,name:'Juniper Studio'},action2={op:'name',scope:scope2,site:laterSite,projectName:read.name,selection:[],prompt:prompt2}
  const graph2=await runScopedLeafGraph(action2,edit2,uid,'ourstudio.dojo.name-graph.v1',nodes,(a,e)=>canonicalJson(literalNameProposal(a.site,a.projectName,a.selection,a.prompt))===canonicalJson(e),proposeLocalName,verifyLocalName)
  const execution2={...execution,...scope2,resultDigest:graph2.result.resultDigest,graph:graph2.evidence}
  scopeCurrent=true;const later=await saveVerifiedOwnerName(read,uid,edit2,execution2,prompt2,()=>scopeCurrent,async next=>{const saved=await direct.save(user,next);scopeCurrent=false;return saved});assert.equal(later.scopeCurrent,false);assert.equal((await direct.list(user))[0].name,'Juniper Studio')
  // A scope change after authorized CAS never becomes an instruction to display or overwrite the current editor.
  await blocked(()=>getDocFromServer(doc(f,'stageDrafts',id)));await blocked(()=>getDocFromServer(doc(o,'published','fixture')))
  console.log('PASS actual official local Firestore SDK owner-direct atomic name/version/receipt manifest, exact readback, stale revision and foreign read denial; no actual auth or renderer in this fixture.')
 }finally{await close(em)}
})

test('official local emulator: legacy 50 to 51 revisions retain exact ordered history and immutable snapshots',async()=>{
 const em=await start(renderStageDraftRules(template,uid))
 try{
  const db=dbFor(em.port,'history-owner',claims(uid)),direct=createDirectStageDraftClient(db,()=>user)
  const seed={...createBlankProject('Synthetic long history'),id:'proj-history-50-to-51',messages:[{prompt:'fixture',reply:'retained'}]}
  const versions=Array.from({length:51},(_,i)=>({...seed.versions[0],label:'Revision '+i,site:{...seed.versions[0].site,title:'Fixture '+i}}))
  const old={...seed,versions:versions.slice(0,50),current:49},a=await direct.save(user,old),ref=doc(db,'stageDrafts',seed.id)
  const oldRow=(await getDocFromServer(ref)).data(),oldRefs=JSON.parse(oldRow.manifest).versionRefs
  assert.equal(oldRefs.length,50);assert.deepEqual((await direct.list(user))[0].versions.map(v=>v.label),old.versions.map(v=>v.label))
  const next={...old,versions,current:50,cloudRevision:a.revision},b=await direct.save(user,next),row=(await getDocFromServer(ref)).data(),manifest=JSON.parse(row.manifest)
  assert.equal(row.previousRevision,a.revision);assert.equal(row.revision,b.revision);assert.equal(manifest.versionRefs.length,51);assert.deepEqual(manifest.versionRefs.slice(0,50),oldRefs)
  const [restored]=await direct.list(user);assert.equal(restored.cloudRevision,b.revision);assert.equal(restored.current,50);assert.deepEqual(restored.versions.map(v=>[v.label,v.site]),versions.map(v=>[v.label,v.site]));assert.deepEqual(restored.messages,seed.messages)
 }finally{await close(em)}
})
