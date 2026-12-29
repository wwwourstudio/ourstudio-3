import test from 'node:test'
import assert from 'node:assert/strict'
import {LOCAL_MATRIX_LIMITS,LOCAL_MATRIX_POLICY,planLocalMatrixGraph,withLocalMatrixLease} from '../src/localMatrixPolicy'

test('versioned local Matrix reports actual bounded topology and input bytes, not predicted speed',()=>{
 const nodes=[{id:'brand',deps:[]},{id:'identity',deps:[]},{id:'header',deps:['brand','identity']},{id:'site',deps:['header']}]
 const p=planLocalMatrixGraph(nodes,8,1024)
 assert.deepEqual(p,{policy:LOCAL_MATRIX_POLICY,device:'local-cpu',concurrency:1,budget:8,checks:['brand','identity','header','site'],workUnitsUpperBound:4,criticalPathUnits:3,inputBytes:1024,maxInputBytes:131072,deadlineMs:15000})
 assert.throws(()=>planLocalMatrixGraph(nodes,3,0),/node budget/)
 assert.throws(()=>planLocalMatrixGraph(nodes,9,0),/node budget/)
 assert.throws(()=>planLocalMatrixGraph(nodes,8,LOCAL_MATRIX_LIMITS.inputBytes+1),/input budget/)
 assert.throws(()=>planLocalMatrixGraph(nodes,8,-1),/input budget/)
 assert.throws(()=>planLocalMatrixGraph([{id:'a',deps:['a']}],8,0),/dependency order/)
 assert.throws(()=>planLocalMatrixGraph([{id:'a',deps:[]},{id:'b',deps:['a','a']}],8,0),/dependency order/)
 assert.throws(()=>planLocalMatrixGraph([{id:'a',deps:[]},{id:'a',deps:[]}],8,0),/dependency order/)
})
test('single-tab lease refuses overlapping jobs, releases on success and error',async()=>{
 let release!:()=>void,entered!:()=>void
 const held=new Promise<void>(r=>release=r),ready=new Promise<void>(r=>entered=r)
 const first=withLocalMatrixLease(async scope=>{assert.ok(scope==='tab-only'||scope==='same-origin');entered();await held;return 'done'})
 await ready
 let ran=false
 await assert.rejects(withLocalMatrixLease(async()=>{ran=true}),/compute is busy/)
 assert.equal(ran,false)
 release();assert.equal(await first,'done')
 await assert.rejects(withLocalMatrixLease(async()=>{throw Error('synthetic failure')}),/synthetic failure/)
 assert.equal(await withLocalMatrixLease(async()=>42),42)
})
