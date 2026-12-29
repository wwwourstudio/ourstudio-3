import assert from 'node:assert/strict'
import {createServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await vite.listen()
const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
try{
 const ctx=await browser.newContext()
 const external=[]
 await ctx.route('**/*',r=>{
  if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort()}
  return r.continue()
 })
 async function open(){
  const page=await ctx.newPage()
  await page.goto(origin+'/src/localMatrixPolicy.ts')
  await page.evaluate(async()=>{window.matrix=await import('/src/localMatrixPolicy.ts');assertLock()
    function assertLock(){if(!navigator.locks)throw Error('Browser Web Locks unavailable')}
  })
  return page
 }
 const a=await open(),b=await open()
 async function hold(page){
  await page.evaluate(()=>{
   window.leaseDone=window.matrix.withLocalMatrixLease(async scope=>{
    window.scope=scope
    await new Promise(resolve=>{window.release=resolve})
    return 'completed'
   })
  })
  await page.waitForFunction(()=>typeof window.release==='function')
  assert.equal(await page.evaluate(()=>window.scope),'same-origin')
 }
 async function rejectOverlap(page){
  const result=await page.evaluate(async()=>{
   let ran=false
   try{await window.matrix.withLocalMatrixLease(async()=>{ran=true});return {ran,accepted:true}}
   catch(e){return {ran,accepted:false,reason:String(e.message)}}
  })
  assert.equal(result.accepted,false);assert.equal(result.ran,false);assert.match(result.reason,/Local compute is busy/)
 }
 await hold(a);await rejectOverlap(a);await rejectOverlap(b)
 await a.evaluate(()=>window.release())
 assert.equal(await a.evaluate(()=>window.leaseDone),'completed')
 assert.equal(await b.evaluate(()=>window.matrix.withLocalMatrixLease(async scope=>scope)),'same-origin')
 await assert.rejects(b.evaluate(()=>window.matrix.withLocalMatrixLease(async()=>{throw Error('synthetic failure')})),/synthetic failure/)
 assert.equal(await a.evaluate(()=>window.matrix.withLocalMatrixLease(async scope=>scope)),'same-origin')
 // A crashed/closed tab must not permanently consume the local capacity.
 await a.evaluate(()=>{window.release=undefined})
 await hold(a);await rejectOverlap(b);await a.close()
 await b.waitForFunction(async()=>{try{return await window.matrix.withLocalMatrixLease(async scope=>scope==='same-origin')}catch{return false}})
 assert.deepEqual(external,[])
 console.log('PASS actual Chromium: exclusive local Matrix lease across two same-origin tabs; refuses overlap, releases on success/error/close; no external requests')
 await ctx.close()
}finally{await browser.close();await vite.close()}
