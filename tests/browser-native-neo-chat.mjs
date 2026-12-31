import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {createNativeNeoLeaf} from '../src/server/nativeNeoLeaf.ts'
import {localNativeNeoApp,NATIVE_NEO_LOCAL_PORT} from '../src/server/localNativeNeo.ts'
if(!process.env.NATIVE_NEO_TEST_EXECUTABLE||!process.env.NATIVE_NEO_TEST_SHA)throw Error('Exact locally qualified native leaf required.')
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const compiled=await build({entryPoints:['src/nativeNeoChat.ts'],bundle:true,format:'iife',globalName:'NativeNeo',write:false})
const revision='a'.repeat(40),requests=[];let authenticates=0
const authority={mode:'runtime',dedicatedAdminUid:'fixture-owner',readPlatformEvidence:async()=>[],nativeNeo:{leaf:createNativeNeoLeaf({executable:process.env.NATIVE_NEO_TEST_EXECUTABLE,sha256:process.env.NATIVE_NEO_TEST_SHA}),revision},async authenticate(token){authenticates++;return token==='fixture-owner-token'?{uid:'fixture-owner',verified:true,platformAdmin:true}:null}}
const server=localNativeNeoApp(authority).listen(NATIVE_NEO_LOCAL_PORT,'127.0.0.1');await new Promise((r,j)=>{server.once('listening',r);server.once('error',j)})
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
try{
 const ctx=await browser.newContext(),page=await ctx.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')console.log('browser:',m.text())})
 page.on('request',r=>{if(r.url().startsWith('http://127.0.0.1:8797/'))requests.push(r.method()+' '+new URL(r.url()).pathname)})
 const origin='https://ourstudio.world'
 // The isolated fixture's synthetic browser models an explicit local-network
 // permission grant. Never do this in a user's real browser.
 const session=await browser.newBrowserCDPSession(),contexts=await session.send('Target.getBrowserContexts')
 if(contexts.browserContextIds.length!==1)throw Error('Expected sole disposable test browser context.')
 await session.send('Browser.setPermission',{permission:{name:'loopback-network'},setting:'denied',origin,browserContextId:contexts.browserContextIds[0]})
 await page.route(origin+'/**',r=>r.fulfill({contentType:'text/html',body:'<html><button id="run">Run native GPU teacher</button><pre id="out"></pre><script>'+compiled.outputFiles[0].text+'\n document.querySelector("#run").addEventListener("click",async()=>{let out=document.querySelector("#out"); try {const command=NativeNeo.nativeNeoTeacherIntent("Native GPU teacher: .1, .2, .3, .4, .5, .6");const result=await NativeNeo.runNativeNeoTeacher(command.state,{getToken:async()=>"fixture-owner-token",isCurrent:()=>true,signal:new AbortController().signal});out.textContent=JSON.stringify(result)}catch(e){out.textContent="ERROR "+e.message} });</script></html>'}))
 await page.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===origin?r.fallback():u.origin==='http://127.0.0.1:8797'?r.continue():r.abort()})
 await page.goto(origin+'/native-neo-fixture')
 assert.equal(requests.length,0,'no GPU runs before operator click')
 await page.getByRole('button',{name:'Run native GPU teacher'}).click()
 await page.locator('#out').filter({hasText:/ERROR/}).waitFor({timeout:45000})
 assert.match(await page.locator('#out').textContent(),/Local GPU connection unavailable/)
 assert.equal(authenticates,0,'permission denied before server or GPU work')
 await session.send('Browser.setPermission',{permission:{name:'loopback-network'},setting:'granted',origin,browserContextId:contexts.browserContextIds[0]})
 requests.length=0;await page.locator('#out').evaluate(e=>e.textContent='')
 await page.getByRole('button',{name:'Run native GPU teacher'}).click()
 await page.locator('#out').filter({hasText:/ERROR|receiptSha256/}).waitFor({timeout:45000})
 const raw=await page.locator('#out').textContent();console.log('browser receipt:',raw)
 assert(!raw.startsWith('ERROR'),raw)
 const result=JSON.parse(raw);assert.equal(result.subject,'Nat');assert.equal(result.dispatches,7);assert(/^[a-f0-9]{64}$/.test(result.receiptSha256));assert.equal(errors.length,0);assert.deepEqual(requests.filter(r=>!r.startsWith('OPTIONS')),['GET /api/admin/native-neo/teacher/status','POST /api/admin/native-neo/teacher'])
 console.log('actual Mac Chrome foreground click through separate local native Neo route: 7 Metal dispatches, checked proposal receipt, no external or source network request')
}finally{await browser.close();await new Promise(r=>server.close(r))}
