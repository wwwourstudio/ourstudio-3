import assert from 'node:assert/strict'
import express from 'express'
import { mkdir } from 'node:fs/promises'
import { documentFor,original,assets } from '../src/builderData.ts'
const { chromium }=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const app=express()
const img=assets.map(a=>'/'+a.replace(/^\//,''))
app.get('/fixture',(req,res)=>res.type('html').send(documentFor(original,img,{editMode:req.query.edit==='1',selectedId:'footer-tagline',exportMultiPage:req.query.export==='1'})))
app.use(express.static('public'))
const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 const baseline=process.argv.includes('--baseline')
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:800},reducedMotion:'reduce'});await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort())
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto(base+'/fixture');await page.locator('footer[data-el=footer]').scrollIntoViewIfNeeded()
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight))
  const geometry=await page.evaluate(()=>{const foot=document.querySelector('footer[data-el=footer]');const layer=document.querySelector('#os-corner-layer');const root=document.documentElement;return {gap:Math.round(root.scrollHeight-(foot.getBoundingClientRect().bottom+scrollY)),handles:layer.querySelectorAll('button').length,layerDisplay:getComputedStyle(layer).display,visible:[...layer.querySelectorAll('button')].filter(b=>b.getClientRects().length>0).length}})
  console.log(width,JSON.stringify(geometry))
  if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.SCREENSHOT_DIR+'/'+(baseline?'before':'after')+'-'+width+'.png'})}
  assert.equal(geometry.handles,4)
  if(baseline){assert.equal(geometry.visible,4);assert(geometry.gap>=10)}
  else{assert.equal(geometry.visible,0);assert.equal(geometry.layerDisplay,'none');assert(geometry.gap<=2)}
  if(baseline){await context.close();continue}
  await page.goto(base+'/fixture?edit=1');await page.locator('[data-el=footer-tagline]').scrollIntoViewIfNeeded()
  await page.locator('[data-el=footer-tagline]').hover()
  const corner=page.locator('#os-corner-layer.is-visible .os-corner').first()
  await corner.waitFor({state:'visible'})
  assert.equal(await corner.evaluate(e=>getComputedStyle(e).position),'fixed')
  await page.goto(base+'/fixture?export=1');assert.equal(await page.locator('#os-corner-layer').count(),0)
  assert.deepEqual(errors,[])
  await context.close()
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
