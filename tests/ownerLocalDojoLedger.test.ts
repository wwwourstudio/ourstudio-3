import test, {type TestContext} from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { chmodSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { DatabaseSync } from 'node:sqlite'
import { OWNER_LEDGER_AXIOM_PIN, OwnerLocalDojoLedger, type OwnerLedgerRequest, type OwnerLedgerScope } from '../src/server/ownerLocalDojoLedger.ts'
const h = (s: string | Uint8Array) => createHash('sha256').update(s).digest('hex')
const pair={ownerDigest:h('synthetic-owner'),siteDigest:h('synthetic-site'),dojoDigest:h('synthetic-dojo'),neoDigest:h('synthetic-neo')}
const scope:OwnerLedgerScope={...pair,manifestDigest:h('manifest-1'),revisionDigest:h('revision-1'),sourcePin:'a4490593cb36a5aed6501eada635d5f6a0464b7b',axiomPin:OWNER_LEDGER_AXIOM_PIN,workerDigest:h('worker'),verifierDigest:h('checker')}
const req:OwnerLedgerRequest={scope,requestId:h('synthetic-req-1'),operation:'/drilldown',inputDigest:h('synthetic private prompt test marker'),forkDigest:null}
const bytes=Buffer.from('synthetic private result test marker')
const evidence=h('independent synthetic exact-output comparator')
const checker=(r:OwnerLedgerRequest,b:Uint8Array)=>r.inputDigest===req.inputDigest&&Buffer.from(b).equals(bytes)?evidence:null
function fixture(t:TestContext) {
  const dir=realpathSync(mkdtempSync(join(tmpdir(),'owner-dojo-ledger-')))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const statePath=join(dir,'ledger.sqlite')
  let current:OwnerLedgerScope|null=scope, verify=checker
  const cfg=()=>({statePath,pair,explicitLocalQualification:true as const,readCurrentScope:()=>current,verifyOutput:(r:OwnerLedgerRequest,b:Uint8Array)=>verify(r,b)})
  return {dir,statePath,cfg,setCurrent:(s:OwnerLedgerScope|null)=>{current=s},setVerify:(v:typeof checker)=>{verify=v}}
}
test('durable reserve, exact complete and receipt-only replay after two reopen cycles', t=>{
  const f=fixture(t)
  const db=new OwnerLocalDojoLedger(f.cfg())
  const a=db.claim(req);assert.equal(a.state,'claimed');if(a.state!=='claimed')throw Error('claim')
  assert.equal(a.productionAuthorized,false)
  assert.equal(db.claim(req).state,'blocked')
  assert.equal(db.complete(req,h('wrong lease'),bytes),null)
  assert.equal(db.complete(req,a.lease,Buffer.from('wrong output')),null)
  const receipt=db.complete(req,a.lease,bytes);assert.ok(receipt);assert.equal(receipt?.receiptDigest.length,64);assert.equal(receipt?.outputDigest,h(bytes))
  assert.equal(db.complete(req,a.lease,bytes),null)
  db.close()
  let reopened=new OwnerLocalDojoLedger(f.cfg())
  const replay=reopened.claim(req);assert.equal(replay.state,'receipt-only');if(replay.state!=='receipt-only'||!receipt)throw Error('receipt')
  assert.deepEqual(replay.receipt,receipt)
  assert.equal(reopened.verifyReplay(req,receipt,bytes),true)
  assert.equal(reopened.verifyReplay(req,receipt,Buffer.from('different bytes')),false)
  assert.equal(reopened.verifyReplay(req,{...receipt,outputDigest:h('fake')},bytes),false)
  reopened.close();reopened=new OwnerLocalDojoLedger(f.cfg())
  assert.deepEqual(reopened.claim(req),replay);reopened.close()
  const disk=readFileSync(f.statePath)
  for(const raw of ['synthetic private result test marker','synthetic private prompt test marker','synthetic-owner','synthetic-site',a.lease])assert.equal(disk.includes(Buffer.from(raw)),false,raw)
})
test('all request, manifest, revision, site pair, source and fork changes cannot reuse request id',t=>{
  const f=fixture(t);const db=new OwnerLocalDojoLedger(f.cfg());t.after(()=>db.close())
  const a=db.claim(req);assert.equal(a.state,'claimed');if(a.state!=='claimed')throw Error('claim')
  const receipt=db.complete(req,a.lease,bytes);assert.ok(receipt)
  for(const changed of [{...req,operation:'/enhance-prompt' as const},{...req,inputDigest:h('another input')},{...req,forkDigest:h('fork')}]) {
    assert.deepEqual(db.claim(changed),{state:'blocked',reason:'collision',productionAuthorized:false})
  }
  for(const key of ['manifestDigest','revisionDigest','workerDigest','verifierDigest','sourcePin'] as const) {
    const changedScope={...scope,[key]:key==='sourcePin'?'b'.repeat(40):h('new '+key)}
    f.setCurrent(changedScope)
    assert.deepEqual(db.claim({...req,scope:changedScope}),{state:'blocked',reason:'collision',productionAuthorized:false})
    assert.equal(db.verifyReplay(req,receipt!,bytes),false)
    assert.equal(db.claim(req).state,'blocked')
  }
  const otherPair={...scope,ownerDigest:h('other owner')}
  f.setCurrent(otherPair)
  assert.equal(db.claim({...req,scope:otherPair}).state,'blocked')
  assert.throws(()=>new OwnerLocalDojoLedger({...f.cfg(),pair:{...pair,ownerDigest:h('other owner')}}),/binding changed/)
  f.setCurrent(scope)
  assert.equal(db.claim({...req,scope:{...scope,axiomPin:'d'.repeat(40)} as OwnerLedgerScope}).state,'blocked')
  assert.equal(db.claim({...req,extraPrompt:'raw secret'} as OwnerLedgerRequest).state,'blocked')
})
test('separate DB handles reserve once; failed and unknown reservations never auto-replay',t=>{
  const f=fixture(t);const first=new OwnerLocalDojoLedger(f.cfg()),second=new OwnerLocalDojoLedger(f.cfg())
  const a=first.claim(req);assert.equal(a.state,'claimed');if(a.state!=='claimed')throw Error('claim')
  assert.equal(second.claim(req).state,'blocked')
  assert.equal(second.markFailed(req,h('wrong')),false)
  assert.equal(first.markFailed(req,a.lease),true)
  assert.equal(second.complete(req,a.lease,bytes),null)
  const pending={...req,requestId:h('pending')};const b=second.claim(pending);assert.equal(b.state,'claimed')
  first.close();second.close()
  const reopened=new OwnerLocalDojoLedger(f.cfg());t.after(()=>reopened.close())
  assert.equal(reopened.claim(req).state,'blocked');assert.equal(reopened.claim(pending).state,'blocked')
})
test('actual child exits abruptly after committed reserve; new process observes held claim',t=>{
  const f=fixture(t)
  const url=new URL('../src/server/ownerLocalDojoLedger.ts',import.meta.url).href
  const child=spawnSync(process.execPath,['--experimental-strip-types','--input-type=module','-e',`
    import {OwnerLocalDojoLedger} from ${JSON.stringify(url)};
    const req=${JSON.stringify(req)},scope=req.scope,pair=${JSON.stringify(pair)};
    const db=new OwnerLocalDojoLedger({statePath:process.argv[1],pair,explicitLocalQualification:true,readCurrentScope:()=>scope,verifyOutput:()=>null});
    if(db.claim(req).state!=='claimed')process.exit(4);
    process.kill(process.pid,'SIGKILL');
  `,f.statePath],{encoding:'utf8'})
  assert.equal(child.signal,'SIGKILL',child.stderr)
  const reopened=new OwnerLocalDojoLedger(f.cfg());t.after(()=>reopened.close())
  assert.deepEqual(reopened.claim(req),{state:'blocked',reason:'held',productionAuthorized:false})
})
test('stale scope/no authority, verifier mutation and invalid evidence fail without a completed receipt',t=>{
  const f=fixture(t);const db=new OwnerLocalDojoLedger(f.cfg());t.after(()=>db.close())
  f.setCurrent(null);assert.equal(db.claim(req).state,'blocked');f.setCurrent(scope)
  const a=db.claim(req);assert.equal(a.state,'claimed');if(a.state!=='claimed')throw Error('claim')
  f.setVerify((_,b)=>{b[0]^=1;return evidence});assert.equal(db.complete(req,a.lease,bytes),null)
  f.setVerify(()=>null);assert.equal(db.complete(req,a.lease,bytes),null)
  f.setVerify((r,b)=>{f.setCurrent({...scope,revisionDigest:h('stale')});return checker(r,b)})
  assert.equal(db.complete(req,a.lease,bytes),null)
  f.setCurrent(scope);f.setVerify(checker)
  assert.equal(db.complete(req,a.lease,new Uint8Array(262145)),null)
  const done=db.complete(req,a.lease,bytes);assert.ok(done)
  f.setVerify(()=>h('different verifier evidence'))
  assert.equal(db.verifyReplay(req,done!,bytes),false)
})
test('tampered receipt digest and unknown schema fail closed; no raw bytes or lease',t=>{
  const f=fixture(t);let db=new OwnerLocalDojoLedger(f.cfg());const a=db.claim(req);if(a.state!=='claimed')throw Error('claim')
  const receipt=db.complete(req,a.lease,bytes);assert.ok(receipt);db.close()
  const raw=new DatabaseSync(f.statePath);raw.prepare('UPDATE ledger_requests SET receipt_digest=?').run(h('tampered'));raw.close()
  db=new OwnerLocalDojoLedger(f.cfg());assert.equal(db.claim(req).state,'blocked');assert.equal(db.verifyReplay(req,receipt!,bytes),false);db.close()
  const raw2=new DatabaseSync(f.statePath);raw2.exec('PRAGMA user_version=123');raw2.close()
  assert.throws(()=>new OwnerLocalDojoLedger(f.cfg()),/Unknown state version/)
})
test('reject unsafe paths and production mode, no implicit file permission repair',t=>{
  const f=fixture(t);let db=new OwnerLocalDojoLedger(f.cfg());db.close()
  chmodSync(f.statePath,0o644);assert.throws(()=>new OwnerLocalDojoLedger(f.cfg()),/Private owner state file/)
  chmodSync(f.statePath,0o600)
  const p=join(f.dir,'link.sqlite');symlinkSync(f.statePath,p)
  assert.throws(()=>new OwnerLocalDojoLedger({...f.cfg(),statePath:p}),/Private owner state file/)
  chmodSync(f.dir,0o755);assert.throws(()=>new OwnerLocalDojoLedger(f.cfg()),/Private owner directory/);chmodSync(f.dir,0o700)
  const prior=process.env.NODE_ENV
  try {process.env.NODE_ENV='production';assert.throws(()=>new OwnerLocalDojoLedger(f.cfg()),/Offline qualification only/)}
  finally {if(prior===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=prior}
})

test('two actual independent processes contend for the same durable request',async t=>{
  const f=fixture(t); const initial=new OwnerLocalDojoLedger(f.cfg()); initial.close()
  const url=new URL('../src/server/ownerLocalDojoLedger.ts',import.meta.url).href
  const code=`
    import {OwnerLocalDojoLedger} from ${JSON.stringify(url)};
    const req=${JSON.stringify(req)},scope=req.scope,pair=${JSON.stringify(pair)};
    const db=new OwnerLocalDojoLedger({statePath:process.argv[1],pair,explicitLocalQualification:true,readCurrentScope:()=>scope,verifyOutput:()=>null});
    process.stdout.write(db.claim(req).state); db.close();
  `
  const run=()=>new Promise<string>((resolve,reject)=>{
    const child=spawn(process.execPath,['--experimental-strip-types','--input-type=module','-e',code,f.statePath],{stdio:['ignore','pipe','pipe']})
    let stdout='',stderr='';child.stdout.on('data',v=>stdout+=v);child.stderr.on('data',v=>stderr+=v)
    child.on('error',reject);child.on('close',status=>status===0?resolve(stdout):reject(Error(stderr)))
  })
  assert.deepEqual((await Promise.all([run(),run()])).sort(),['blocked','claimed'])
})
test('more than 400 distinct requests do not silently age out prior claims',t=>{
  const f=fixture(t);const db=new OwnerLocalDojoLedger(f.cfg());t.after(()=>db.close())
  const a=db.claim(req);assert.equal(a.state,'claimed')
  for(let i=0;i<401;i++){const next=db.claim({...req,requestId:h('extra '+i)});assert.equal(next.state,'claimed')}
  assert.deepEqual(db.claim(req),{state:'blocked',reason:'held',productionAuthorized:false})
})
