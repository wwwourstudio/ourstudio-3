import test from 'node:test'
import assert from 'node:assert/strict'
import {scopedOwnerCiGrantCache} from '../src/server/ownerCiGrantCache'
import {ownerCiTerminal,pollOwnerCiRun,OWNER_CI_POLL_LIMITS} from '../src/ownerCiPolling'
type Run={state:'queued'|'running'|'checks-passed'|'checks-failed'|'candidate-branch-verified';candidateBranch?:true}
const queued={state:'queued',candidateBranch:true} as const
test('exact authority read grants are single-flight, memory-only bounded, and every write refreshes',async()=>{
 let clock=0,mints=0;const mint=async()=>({token:'fixture-'+ ++mints,expiresAt:clock+3600000}),provider=scopedOwnerCiGrantCache(mint,()=>clock)
 const rows=await Promise.all([provider(),provider(),provider()]);assert.equal(mints,1);assert(rows.every(r=>r?.token==='fixture-1'))
 clock=44000;assert.equal((await provider())?.token,'fixture-1')
 clock=45000;assert.equal((await provider())?.token,'fixture-2')
 assert.equal((await provider('write'))?.token,'fixture-3');assert.equal((await provider('write'))?.token,'fixture-4');assert.equal((await provider())?.token,'fixture-4')
 provider.invalidate('fixture-3');assert.equal((await provider())?.token,'fixture-4')
 provider.invalidate('fixture-4');assert.equal((await provider())?.token,'fixture-5')
 const other=scopedOwnerCiGrantCache(mint,()=>clock);assert.equal((await other())?.token,'fixture-6')
})
test('short remaining lifetime, denied refresh, and racing invalidation never return expired/stale grant',async()=>{
 let clock=0;const near=scopedOwnerCiGrantCache(async()=>({token:'short',expiresAt:14999}),()=>clock)
 assert.equal(await near(),null);assert.equal(await near('write'),null)
 let resolve!: (g:{token:string;expiresAt:number})=>void
 const race=scopedOwnerCiGrantCache(()=>new Promise(r=>resolve=r),()=>clock),pending=race()
 await Promise.resolve();race.invalidate();resolve({token:'revoked',expiresAt:50000});assert.equal(await pending,null)
 let pass=true;const fail=scopedOwnerCiGrantCache(async()=>pass?{token:'valid',expiresAt:100000}:null,()=>clock);assert.equal((await fail())?.token,'valid');pass=false;assert.equal(await fail('write'),null);assert.equal(await fail(),null)
})
test('foreground backoff has hard elapsed bound and stops after verified terminal',async()=>{
 let clock=0;const delays:number[]=[],states:string[]=[];const signal=new AbortController().signal
 const result=await pollOwnerCiRun<Run>(queued,{signal,isCurrent:()=>true,now:()=>clock,sleep:async ms=>{delays.push(ms);clock+=ms},read:async()=>({state:'running',candidateBranch:true}),onUpdate:r=>states.push(r.state)})
 assert.equal(result.reason,'deadline');assert.equal(result.reads,7);assert.equal(clock,90000);assert.deepEqual(delays,[3000,6000,12000,15000,15000,15000,15000,9000]);assert.equal(states.length,8)
 clock=0;let reads=0
 const done=await pollOwnerCiRun<Run>(queued,{signal,isCurrent:()=>true,now:()=>clock,sleep:async ms=>{clock+=ms},read:async()=>{reads++;return {state:'candidate-branch-verified',candidateBranch:true}},onUpdate:()=>{}})
 assert.equal(done.reason,'terminal');assert.equal(reads,1);assert.equal(ownerCiTerminal({state:'checks-passed'}),true);assert.equal(ownerCiTerminal({state:'checks-passed',candidateBranch:true}),false)
})
test('deadline covers network time; cancellation and owner/foreground change prevent work; repeated unavailable stops',async()=>{
 let clock=0,reads=0,current=true;const c=new AbortController()
 const result=await pollOwnerCiRun<Run>(queued,{signal:c.signal,isCurrent:()=>current,now:()=>clock,sleep:async ms=>{clock+=ms;current=false},read:async()=>{reads++;return null},onUpdate:()=>{}})
 assert.equal(result.reason,'stopped');assert.equal(reads,0)
 current=true;clock=0
 const unavailable=await pollOwnerCiRun<Run>(queued,{signal:c.signal,isCurrent:()=>current,now:()=>clock,sleep:async ms=>{clock+=ms},read:async()=>{reads++;return null},onUpdate:()=>{}})
 assert.equal(unavailable.reason,'unavailable');assert.equal(unavailable.reads,2)
 clock=0;const delayed=await pollOwnerCiRun<Run>(queued,{signal:c.signal,isCurrent:()=>true,now:()=>clock,sleep:async ms=>{clock+=ms},read:async()=>{clock+=OWNER_CI_POLL_LIMITS.maxElapsedMs;return {state:'candidate-branch-verified',candidateBranch:true}},onUpdate:()=>{}})
 assert.equal(delayed.reason,'deadline');assert.equal(delayed.run.state,'queued');assert.equal(delayed.reads,1)
 const realDeadline=await pollOwnerCiRun<Run>(queued,{signal:c.signal,isCurrent:()=>true,deadlineMs:15,sleep:async()=>{},read:async(_r,signal)=>new Promise(resolve=>signal.addEventListener('abort',()=>resolve(null),{once:true})),onUpdate:()=>{}})
 assert.equal(realDeadline.reason,'deadline');assert.equal(realDeadline.reads,1)
})
test('same 90 second waiting window uses 10 warm-cache or 13 cold-cache simulated GitHub requests, not 120',async()=>{
 for(const warm of [true,false]){
  let clock=0,apiCalls=0,minted=0
  const grant=scopedOwnerCiGrantCache(async()=>{apiCalls+=3;return {token:'fixture-'+ ++minted,expiresAt:clock+3600000}},()=>clock)
  if(warm){await grant('write');apiCalls=0}
  const result=await pollOwnerCiRun<Run>(queued,{signal:new AbortController().signal,isCurrent:()=>true,now:()=>clock,sleep:async ms=>{clock+=ms},read:async()=>{assert(await grant('read'));apiCalls++;return {state:'running',candidateBranch:true}},onUpdate:()=>{}})
  assert.equal(result.reads,7);assert.equal(apiCalls,warm?10:13);assert.equal(result.reason,'deadline')
 }
})
test('a read arriving during a fresh write mint may share it, but a second write never uses it',async()=>{
 let resolve!:(g:{token:string;expiresAt:number})=>void,mints=0
 const cache=scopedOwnerCiGrantCache(()=>{mints++;return new Promise(r=>resolve=r)},()=>0),write=cache('write'),read=cache()
 await Promise.resolve();assert.equal(mints,1);resolve({token:'fresh',expiresAt:60000});assert.equal((await write)?.token,'fresh');assert.equal((await read)?.token,'fresh')
 const next=cache('write');await Promise.resolve();assert.equal(mints,2);resolve({token:'new',expiresAt:60000});assert.equal((await next)?.token,'new')
})
test('hard deadline still returns if token lookup never resolves or ignores abort; late result cannot render',async()=>{
 const updates:Run[]=[]
 const result=await pollOwnerCiRun<Run>(queued,{signal:new AbortController().signal,isCurrent:()=>true,deadlineMs:25,sleep:async()=>{},read:async()=>new Promise(()=>{}),onUpdate:r=>updates.push(r)})
 assert.equal(result.reason,'deadline');assert.equal(result.reads,1);assert.deepEqual(updates,[queued])
})
