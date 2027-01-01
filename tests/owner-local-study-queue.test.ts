import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,realpathSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import express from 'express'
import {StudyQueue} from '../kits/axiom-site-dojo-scoped-companion-v1/study-queue.mjs'
import {constructStudyGraph,studyCatalog,runStudy,studyResultOK} from '../kits/axiom-site-dojo-scoped-companion-v1/study-runner.mjs'
import {createOwnerLocalTutorialRouter} from '../src/server/ownerLocalTutorial'
import {createOwnerLocalPairing,isLocalRequest} from '../src/server/ownerLocalPairing'
type QueueJob={id:string;state:string;position:number;attempt:number;receipt?:{dojoId:string;neoId:string;instanceId:string;stages:unknown[]}}
const revision={projectId:'proj-reviewed-study',version:1,siteDigest:'a'.repeat(64)}
const dir=()=>mkdtempSync(join(realpathSync(tmpdir()),'owner-study-'))
function ledgerCount(d:string){let instances=0;const dojos=new Set<string>();for(const f of readdirSync(d).filter(n=>/^reviewed-study-neo-.+\.sqlite$/.test(n))){const db=new DatabaseSync(join(d,f));instances+=Number(db.prepare('SELECT count(*) AS n FROM instances').get()?.n);for(const row of db.prepare('SELECT dojo_id FROM dojos').all())dojos.add(String(row.dojo_id));db.close()}return {instances,dojos:dojos.size}}
test('17 real indexed tutorial identities, actual canonical workers for four admitted scopes; durable replay and no duplicate instance',()=>{
 const d=dir();let q:StudyQueue|undefined
 try{
  q=new StudyQueue(d);const first=q.enqueue(revision)
  assert.equal(first.jobs.length,17);assert.equal(first.jobs.filter((j:QueueJob)=>j.state==='queued').length,4);assert.equal(first.jobs.filter((j:QueueJob)=>j.state==='reference-only').length,13)
  assert.deepEqual(first.jobs.map((j:QueueJob)=>j.position),[...Array.from({length:13},(_,i)=>i+1),15,16,17,18]);assert.equal(q.advance(revision).jobs[6].state,'verified');q.close()
  q=new StudyQueue(d);q.advance(revision);q.advance(revision);const finished=q.advance(revision);const ok=finished.jobs.filter((j:QueueJob)=>j.receipt)
  assert.deepEqual(ok.map((j:QueueJob)=>j.id),['ghost-trails','pixel-transition','cursor-trail','square-lens'])
  assert.equal(new Set(ok.map((j:QueueJob)=>j.receipt?.dojoId)).size,1);assert.equal(new Set(ok.map((j:QueueJob)=>j.receipt?.neoId)).size,1);assert.equal(new Set(ok.map((j:QueueJob)=>j.receipt?.instanceId)).size,4)
  assert(ok.every((j:QueueJob)=>j.attempt===1&&j.receipt?.stages.length===6))
  for(const replay of [q.enqueue(revision),q.advance(revision)]){assert.ok([1,2].includes(replay.slotLimit));assert.deepEqual({...replay,slotLimit:finished.slotLimit},finished)}
  assert.equal(q.status({...revision,version:2}).jobs.filter((j:QueueJob)=>j.state==='not-enqueued').length,17)
  assert.throws(()=>q!.retry(revision,'ghost-trails'));assert.throws(()=>q!.retry(revision,'chess'));assert.throws(()=>q!.retry(revision,'not-a-tutorial'))
  assert.deepEqual(ledgerCount(d),{instances:4,dojos:1})
  q.close();q=undefined;const queueDb=new DatabaseSync(join(d,'reviewed-study-queue.sqlite'));queueDb.prepare("UPDATE jobs SET receipt='{}' WHERE id='ghost-trails'").run();queueDb.close()
  q=new StudyQueue(d);assert.equal(q.status(revision).jobs[6].state,'blocked-corrupt');assert.equal(q.advance(revision).jobs[6].state,'blocked-corrupt')
 }finally{q?.close();rmSync(d,{recursive:true,force:true})}
})
test('exact numerical checker rejects modified worker output, reference-only and altered revision graph',()=>{
 const owner='local-'+'a'.repeat(32)
 assert.equal(studyCatalog()?.jobs.length,17)
 assert.throws(()=>constructStudyGraph(owner,revision,'parallel-page'))
 for(const id of ['ghost-trails','pixel-transition','cursor-trail','square-lens']){
  const g=constructStudyGraph(owner,revision,id),x=runStudy(g)
  assert(x.ok&&x.result);assert(studyResultOK(g,x.result))
  const modified=structuredClone(x.result);if(id==='ghost-trails')modified.frames[0].ghosts[0][0].x+=.1;else if(id==='pixel-transition')modified.frames[0].cells[0].active=!modified.frames[0].cells[0].active;else if(id==='cursor-trail')modified.stamped[0]+=.1;else modified.frames[0].q.mask=2
  assert(!studyResultOK(g,modified));assert(!studyResultOK({...g,revision:{...revision,version:2}},x.result))
 }
})
test('synthetic interrupted reservation is held after reopen; no later job or automatic retry',()=>{
 const d=dir();let q:StudyQueue|undefined
 try{q=new StudyQueue(d);q.enqueue(revision);q.close();q=undefined
 const db=new DatabaseSync(join(d,'reviewed-study-queue.sqlite'));db.exec("UPDATE jobs SET state='running',attempt=1,claim='test-interrupted' WHERE id='ghost-trails'");db.close()
 q=new StudyQueue(d);const x=q.advance(revision);assert.equal(x.jobs[6].state,'held-running');assert.equal(x.jobs[7].state,'queued');assert.throws(()=>q!.retry(revision,'ghost-trails'))
 }finally{q?.close();rmSync(d,{recursive:true,force:true})}
})
test('actual loopback pairing and reviewed study HTTP endpoint; wrong scope, origin and arbitrary action refused',async()=>{
 const d=dir(),arg='--owner-local-learning-dir='+d;process.argv.push(arg)
 let code='';const previous=console.log;console.log=(s)=>{code=String(s).match(/[a-f0-9]{64}$/)?.[0]??''}
 const p=createOwnerLocalPairing();console.log=previous
 const app=express();app.use((req,res,next)=>{if(!isLocalRequest(req)){res.status(403).end();return}next()})
 app.post('/pair',p.prePair,express.json({limit:'1kb'}),p.pairHandler)
 app.use('/tutorial',createOwnerLocalTutorialRouter(p))
 const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',()=>r()))
 const base='http://127.0.0.1:'+(server.address() as {port:number}).port
 const post=(path:string,token:string,body:unknown,origin=base)=>fetch(base+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Origin:origin,'Sec-Fetch-Site':'same-origin'},body:JSON.stringify(body)})
 try{
  assert.equal((await fetch(base+'/tutorial/studies/status').then(r=>r.json())).executionQualifiedCount,4)
  const request={...revision,action:'enqueue'}
  assert.equal((await post('/tutorial/studies',code,request)).status,403)
  const paired=await post('/pair',code,revision);assert.equal(paired.status,200);const {token}=await paired.json()
  assert.equal((await post('/tutorial/studies',token,{...request,version:99})).status,409)
  assert.equal((await post('/tutorial/studies',token,request,'https://foreign.invalid')).status,403)
  assert.equal((await post('/tutorial/studies',token,{...request,path:'/tmp/evil'})).status,409)
  assert.equal((await post('/tutorial/studies',token,{...request,action:'run-shell'})).status,409)
  const queued=await post('/tutorial/studies',token,request);assert.equal(queued.status,200);assert.equal((await queued.json()).jobs.length,17)
  const a=await post('/tutorial/studies',token,{...revision,action:'advance'});assert.equal(a.status,200);assert.equal((await a.json()).jobs[6].state,'verified')
  const b=await post('/tutorial/studies',token,{...revision,action:'advance'});assert.equal(b.status,200);const result=await b.json();assert.equal(result.jobs[7].state,'verified');assert.deepEqual(result.boundRevision,revision);assert.equal(result.productionAuthorized,false)
  const c=await post('/tutorial/studies',token,{...revision,action:'advance'});assert.equal((await c.json()).jobs[9].state,'verified');const e=await post('/tutorial/studies',token,{...revision,action:'advance'});const done=await e.json();assert.equal(done.jobs[15].state,'verified');{const replay=await (await post('/tutorial/studies',token,{...revision,action:'advance'})).json();assert.ok([1,2].includes(replay.slotLimit));assert.ok([1,2].includes(done.slotLimit));assert.deepEqual({...replay,slotLimit:done.slotLimit},done)}
  assert.equal((await post('/tutorial/studies',token,{...revision,action:'retry',id:'parallel-page'})).status,409)
 }finally{process.argv.splice(process.argv.indexOf(arg),1);await new Promise<void>(r=>server.close(()=>r()));rmSync(d,{recursive:true,force:true})}
})

test('two actual independent local processes contend for one durable queue slot, no duplicate worker receipts',async()=>{
 const d=dir();let q:StudyQueue|undefined
 try{
  q=new StudyQueue(d);q.enqueue(revision);q.close();q=undefined
  const module=new URL('../kits/axiom-site-dojo-scoped-companion-v1/study-queue.mjs',import.meta.url).href
  const script='import {StudyQueue} from '+JSON.stringify(module)+';const q=new StudyQueue(process.argv[1]);try{q.advance(JSON.parse(process.argv[2]));}finally{q.close()}'
  const launch=()=>new Promise<void>((resolve,reject)=>{const p=spawn(process.execPath,['--input-type=module','-e',script,d,JSON.stringify(revision)],{stdio:'ignore'});p.on('error',reject);p.on('exit',code=>code===0?resolve():reject(Error('Child failed')))})
  await Promise.all([launch(),launch()])
  q=new StudyQueue(d);for(let i=0;i<4;i++)q.advance(revision);const result=q.status(revision);assert.equal(result.jobs.filter((j:QueueJob)=>j.state==='verified').length,4)
  assert.deepEqual(ledgerCount(d),{instances:4,dojos:1})
 }finally{q?.close();rmSync(d,{recursive:true,force:true})}
})

test('actual batch subprocesses respect observed resource cap and durable receipts; no duplicate under concurrent admission',async()=>{
 const d=dir();let q:StudyQueue|undefined
 try{q=new StudyQueue(d);q.enqueue(revision)
 const a=await Promise.all([q.advanceBatch(revision),q.advanceBatch(revision)])
 const runs=a.filter(x=>x.batch.actualWorkerStarts>0);assert.equal(runs.length,1)
 const batches=[runs[0].batch]
 for(let i=0;i<4&&q.status(revision).jobs.some((j:QueueJob)=>j.state==='queued');i++)batches.push((await q.advanceBatch(revision)).batch)
 assert.equal(batches.reduce((sum,b)=>sum+b.actualWorkerStarts,0),4)
 assert(batches.every(b=>b.peakLiveChildren<=b.requestedSlots&&b.actualWorkerStarts<=b.requestedSlots&&b.workers.every((w:any)=>w.verified&&w.rssBytes>0)))
 assert.deepEqual(ledgerCount(d),{instances:4,dojos:1});assert.equal(q.status(revision).jobs.filter((j:QueueJob)=>j.state==='verified').length,4)
 console.log('measured study batches',JSON.stringify(batches))
 }finally{q?.close();rmSync(d,{recursive:true,force:true})}
})
