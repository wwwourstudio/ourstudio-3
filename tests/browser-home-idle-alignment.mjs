import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import express from 'express'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen
let server,readyResolve
const ready=new Promise(r=>readyResolve=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();readyResolve()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
try{
 for(const width of [1440,390,320]){
  const height=width===1440?900:width===390?844:568
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'no-preference'})
  const posts=[]
  await context.route('**/*',route=>{const req=route.request(),url=new URL(req.url());if(url.origin!==base)return route.abort();if(req.method()==='POST'&&url.pathname.startsWith('/api/'))posts.push(url.pathname);return route.continue()})
  const page=await context.newPage()
  await page.goto(base);const home=page.getByRole('textbox',{name:'What would you like to build?'});await home.waitFor();await page.getByRole('status',{name:'Loading OurStudio'}).waitFor({state:'hidden'})
  // Measure the actual settled layout, after the shared page entrance has
  // completed and its destination particle pulse has been emitted.
  await page.waitForFunction(()=>Number(document.querySelector('.os-route-target [data-wave-pulse-key]')?.getAttribute('data-wave-pulse-key'))>0)
  await page.evaluate(()=>document.fonts.load('700 22px Kodchasan','OurStudio'))
  const measure=()=>page.evaluate(()=>{
   const svg=document.querySelector('[data-home-placeholder=true]'),send=document.querySelector('button[aria-label="Send prompt"]'),input=document.querySelector('#studio-first-prompt'),form=input.closest('form'),selector=document.querySelector('button[aria-label="Choose site"]')
   const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,cy:r.y+r.height/2}}
   return {svg:rect(svg),send:rect(send),input:rect(input),form:rect(form),selector:rect(selector),texts:[...svg.querySelectorAll('text')].map(t=>({...rect(t),opacity:Number(getComputedStyle(t).opacity)}))}
  })
  const phrases=['Build a business website','Build an online store','Create a photography site','Make a new app']
  const verifyPhrase=async index=>{await page.waitForFunction(i=>{const s=document.querySelector('[data-home-placeholder=true]');return s?.getAttribute('data-phrase-index')===String(i)&&s.getAttribute('data-typing-phase')==='holding'},index);assert.equal(await page.locator('[data-home-placeholder=true]').textContent(),phrases[index]);assert(await page.locator('[data-home-placeholder=true]').evaluate(s=>s.querySelector('text').getBBox().width<=s.clientWidth+1),'phrase must fit its unchanged idle input')}
  await verifyPhrase(0)
  const a=await measure();console.log('idle alignment',width,a)
  assert(a.form.height<=58)
  assert(Math.abs(a.svg.cy-a.send.cy)<=1);assert(Math.abs(a.input.cy-a.send.cy)<=1)
  assert(a.texts.every(t=>Math.abs(t.cy-a.send.cy)<=1),JSON.stringify(a))
  assert(a.selector.x-a.form.x>=0&&a.selector.x-a.form.x<12&&a.selector.y>=a.form.y+a.form.height)
  if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.SCREENSHOT_DIR+'/idle-aligned-'+width+'.png'})}
  await verifyPhrase(1)
  const b=await measure()
  assert(Math.abs(b.form.y-a.form.y)<1);assert(Math.abs(b.form.height-a.form.height)<1)
  assert(Math.abs(b.svg.cy-b.send.cy)<=1);assert(b.texts.every(t=>Math.abs(t.cy-b.send.cy)<=1))
  assert.equal(b.texts.length,1);assert(b.texts[0].opacity>0.8,'actual SVG second phrase cycle')
  if(width===320){await verifyPhrase(2);await verifyPhrase(3)}
  assert.equal(await page.locator('[aria-label="Suggested next actions"]').count(),0)
  await home.focus();await page.getByRole('button',{name:'Add attachment'}).waitFor();await page.waitForFunction(()=>document.querySelector('.os-home-composer').getBoundingClientRect().height>100)
  const suggestions=page.locator('[aria-label="Suggested next actions"]')
  assert.deepEqual(await suggestions.getByRole('button').allTextContents(),['Business site','Online store','Photography site','App','Booking site','Editorial site'])
  await page.waitForFunction(()=>[...document.querySelectorAll('.os-home-composer,.os-home-pill-fold,.os-home-layout')].every(e=>!e.getAnimations().some(a=>a.constructor.name==='CSSTransition'&&a.playState==='running')))
  const pillsBox=await suggestions.boundingBox(),inputBox=await home.boundingBox()
  assert(pillsBox.y+pillsBox.height<=inputBox.y+1)
  const top=await home.locator('xpath=ancestor::form').boundingBox()
  for(const button of await suggestions.getByRole('button').all()){const b=await button.boundingBox();assert(b.x>=top.x&&b.x+b.width<=top.x+top.width)}
  await suggestions.getByRole('button',{name:'Online store'}).click()
  assert.equal(await home.inputValue(),'Build an online store')
  assert.equal(await home.evaluate(e=>document.activeElement===e),true)
  assert.equal(new URL(page.url()).pathname,'/')
  assert.deepEqual(posts,[])
  assert.equal(await page.locator('[data-pills-visible=false]').count(),1)
  await home.fill('');assert.equal(await page.locator('[data-pills-visible=true]').count(),1)
  await home.press('a');assert.equal(await page.locator('[data-pills-visible=false]').count(),1)
  await home.fill('');assert.equal(await page.locator('[data-pills-visible=true]').count(),1)
  const rim=await home.locator('xpath=ancestor::form').evaluate(e=>({state:e.dataset.homeComposerState,animation:getComputedStyle(e,'::after').animationName}))
  assert.equal(rim.state,'expanded');assert.equal(rim.animation,'os-home-metallic-open')


  assert.equal(await page.locator('[data-home-placeholder=true]').count(),0)
  const expanded=await home.locator('xpath=ancestor::form').boundingBox(),selector=await page.getByRole('button',{name:'Choose site'}).boundingBox()
  assert(expanded.y<a.form.y&&expanded.height>a.form.height,'focus grows upward')
  assert(selector.x-expanded.x>=0&&selector.x-expanded.x<12&&selector.y>=expanded.y+expanded.height)
  if(process.env.SCREENSHOT_DIR)await page.screenshot({path:process.env.SCREENSHOT_DIR+'/focused-aligned-'+width+'.png'})
  await page.locator('main').click({position:{x:2,y:2}});await page.locator('[data-home-placeholder=true]').waitFor()
  await page.waitForFunction(expected=>Math.abs(document.querySelector('.os-home-composer').getBoundingClientRect().height-expected)<=1,a.form.height);const c=await measure();assert(Math.abs(c.form.height-a.form.height)<=1)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  await context.close()
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
