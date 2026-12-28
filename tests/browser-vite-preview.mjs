import assert from 'node:assert/strict'
import http from 'node:http'
const { chromium }=await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const production=process.argv.includes('--production')
const baseline=process.argv.includes('--baseline')
process.env.NODE_ENV=production?'production':'development'
process.env.PORT='3000'
// Actual entrypoint with test-only HTTP bind substitution; never expose a new public listener.
const saved=http.Server.prototype.listen
let server,resolveReady
const ready=new Promise(resolve=>resolveReady=resolve)
http.Server.prototype.listen=function(port,host,callback){
  if(port===3000&&host==='0.0.0.0'){
    server=this
    return saved.call(this,0,'127.0.0.1',()=>{callback?.();resolveReady()})
  }
  return saved.apply(this,arguments)
}
let browser
try{
  await import('../server.ts')
  await ready
  const base='http://127.0.0.1:'+server.address().port
  const html=await (await fetch(base+'/')).text()
  assert.match(html,/<div id="root">/)
  if(!production){
    assert.match(html,/@vite\/client/)
    const client=await (await fetch(base+'/@vite/client')).text()
    const port=client.match(/const hmrPort = ([^;]+);/)?.[1]
    console.log('Vite client port:',port)
    assert.equal(port,baseline?'24678':'null')
  }else assert.doesNotMatch(html,/@vite\/client/)
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
  const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort())
  const page=await context.newPage()
  const sockets=[],socketErrors=[],errors=[],logs=[]
  page.on('websocket',socket=>{const url=new URL(socket.url());sockets.push(url.origin);socket.on('socketerror',error=>socketErrors.push(String(error)));socket.on('framereceived',frame=>{if(typeof frame.payload==='string'&&frame.payload.includes('"type":"connected"'))logs.push('connected frame')})})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',msg=>{if(msg.text().includes('[vite]'))logs.push(msg.text())})
  await page.goto(base)
  await page.getByRole('textbox',{name:'What would you like to build?'}).waitFor({timeout:20000})
  if(!production&&!baseline)await page.waitForFunction(()=>Boolean(document.querySelector('#studio-first-prompt')))
  // A connection log can arrive before or just after the homepage; bounded poll only.
  if(!production&&!baseline)for(let attempt=0;attempt<30&&!logs.includes('connected frame');attempt++)await new Promise(resolve=>setTimeout(resolve,100))
  const status=await (await fetch(base+'/api/ai/status')).json()
  assert.equal(status.execution,'none')
  if(production){assert.deepEqual(sockets,[]);assert.deepEqual(errors,[])}
  else if(baseline){assert(sockets.some(origin=>new URL(origin).port==='24678'))}
  else{
    assert.deepEqual(sockets,[base.replace('http:','ws:')])
    assert(logs.includes('connected frame'),'missing Vite websocket connected frame')
    assert.deepEqual(socketErrors,[])
    assert.deepEqual(errors,[])
    assert(!logs.some(text=>text.includes('failed to connect to websocket')))
  }
  console.log('PASS',production?'production':baseline?'baseline separate-port dev':'same-origin dev',JSON.stringify({sockets,errors,socketErrors,connected:logs.includes('connected frame')}))
}finally{
  http.Server.prototype.listen=saved
  if(browser)await browser.close()
  if(server)await new Promise(resolve=>server.close(resolve))
  // Vite's private watcher owns timers in dev mode; this process is isolated.
  process.exitCode=process.exitCode||0
  if(!production)setTimeout(()=>process.exit(process.exitCode),100).unref()
}
