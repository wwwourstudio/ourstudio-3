import assert from 'node:assert/strict'
import { test } from 'node:test'
process.env.OURSTUDIO_AXIOM_PLAN_ONLY='0'
import express from 'express'
import { dojoStatus } from '../src/dojoCapabilities.ts'

test('actual production server entry serves the built app and Dojo status-only route on isolated loopback',async t=>{
  process.env.NODE_ENV='production'
  // Test-only adapter for all-interface production bind; never start a public listener.
  const saved=express.application.listen
  let resolveReady
  const ready=new Promise(resolve=>{resolveReady=resolve})
  let server
  express.application.listen=function(_port,_host,cb){
    server=saved.call(this,0,'127.0.0.1',()=>{if(cb)cb();resolveReady()})
    return server
  }
  t.after(async()=>{express.application.listen=saved;if(server)await new Promise(resolve=>server.close(resolve))})
  await import('../server.ts')
  await ready
  const base='http://127.0.0.1:'+server.address().port
  const index=await fetch(base+'/')
  assert.equal(index.status,200)
  assert.match(await index.text(),/<div id="root">/)
  const status=await fetch(base+'/api/ai/status')
  assert.equal(status.status,200);assert.deepEqual(await status.json(),dojoStatus())
  const plan=await fetch(base+'/api/ai/plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fixture:'original'})})
  assert.equal(plan.status,503)
  assert.equal((await plan.json()).execution,'none')
  const publish=await fetch(base+'/api/release/publish',{method:'POST',headers:{'Content-Type':'application/json'},body:'not even JSON'})
  assert.equal(publish.status,503)
  assert.equal((await publish.json()).status,'unavailable')
})
