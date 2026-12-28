import assert from 'node:assert/strict'
import express from 'express'
import {mkdir} from 'node:fs/promises'
import {original,documentFor,assets} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const app=express()
const site=structuredClone(original);site.styles['section-hero']={...site.styles['section-hero'],animation:{scroll:'genie-scroll'}}
app.get('/fixture',(req,res)=>res.type('html').send(documentFor(site,assets.map(a=>'/'+a.replace(/^\//,'')),{exportMultiPage:true})))
app.get('/entry',(req,res)=>{
 const below=structuredClone(site)
 const home=below.pages.find(p=>p.id==='home')
 home.sections=['journeys','hero',...home.sections.filter(x=>x!=='journeys'&&x!=='hero')]
 below.sections=home.sections
 res.type('html').send(documentFor(below,assets.map(a=>'/'+a.replace(/^\//,'')),{exportMultiPage:true}))
})
app.use(express.static('public'))
const server=await new Promise(r=>{const s=app.listen(0,'127.0.0.1',()=>r(s))})
const base='http://127.0.0.1:'+server.address().port
let browser
try{
browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
for(const [width,mode] of [[1440,'webgl'],[390,'webgl'],[320,'fallback'],[390,'reduced']]){
 const context=await browser.newContext({viewport:{width,height:width===1440?900:740},reducedMotion:mode==='reduced'?'reduce':'no-preference'})
 await context.addInitScript(({mode})=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(mode==='fallback'&&type==='webgl')return null;const ctx=original.call(this,type,...args);if(type==='webgl'&&ctx)window.genieTestGl=ctx;return ctx}},{mode})
 await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto(base+'/fixture')
 const hero=page.locator('[data-el="section-hero"]').first(),image=hero.locator('[data-el="hero-img"]')
 await image.waitFor();assert(await image.evaluate(e=>e.complete&&e.naturalWidth>0))
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
 const title=hero.locator('[data-el="hero-title"]')
 assert(await title.isVisible())
 if(mode==='webgl'){
  await hero.locator('xpath=.').waitFor();await page.waitForFunction(()=>document.querySelector('[data-el="section-hero"]').dataset.genieRenderer==='webgl')
  const y=await image.evaluate(e=>Math.max(0,e.getBoundingClientRect().bottom+scrollY-innerHeight*.25))
  await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),y)
  await page.waitForFunction(()=>document.querySelector('[data-el="hero-img"]').style.filter.includes('#os-genie'))
  const a=await hero.getAttribute('data-genie-progress')
  assert(Number(a)>0&&Number(a)<.75)
  assert(await image.evaluate(e=>e.style.filter.includes('#os-genie')))
  assert.equal(await title.evaluate(e=>e.style.filter),'')
  const href=await page.locator('feImage').first().getAttribute('href');assert(href?.startsWith('data:image/png'))
  if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.SCREENSHOT_DIR+'/genie-'+width+'.png'})}
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
  await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),y)
  await page.waitForFunction(a=>document.querySelector('[data-el="section-hero"]').dataset.genieProgress===a,a)
  assert.equal(await hero.getAttribute('data-genie-progress'),a)
  if(width===1440){
    assert(await page.evaluate(()=>Boolean(window.genieTestGl?.getExtension('WEBGL_lose_context'))))
    await page.evaluate(()=>window.genieTestGl.getExtension('WEBGL_lose_context').loseContext())
    await page.waitForFunction(()=>document.querySelector('[data-el="section-hero"]').dataset.genieRenderer==='fallback')
    assert(!await image.evaluate(e=>e.style.filter.includes('#os-genie')))
  }else{
    await hero.evaluate(e=>e.removeAttribute('data-anim-scroll'))
    await page.waitForFunction(()=>!document.querySelector('[data-el="hero-img"]').style.filter.includes('#os-genie'))
    assert.equal(await page.locator('filter[id^="os-genie"]').count(),0)
    await page.goto(base+'/entry')
    const entry=page.locator('[data-el="section-hero"]').first()
    const bg=entry.locator('[data-el="hero-img"]')
    const top=await bg.evaluate(e=>e.getBoundingClientRect().top+scrollY)
    await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),top-740*.63)
    await page.waitForFunction(()=>document.querySelector('[data-el="hero-img"]').style.filter.includes('#os-genie'))
    const entering=Number(await entry.getAttribute('data-genie-progress'));assert(entering>0&&entering<.8)
    if(process.env.SCREENSHOT_DIR)await page.screenshot({path:process.env.SCREENSHOT_DIR+'/genie-entering-background-390.png'})
    console.log('PASS native bottom-entry background reveal on reordered real section')

  }
 }else if(mode==='fallback'){
  await page.waitForFunction(()=>document.querySelector('[data-el="section-hero"]').dataset.genieRenderer==='fallback')
  assert.equal(await image.evaluate(e=>e.style.filter),'')
 }else{
  assert.equal(await page.locator('filter[id^="os-genie"]').count(),0)
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior),'auto')
 }
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
 assert.deepEqual(errors,[]);console.log('PASS genie scroll '+width+' '+mode);await context.close()
}
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
