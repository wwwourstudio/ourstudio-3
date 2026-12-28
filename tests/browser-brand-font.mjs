import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir,readFile } from 'node:fs/promises'
import express from 'express'
import { original } from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const digest='147b2588ced93bba85fbdeb8aa67d0c0bf0ef75fa74dcd09d157171b86f74246'
assert.equal(createHash('sha256').update(await readFile('public/fonts/kodchasan-700-latin.ttf')).digest('hex'),digest)
process.env.NODE_ENV='production'
const listen=express.application.listen
let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const external=[],assets=[],errors=[]
 await context.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin!==base){external.push(url.hostname);return route.abort()}return route.continue()})
 await context.addInitScript(site=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'font-qa',name:'Northline',versions:[{site,label:'Fixture'}],current:0,messages:[]}]));localStorage.setItem('ourstudio.guest.activeProject.v2','font-qa')},original)
 const page=await context.newPage()
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',response=>{if(response.url().endsWith('/fonts/kodchasan-700-latin.ttf'))assets.push({status:response.status(),type:response.headers()['content-type']})})
 const measure=async wordmark=>{
   const loaded=await page.evaluate(async()=>{const faces=await document.fonts.load('700 22px Kodchasan','OurStudio');await document.fonts.ready;const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');ctx.font='700 22px Kodchasan';const actual=ctx.measureText('OurStudio').width;ctx.font='700 22px Arial';const fallback=ctx.measureText('OurStudio').width;return {faces:faces.map(f=>({family:f.family,status:f.status,weight:f.weight})),actual,fallback}})
   assert.deepEqual(loaded.faces,[{family:'Kodchasan',status:'loaded',weight:'700'}])
   assert(Math.abs(loaded.actual-loaded.fallback)>1,'real locally loaded font width must differ from fallback')
   const computed=await wordmark.evaluate(e=>{const c=getComputedStyle(e);return {family:c.fontFamily,weight:c.fontWeight,tracking:parseFloat(c.letterSpacing)/parseFloat(c.fontSize),width:e.getBoundingClientRect().width}})
   assert.equal(computed.weight,'700');assert.match(computed.family,/Kodchasan/)
   console.log('loaded face',loaded,computed)
   return computed
 }
 await page.goto(base)
 const home=page.getByRole('textbox',{name:'What would you like to build?'});await home.waitFor()
 const indexStyle=await measure(page.getByText('OurStudio',{exact:true}).first())
 if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.SCREENSHOT_DIR+'/brand-home.png'})}
 assert(assets.some(a=>a.status===200&&/font|octet-stream/i.test(a.type)),JSON.stringify(assets))
 await home.focus();await page.getByRole('button',{name:'Choose site'}).click();await page.getByRole('button',{name:/^Open .* in editor$/}).click()
 await page.waitForURL('**/builder?project=font-qa')
 const logo=page.getByRole('button',{name:'OurStudio home'}).getByText('OurStudio',{exact:true});await logo.waitFor()
 const builderStyle=await measure(logo)
 assert.equal(indexStyle.family,builderStyle.family);assert.equal(indexStyle.weight,builderStyle.weight);assert(Math.abs(indexStyle.tracking-builderStyle.tracking)<0.002)
 if(process.env.SCREENSHOT_DIR)await page.screenshot({path:process.env.SCREENSHOT_DIR+'/brand-builder.png'})
 assert.deepEqual(errors,[])
 console.log('PASS actual official local Kodchasan 700 downloaded from loopback while all external domains blocked',Array.from(new Set(external)),assets)
}finally{await browser.close();await new Promise(r=>server.close(r))}
