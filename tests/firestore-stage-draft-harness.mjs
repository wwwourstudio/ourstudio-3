// Explicit local-only qualification. No project/account credentials or cloud calls.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {createReadStream,readFileSync,mkdtempSync,writeFileSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import net from 'node:net'
import {initializeApp,deleteApp} from 'firebase/app'
import {getFirestore,connectFirestoreEmulator,terminate} from 'firebase/firestore'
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

export {uid,foreign,template,claims,start,dbFor,close,blocked,user}
