import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import express from 'express'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const vite=await createServer({server:{host:'127.0.0.1',port:0},configFile:false,cacheDir:'.vite-brand-install-fixture',plugins:[(await import('@vitejs/plugin-react')).default(),(await import('@tailwindcss/vite')).default()]})
await vite.listen();const ui='http://127.0.0.1:'+vite.httpServer.address().port
// Serve the built public bundle with the same Express static middleware as
// production. Keep the independent Vite account fixture in development mode.
const app=express();app.use(express.static('dist'))
let server;await new Promise(resolve=>{server=app.listen(0,'127.0.0.1',resolve)})
const origin='http://127.0.0.1:'+server.address().port
const expected=await readFile(new URL('../public/OurStudio.icns',import.meta.url))
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']})
try{
 const r=await fetch(origin+'/OurStudio.icns');assert.equal(r.status,200);assert.match(r.headers.get('content-type')??'',/image\/x-icns|application\/octet-stream/);assert.deepEqual(Buffer.from(await r.arrayBuffer()),expected)
 console.log('ICNS served',r.headers.get('content-type'),'sha256',createHash('sha256').update(expected).digest('hex'))
 for(const [file,type,size] of [['favicon.svg','image/svg+xml',null],['favicon.png','image/png',96],['apple-touch-icon.png','image/png',180],['app-icon-192.png','image/png',192],['app-icon-512.png','image/png',512]]){
   const res=await fetch(origin+'/'+file);assert.equal(res.status,200);assert.equal((res.headers.get('content-type')??'').split(';')[0],type);const bytes=Buffer.from(await res.arrayBuffer());if(size){assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size)}
 }
 const manifest=await fetch(origin+'/manifest.webmanifest').then(r=>r.json());assert.equal(manifest.display,'standalone');assert.equal(manifest.icons.length,2)
 for(const [label,platform,ua,touch,width,shouldSee] of [
  ['Mac Chrome fallback','MacIntel','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130 Safari/537.36',0,1440,true],
  ['Mac prompt fixture','MacIntel','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130 Safari/537.36',0,1440,true],
  ['Mac Safari fallback','MacIntel','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.5 Safari/605.1.15',0,1440,true],
  ['Mac standalone','MacIntel','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130 Safari/537.36',0,1440,false],
  ['desktop Windows','Win32','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36',0,1440,false],
  ['desktop-like iPad','MacIntel','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15',5,768,false],
  ['mobile iPhone','iPhone','Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',5,390,false],
 ]){
  const context=await browser.newContext({viewport:{width,height:720},userAgent:ua,acceptDownloads:true,reducedMotion:'reduce'})
  await context.route('**/*',route=>[origin,ui].includes(new URL(route.request().url()).origin)?route.continue():route.abort())
  await context.addInitScript(({platform,touch,label})=>{Object.defineProperty(navigator,'platform',{get:()=>platform});Object.defineProperty(navigator,'maxTouchPoints',{get:()=>touch});Object.defineProperty(navigator,'userAgentData',{get:()=>undefined})
    window.__promptCalls=0
    if(label==='Mac standalone'){const native=window.matchMedia;window.matchMedia=function(q){if(q==='(display-mode: standalone)')return {matches:true,media:q,addEventListener(){},removeEventListener(){}};return native.call(window,q)}}
  },{platform,touch,label})
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto(ui+'/tests/account-pages-fixture.html')
  const trigger=page.getByRole('button',{name:'Account menu'});await trigger.waitFor();await trigger.click()
  const menu=page.getByRole('menu',{name:'Account settings'});await menu.waitFor()
  const icon=menu.getByRole('menuitem',{name:'Install OurStudio'})
  assert.equal(await icon.count(),shouldSee?1:0)
  if(shouldSee){
   await menu.getByRole('menuitem',{name:'Sign out'}).focus();await page.keyboard.press('ArrowUp');assert(await icon.evaluate(e=>document.activeElement===e))
   if(label==='Mac prompt fixture'){
    const prevented=await page.evaluate(()=>{const event=new Event('beforeinstallprompt',{cancelable:true});event.prompt=()=>{window.__promptCalls++;return Promise.resolve({outcome:'accepted'})};window.dispatchEvent(event);return event.defaultPrevented})
    assert.equal(prevented,true);assert.equal(await page.evaluate(()=>window.__promptCalls),0)
    await page.keyboard.press('Enter')
    await menu.getByRole('status').filter({hasText:'Finish the installation'}).waitFor()
    assert.equal(await page.evaluate(()=>window.__promptCalls),1)
    assert.equal(await icon.count(),1,'accepted is not proof of installed')
    await icon.click();await menu.getByRole('status').filter({hasText:'Install page as app'}).waitFor()
    assert.equal(await page.evaluate(()=>window.__promptCalls),1,'prompt is consumed exactly once')
    await page.evaluate(()=>window.dispatchEvent(new Event('appinstalled')))
    await icon.waitFor({state:'hidden'})
   }else{
    await page.keyboard.press('Enter')
    const text=label.includes('Safari')?'Share → Add to Dock':'Install page as app'
    await menu.getByRole('status').filter({hasText:text}).waitFor()
    assert.equal(await page.evaluate(()=>window.__promptCalls),0)
    if(process.env.SCREENSHOT_DIR&&label==='Mac Safari fallback')await page.screenshot({path:process.env.SCREENSHOT_DIR+'/mac-install-menu.png'})
   }
   await page.keyboard.press('Escape');assert(await trigger.evaluate(e=>document.activeElement===e))
  }
  await page.goto(origin);const guest=page.getByRole('button',{name:'Sign in',exact:true});await guest.waitFor()
  await page.getByRole('status',{name:'Loading OurStudio'}).waitFor({state:'hidden'})
  assert.equal(await page.getByRole('menuitem',{name:'Install OurStudio'}).count(),0)
  assert.equal(await page.locator('link[rel=icon][type="image/svg+xml"]').getAttribute('href'),'/favicon.svg')
  assert.equal(await page.locator('link[rel=apple-touch-icon]').getAttribute('href'),'/apple-touch-icon.png')
  if(label==='Mac Chrome fallback'){
    // Actual compiled page, secure loopback, browser-native manifest/installability
    // diagnostics. Headless cannot observe the omnibox chrome or install a Mac app.
    assert.equal(await page.evaluate(()=>isSecureContext),true)
    const cdp=await context.newCDPSession(page)
    const manifest=await cdp.send('Page.getAppManifest')
    assert.equal(manifest.url,origin+'/manifest.webmanifest')
    assert.deepEqual(manifest.errors,[])
    assert.equal(manifest.parsed.scope,origin+'/')
    const installability=await cdp.send('Page.getInstallabilityErrors')
    assert.deepEqual(installability.installabilityErrors,[])
    console.log('PASS Chromium native manifest and installability diagnostics; omnibox UI not observable headless')
    await cdp.detach()
  }
  assert.deepEqual(errors,[]);await context.close();console.log('PASS',label,'account-gated web app installation, guest unaffected')
 }
}finally{await browser.close();await vite.close();await new Promise(r=>server.close(r))}
