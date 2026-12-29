import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {createServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},configFile:false,plugins:[(await import('@vitejs/plugin-react')).default(),(await import('@tailwindcss/vite')).default()]})
await vite.listen();const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']})
const failures=[],screens=process.env.SCREENSHOT_DIR
if(screens)await mkdir(screens,{recursive:true})
try{
 for(const width of [1440,390,320]){
  const ctx=await browser.newContext({viewport:{width,height:width===1440?900:568},reducedMotion:'reduce'})
  await ctx.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort())
  const page=await ctx.newPage();page.setDefaultTimeout(12000);const errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto(origin+'/tests/account-pages-fixture.html')
  const trigger=page.getByRole('button',{name:'Account menu'});await trigger.click()
  await page.getByRole('menuitem',{name:'Profile',exact:true}).click()
  const dialog=page.getByRole('dialog',{name:'OurStudio account'});await dialog.getByRole('heading',{name:'Profile'}).waitFor();await page.waitForFunction(()=>document.querySelector('[aria-label="OurStudio account"]')?.dataset.studioRouteScene==='settled')
  const tabs=dialog.getByRole('tablist',{name:'Account pages'})
  const stops=await tabs.getByRole('tab').evaluateAll(els=>els.filter(e=>e.tabIndex===0).length)
  await tabs.getByRole('tab',{name:'Profile',exact:true}).focus();await page.keyboard.press('ArrowRight')
  const selected=await tabs.locator('[aria-selected="true"]').innerText()
  const focus=await page.evaluate(()=>document.activeElement?.textContent)
  const panel=await dialog.getByRole('tabpanel').count()
  if(stops!==1||selected!=='My sites'||focus!=='My sites'||panel!==1)failures.push({width,stops,selected,focus,panel})
  if(selected==='My sites'){
   await page.keyboard.press('End');assert.equal(await tabs.locator('[aria-selected="true"]').innerText(),'Security')
   await page.keyboard.press('Home');assert.equal(await tabs.locator('[aria-selected="true"]').innerText(),'Profile')
   await page.keyboard.press('ArrowLeft');assert.equal(await tabs.locator('[aria-selected="true"]').innerText(),'Security')
   await page.keyboard.press('ArrowRight');assert.equal(await tabs.locator('[aria-selected="true"]').innerText(),'Profile')
   assert.equal(await tabs.getByRole('tab',{name:'Profile'}).evaluate(e=>e===document.activeElement),true)
   assert.equal(await dialog.getByRole('tabpanel').getAttribute('aria-labelledby'),await tabs.getByRole('tab',{name:'Profile'}).getAttribute('id'))
  }
  if(screens)await page.screenshot({path:screens+'/account-keyboard-'+width+'.png'})
  await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert(await trigger.evaluate(e=>document.activeElement===e))
  await page.goto(origin+'/tests/account-pages-fixture.html?sites')
  const published=page.getByRole('link',{name:/Published example/});await published.waitFor()
  const dimensions=await published.locator('span.block').first().evaluate(e=>({client:e.clientWidth,scroll:e.scrollWidth,text:e.innerText}))
  if(dimensions.scroll>dimensions.client+1)failures.push({width,publishedTitle:dimensions})
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  if(screens){const controls=page.locator('[data-test-controls]');await controls.evaluate(e=>e.hidden=true);await page.screenshot({path:screens+'/my-sites-readable-'+width+'.png'})}
  assert.deepEqual(errors,[]);await ctx.close()
  console.log('Account tab and title metrics',width,{stops,selected,focus,panel,dimensions})
 }
}finally{await browser.close();await vite.close()}
assert.deepEqual(failures,[],'Account tab keyboard/focus/tabpanel and visible site-title checks')
