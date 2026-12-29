import assert from 'node:assert/strict'
import express from 'express'
import { mkdir } from 'node:fs/promises'
import { original } from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen
let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
const screens=process.env.SCREENSHOT_DIR
if(screens)await mkdir(screens,{recursive:true})
try {
 for(const [width,height,reduced] of [[1280,720,false],[390,844,false],[390,844,true]]) {
   const context=await browser.newContext({viewport:{width,height},reducedMotion:reduced?'reduce':'no-preference'})
   await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
   await context.addInitScript(site=>{
     if(window!==top)return
     localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'exit-demo',name:'Northline',updatedAt:'fixture',versions:[{site,label:'Original'}],current:0,messages:[]}]))
     localStorage.setItem('ourstudio.guest.activeProject.v2','exit-demo')
     window.exitFrames=[]
     const sample=()=>{
       const cover=document.querySelector('[data-portal-phase]'),root=document.querySelector('.os-route-target')
       if(cover&&root){
         const mark=cover.querySelector('.os-portal-mark-departure'),ripple=cover.querySelector('[data-portal-exit-ripple]')
         const groups=[...root.querySelectorAll('[data-studio-route-group],.os-studio-chat,.os-studio-preview,header')].filter(e=>e.getClientRects().length)
         const coverStyle=getComputedStyle(cover)
         window.exitFrames.push({phase:cover.dataset.portalPhase,inert:root.inert,scene:root.dataset.studioRouteScene,coverOpacity:+coverStyle.opacity,rootOpacity:Math.max(0,...groups.map(e=>+getComputedStyle(e).opacity)),markOpacity:mark?+getComputedStyle(mark).opacity:null,markAnimation:mark?getComputedStyle(mark).animationName:null,rippleAnimation:ripple?getComputedStyle(ripple).animationName:null,revealing:root.hasAttribute('data-portal-revealing')})
       }
       requestAnimationFrame(sample)
     }
     requestAnimationFrame(sample)
   },original)
   const page=await context.newPage(),errors=[],posts=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('request',r=>{if(r.method()==='POST'&&new URL(r.url()).origin===base)posts.push(r.url())})
   const settle=async()=>{await page.waitForFunction(()=>{const root=document.querySelector('.os-route-target');return root?.dataset.studioRouteScene==='settled'&&!root.inert&&!document.querySelector('[data-portal-phase]')});assert.equal(await page.locator('.os-route-target').getAttribute('data-portal-revealing'),null)}
   const prove=async name=>{
     if(!reduced&&screens){
       await page.waitForFunction(()=>window.exitFrames.some(v=>v.phase==='reveal'&&v.rippleAnimation==='os-portal-ripple-out'))
       await page.screenshot({path:screens+'/'+width+'-'+name+'-ripple.png'})
       await page.waitForFunction(()=>window.exitFrames.some(v=>v.phase==='fade'&&v.revealing&&v.coverOpacity<.7&&v.rootOpacity>.15))
       await page.screenshot({path:screens+'/'+width+'-'+name+'-crossfade.png'})
     }
     await settle()
     const frames=await page.evaluate(()=>window.exitFrames)
     if(!reduced){
       assert(frames.some(v=>v.phase==='loading'&&v.inert),JSON.stringify(frames.slice(0,5)))
       assert(frames.some(v=>v.phase==='reveal'&&v.rippleAnimation==='os-portal-ripple-out'&&v.markAnimation==='os-portal-mark-refract'&&v.rootOpacity<.05))
       assert(frames.some(v=>v.phase==='reveal'&&v.revealing&&v.inert))
       assert(frames.some(v=>v.phase==='fade'&&v.revealing&&v.coverOpacity<.7&&v.rootOpacity>.15&&v.markOpacity>.2),JSON.stringify(frames.filter(v=>v.phase==='fade')))
       assert(frames.every(v=>v.inert))
     }else assert(frames.every(v=>v.phase==='loading'&&!v.rippleAnimation&&!v.markAnimation))
     if(screens)await page.screenshot({path:screens+'/'+width+'-'+name+(reduced?'-reduced':'')+'-settled.png'})
     console.log('PASS',width,name,reduced?'reduced motion':'real ripple + composed exit, inert until settled',{frames:frames.length,fade:frames.filter(v=>v.phase==='fade').length})
   }
   await page.goto(base,{waitUntil:'domcontentloaded'})
   await prove('home')
   await page.evaluate(()=>window.exitFrames=[])
   await page.getByRole('textbox',{name:'What would you like to build?'}).click()
   await page.getByRole('button',{name:'Choose site'}).click()
   await page.getByRole('button',{name:'Open Northline in editor'}).click()
   await page.waitForURL('**/builder?project=exit-demo')
   await prove('builder')
   await page.waitForFunction(()=>document.activeElement===document.querySelector('.os-route-target'))
   assert.deepEqual(errors,[]);assert.deepEqual(posts,[])
   await context.close()
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
