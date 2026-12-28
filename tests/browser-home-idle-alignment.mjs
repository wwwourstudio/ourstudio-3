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
  await context.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort())
  const page=await context.newPage()
  await page.goto(base);const home=page.getByRole('textbox',{name:'What would you like to build?'});await home.waitFor();await page.getByRole('status',{name:'Loading OurStudio'}).waitFor({state:'hidden'})
  await page.evaluate(()=>document.fonts.load('700 22px Kodchasan','OurStudio'))
  const measure=()=>page.evaluate(()=>{
   const svg=document.querySelector('[data-home-placeholder=true]'),send=document.querySelector('button[aria-label="Send prompt"]'),input=document.querySelector('#studio-first-prompt'),form=input.closest('form'),selector=document.querySelector('button[aria-label="Choose site"]')
   const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,cy:r.y+r.height/2}}
   return {svg:rect(svg),send:rect(send),input:rect(input),form:rect(form),selector:rect(selector),texts:[...svg.querySelectorAll('text')].map(t=>({...rect(t),opacity:Number(getComputedStyle(t).opacity)}))}
  })
  const a=await measure();console.log('idle alignment',width,a)
  assert(a.form.height<=58)
  assert(Math.abs(a.svg.cy-a.send.cy)<=1);assert(Math.abs(a.input.cy-a.send.cy)<=1)
  assert(a.texts.every(t=>Math.abs(t.cy-a.send.cy)<=1),JSON.stringify(a))
  assert(a.selector.x-a.form.x>=0&&a.selector.x-a.form.x<12&&a.selector.y>=a.form.y+a.form.height)
  if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.SCREENSHOT_DIR+'/idle-aligned-'+width+'.png'})}
  await page.waitForTimeout(4200)
  const b=await measure()
  assert(Math.abs(b.form.y-a.form.y)<1);assert(Math.abs(b.form.height-a.form.height)<1)
  assert(Math.abs(b.svg.cy-b.send.cy)<=1);assert(b.texts.every(t=>Math.abs(t.cy-b.send.cy)<=1))
  assert(!a.texts[1].opacity&&b.texts[1].opacity>0.8,'actual SVG phrase cycle')
  await home.focus();await page.getByRole('button',{name:'Add attachment'}).waitFor()
  assert.equal(await page.locator('[data-home-placeholder=true]').count(),0)
  const expanded=await home.locator('xpath=ancestor::form').boundingBox(),selector=await page.getByRole('button',{name:'Choose site'}).boundingBox()
  assert(expanded.y<a.form.y&&expanded.height>a.form.height,'focus grows upward')
  assert(selector.x-expanded.x>=0&&selector.x-expanded.x<12&&selector.y>=expanded.y+expanded.height)
  if(process.env.SCREENSHOT_DIR)await page.screenshot({path:process.env.SCREENSHOT_DIR+'/focused-aligned-'+width+'.png'})
  await page.locator('main').click({position:{x:2,y:2}});await page.locator('[data-home-placeholder=true]').waitFor()
  const c=await measure();assert(Math.abs(c.form.height-a.form.height)<=1)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  await context.close()
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
