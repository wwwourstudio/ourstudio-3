import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import express from 'express'
import {createServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const app=express(),server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r))
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:{server}},appType:'spa',esbuild:{jsx:'automatic'}})
app.use(vite.middlewares);const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
 for(const width of [1440,390,320]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[],posts=[]
  page.on('pageerror',e=>errors.push(e.message));await ctx.route('**/*',r=>{if(new URL(r.request().url()).origin!==base)return r.abort();if(r.request().method()==='POST')posts.push(r.request().url());return r.continue()})
  await page.goto(base+'/tests/cloud-sync-map-fixture.html')
  const retry=page.getByRole('button',{name:'Retry cloud sync',exact:true});await retry.waitFor()
  const card=page.locator('[data-dep-card="leaf-account-session"]')
  await card.getByRole('button',{name:'Review sync',exact:true}).click()
  await page.getByRole('status').getByText(/Retries 0/).waitFor()
  assert(await retry.isVisible());assert.equal(await page.getByRole('button',{name:'Check local repair',exact:true}).count(),0)
  if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.SCREENSHOT_DIR+'/cloud-map-'+width+'.png'})}
  assert.equal(await page.getByText('No qualified local repair. The leaf remains blocked.',{exact:true}).count(),0)
  await page.locator('[data-map-inspector-issues] > summary').click();assert(await page.locator('[data-map-inspector-issues]').getByText(/Private project save: the cloud connection did not complete\./).isVisible())
  await retry.click();await page.getByRole('status').getByText(/Retries 1/).waitFor()
  assert(await retry.isVisible());assert(await page.locator('[data-map-inspector-issues]').getByText(/Private project save: the cloud connection did not complete\./).isVisible())
  assert.equal(await page.getByText(/Account profile sync: the cloud connection did not complete\./).count(),0)
  await page.getByRole('button',{name:'Open account page'}).click();await page.getByRole('status').getByText(/Account profile/).waitFor()
  await retry.click();await page.getByRole('status').getByText(/Retries 2/).waitFor()
  await retry.waitFor({state:'hidden'});assert(await page.getByText('Cloud sync confirmed.',{exact:true}).isVisible())
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[])
  await ctx.close();console.log('PASS synthetic cloud map: warning remains after one phase success, retry confirmed second, account action opens, no site/provider writes',width)
 }
}finally{if(browser)await browser.close();await vite.close();await new Promise(r=>server.close(r))}
