import test from 'node:test'
import assert from 'node:assert/strict'
import {startReview,reviewed,requested,received,readback,blocked,fraction} from '../src/releaseProgress'
const c={compiled:true,responsive:true,signedIn:true,reason:''}
test('observed release stages cannot skip readback; only exact verified fixture may succeed',()=>{
 const start=startReview(c);assert.equal(fraction(start),.5)
 const stopped=reviewed(start,c,false,'unavailable');assert.equal(stopped.phase,'blocked');assert.equal(requested(stopped),stopped)
 const ready=reviewed(start,c,true,'');assert.equal(fraction(ready),4/6)
 const pending=requested(ready)
 assert.equal(readback(pending,'http://localhost/?preview=demo','http://localhost'),pending)
 const receipt=received(pending);assert.equal(fraction(receipt),5/6)
 assert.equal(readback(receipt,'https://elsewhere.invalid/?preview=demo','http://localhost').phase,'blocked')
 assert.equal(readback(receipt,'http://localhost/?preview=demo','http://localhost').phase,'blocked')
 const done=readback(receipt,'https://synthetic-site.web.app/','http://localhost')
 assert.equal(done.phase,'confirmed');assert.equal(fraction(done),1);assert.equal(blocked(done,'late callback'),done)
})
test('configured authority cannot substitute for owner or compiler checks',()=>{
 for(const checks of [{...c,compiled:false},{...c,responsive:false},{...c,signedIn:false}])assert.equal(reviewed(startReview(checks),checks,true,'').phase,'blocked')
})
