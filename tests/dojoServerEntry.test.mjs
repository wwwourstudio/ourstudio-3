import assert from 'node:assert/strict'
import { test } from 'node:test'
process.env.OURSTUDIO_AXIOM_PLAN_ONLY='0'
import express from 'express'
import { dojoStatus } from '../src/dojoCapabilities.ts'

test('actual production server entry serves the built app and Dojo status-only route on isolated loopback',async t=>{
  process.env.NODE_ENV='production'
  // Neither hypothetical environment flag may grant runtime or identity authority.
  process.env.OURSTUDIO_PRIVATE_DOJO_STAGING='1'
  process.env.OURSTUDIO_ENABLE_PRIVATE_DOJO='1'
  t.after(()=>{delete process.env.OURSTUDIO_PRIVATE_DOJO_STAGING;delete process.env.OURSTUDIO_ENABLE_PRIVATE_DOJO})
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
  const privateStatus=await fetch(base+'/api/private-dojo/status?projectId=proj-fixture',{headers:{Authorization:'Bearer synthetic-fixture'}})
  assert.equal(privateStatus.status,503);assert.equal((await privateStatus.json()).productionAuthorized,false)
  const privateExecute=await fetch(base+'/api/private-dojo/execute',{method:'POST',headers:{Authorization:'Bearer synthetic-fixture','Content-Type':'application/json'},body:'not even JSON'})
  assert.equal(privateExecute.status,503);assert.equal((await privateExecute.json()).productionAuthorized,false)
  const publish=await fetch(base+'/api/release/publish',{method:'POST',headers:{'Content-Type':'application/json'},body:'not even JSON'})
  assert.equal(publish.status,503)
  assert.equal((await publish.json()).status,'unavailable')
  const adminNoLogin=await fetch(base+'/api/admin/session')
  assert.equal(adminNoLogin.status,401)
  const adminDefault=await fetch(base+'/api/admin/graph',{headers:{Authorization:'Bearer synthetic-fixture'}})
  assert.equal(adminDefault.status,503);assert.deepEqual(await adminDefault.json(),{error:'Private administration unavailable.'})
  const adminChat=await fetch(base+'/api/admin/chat',{method:'POST',headers:{Authorization:'Bearer synthetic-fixture','Content-Type':'application/json'},body:'invalid JSON'})
  assert.equal(adminChat.status,503)

})
