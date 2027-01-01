import assert from 'node:assert/strict'
import {createServer as http} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {createServer as viteServer} from 'vite'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const server=http(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname;if(p.startsWith('/api/')){res.statusCode=503;return res.end('{}')}try{const f=p==='/'||p==='/builder'?'dist/index.html':'dist'+p;const b=await readFile(resolve(f));res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'})[extname(f)]||'application/octet-stream');res.end(b)}catch{res.statusCode=404;res.end('not found')}})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox']})
try{
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await context.newPage(),writes=[],errors=[]
  page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(!['GET','HEAD'].includes(r.request().method()))writes.push(r.request().method()+' '+u.pathname);return r.continue()})
  await context.addInitScript(site=>{if(window!==top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'proj-composer-excerpt',name:'Fixture',versions:[{site,label:'Initial'}],current:0,messages:[],updatedAt:'fixture'}]));localStorage.setItem('ourstudio.guest.activeProject.v2','proj-composer-excerpt');localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({dismissed:true,completed:true,lastChapter:0}))},original)
  await page.goto(base+'/builder?project=proj-composer-excerpt');await page.locator('[data-studio-route-scene="settled"][data-studio-route-view="builder"]').waitFor()
  const frame=page.frameLocator('iframe[title$="website preview"]'),chat=page.getByRole('complementary',{name:'Studio chat'}),form=chat.locator('[data-builder-composer]'),input=form.locator('textarea')
  await frame.locator('[data-el="hero-img"]').waitFor();if(width<1024&&await page.getByRole('button',{name:'Collapse chat'}).isVisible())await page.getByRole('button',{name:'Collapse chat'}).click()
  await page.getByRole('button',{name:'Edit',exact:true}).last().click();await frame.locator('[data-el="section-hero"]').dispatchEvent('click')
  if(width<1024){
   // Hero selection opens the dock asynchronously. The same toggle changes
   // its accessible label while React publishes the selection.
   const open=page.locator('button[aria-controls="studio-chat-dock"][aria-expanded="false"]')
   await chat.waitFor({timeout:1500}).catch(()=>{})
   for(let attempt=0;attempt<12&&!await chat.isVisible();attempt++){
    if(await open.isVisible())await open.click({timeout:750}).catch(()=>{})
    await page.waitForTimeout(100)
   }
   await chat.waitFor()
  }
  await input.waitFor();await form.getByRole('button',{name:/^Remove Hero(?: section)? scope$/i}).waitFor()
  const tools=form.getByRole('button',{name:'Show element tools'});if(await tools.isVisible())await tools.click()
  await input.focus();await input.evaluate(e=>e.blur());await page.waitForFunction(()=>document.querySelector('[data-builder-composer]')?.dataset.composerExpanded==='false')
  const excerpt=form.locator('[data-composer-excerpt=true]'),full=await input.getAttribute('placeholder');assert.match(full,/^Restyle Hero(?: section)? colors, spacing, or layout…$/i)
  await excerpt.waitFor();assert.equal(await input.getAttribute('placeholder'),full);assert.equal(await excerpt.textContent(),full);assert.equal(await input.inputValue(),'')
  const geom=await excerpt.evaluate(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return {white:s.whiteSpace,overflow:s.overflow,textOverflow:s.textOverflow,width:r.width,height:r.height,scroll:e.scrollWidth,client:e.clientWidth}})
  assert.equal(geom.white,'nowrap');assert.equal(geom.textOverflow,'ellipsis');assert.equal(geom.height,20);assert(geom.scroll>geom.client,'fixture must overflow the collapsed width')
  assert(await form.getByRole('button',{name:/element tools/}).isVisible());assert(await form.getByRole('button',{name:'Send prompt'}).isDisabled());assert.equal(await form.getByRole('textbox',{name:/^Describe a change to Hero(?: section)?$/i}).count(),1)
  const same=await input.elementHandle();await input.click();await page.waitForFunction(()=>document.querySelector('[data-builder-composer]')?.dataset.composerExpanded==='true')
  assert.equal(await excerpt.count(),0);assert.equal(await input.getAttribute('placeholder'),full);assert(await input.evaluate((e,old)=>e===old,same));assert.notEqual(await input.evaluate(e=>getComputedStyle(e,'::placeholder').color),'rgba(0, 0, 0, 0)')
  const multiline='Keep the entire Hero layout and change only selected styling.\nPreserve all text, with 👩🏽‍💻 and a second line.'
  await input.fill(multiline);await input.evaluate(e=>e.blur());assert.equal(await input.inputValue(),multiline);assert.equal(await form.getAttribute('data-composer-expanded'),'true')
  await input.fill('');await input.evaluate(e=>e.blur());await excerpt.waitFor();assert.equal(await excerpt.textContent(),full);assert.equal(await input.inputValue(),'');assert.deepEqual(writes,[]);assert.deepEqual(errors,[])
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0].versions.length),1);console.log('PASS real Hero chip/tools, one-line excerpt, full focused placeholder and untouched multiline draft',width,geom);await context.close()
 }
 const vite=await viteServer({cacheDir:'.vite-excerpt',server:{host:'127.0.0.1',port:0,hmr:false}});await vite.listen()
 try{
  const origin='http://127.0.0.1:'+vite.httpServer.address().port,context=await browser.newContext({viewport:{width:1100,height:700},reducedMotion:'reduce'}),page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(u.pathname==='/excerpt-fixture')return r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><div id="root"></div><script type="module" src="/tests/composer-excerpt-fixture.tsx"></script>'});return r.continue()})
  await page.goto(origin+'/excerpt-fixture');const input=page.getByRole('textbox',{name:'Fixture draft'}),excerpt=page.locator('[data-composer-excerpt=true]');await excerpt.waitFor();const exact=await input.inputValue();assert(exact.includes('\n'));assert(await excerpt.evaluate(e=>e.scrollWidth>e.clientWidth));await input.focus();assert.equal(await excerpt.count(),0);assert.equal(await input.inputValue(),exact);await page.getByRole('button',{name:'Collapse draft'}).click();await excerpt.waitFor();assert.equal(await input.inputValue(),exact);await page.getByRole('button',{name:'Submit exact draft'}).click();assert.equal(await page.locator('[data-submitted]').textContent(),exact)
  const typed=page.locator('[data-home-placeholder=true]');await typed.waitFor();await page.waitForFunction(()=>document.querySelector('[data-home-placeholder] text')?.textContent?.endsWith('…'));assert(await typed.evaluate(e=>e.querySelector('text').getComputedTextLength()<=e.clientWidth+1));await page.getByRole('button',{name:'Widen typing area'}).click();await page.waitForFunction(()=>document.querySelector('[data-home-placeholder] text')?.textContent?.endsWith('detail that must never be clipped mid-letter.'));assert(await typed.evaluate(e=>e.querySelector('text').getComputedTextLength()<=e.clientWidth+1));assert.deepEqual(errors,[]);console.log('PASS shared exact collapsed draft submission and grapheme-safe animated suggestion ellipsis/resize')
 }finally{await vite.close()}
}finally{await browser.close();server.closeAllConnections?.();await new Promise(r=>server.close(r))}
