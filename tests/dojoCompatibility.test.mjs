import assert from 'node:assert/strict'
import { test } from 'node:test'
process.env.OURSTUDIO_AXIOM_PLAN_ONLY='0'
import express from 'express'
import { aiRouter } from '../src/server/aiRoutes.ts'
import { DOJO_OPERATIONS, dojoStatus, readDojoStatus } from '../src/dojoCapabilities.ts'
import { requestDojoOperation } from '../src/dojoClient.ts'

test('all four capability families are explicitly unavailable', () => {
  const status = dojoStatus()
  assert.deepEqual(status.capabilities.map(x => x.id), ['chat','site-builder','photo','video'])
  assert.equal(status.runtime,'unavailable')
  assert.equal(status.productionAuthorized,false)
  assert.equal(status.execution,'none')
  assert.equal(status.capabilities.flatMap(x => x.operations).length,11)
})
test('status reader rejects false claims of qualification and unknown protocol', () => {
  assert.deepEqual(readDojoStatus(dojoStatus()),dojoStatus())
  assert.equal(readDojoStatus({...dojoStatus(),runtime:'qualified'}),null)
  assert.equal(readDojoStatus({...dojoStatus(),productionAuthorized:true}),null)
  assert.equal(readDojoStatus({...dojoStatus(),protocol:'other'}),null)
  assert.equal(readDojoStatus({...dojoStatus(),axiomSourcePin:'different'}),null)
  let x=dojoStatus(); x.capabilities[0].operations=[]; assert.equal(readDojoStatus(x),null)
})
test('real Express mount returns status and denies every operation before JSON body parsing', async t => {
  const app=express()
  app.use('/api/ai',aiRouter)
  let parsed=0
  app.use('/api',express.json(),(_req,_res,next)=>{parsed++;next()})
  app.use('/api/*',(_req,res)=>res.status(404).json({error:'missing'}))
  const server=app.listen(0,'127.0.0.1')
  await new Promise(resolve=>server.once('listening',resolve))
  t.after(()=>new Promise(resolve=>server.close(resolve)))
  const base='http://127.0.0.1:'+server.address().port+'/api/ai'
  const status=await fetch(base+'/status')
  assert.equal(status.status,200); assert.deepEqual(await status.json(),dojoStatus())
  for (const [op,family] of Object.entries(DOJO_OPERATIONS)) {
    const result=await fetch(base+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sample:'fixture'})})
    assert.equal(result.status,503,op)
    const body=await result.json()
    assert.equal(body.capability,family); assert.equal(body.operation,op)
    assert.equal(body.execution,'none'); assert.equal(body.productionAuthorized,false)
  }
  assert.equal(parsed,0)
  assert.equal((await fetch(base+'/unregistered',{method:'POST'})).status,404)
})
test('browser requests status only, never submit a generation payload', async t => {
  const original=globalThis.fetch
  let calls=[]
  globalThis.fetch=async (url,init)=>{
    calls.push({url,method:init?.method,body:init?.body})
    return new Response(JSON.stringify(dojoStatus()),{status:200})
  }
  t.after(()=>{globalThis.fetch=original})
  for (const op of Object.keys(DOJO_OPERATIONS)) {
    const res=await requestDojoOperation('/api/ai'+op)
    assert.equal(res.status,503); assert.equal((await res.json()).status,'unavailable')
  }
  assert.equal(calls.length,11)
  assert(calls.every(c=>c.url==='/api/ai/status'&&c.method==='GET'&&c.body===undefined))
})
test('legacy or misleading status is unavailable and cannot trigger a POST', async t => {
  const original=globalThis.fetch
  const calls=[]
  globalThis.fetch=async (url,init)=>{
    calls.push({url,method:init?.method})
    return new Response(JSON.stringify({...dojoStatus(),runtime:'qualified',productionAuthorized:true}),{status:200})
  }
  t.after(()=>{globalThis.fetch=original})
  assert.equal((await requestDojoOperation('/api/ai/edit')).status,503)
  assert.deepEqual(calls,[{url:'/api/ai/status',method:'GET'}])
  await assert.rejects(requestDojoOperation('/api/ai/unknown'),/Unknown/)
  const c=new AbortController();c.abort()
  await assert.rejects(requestDojoOperation('/api/ai/edit',c.signal),{name:'AbortError'})
  assert.equal(calls.length,1)
})
