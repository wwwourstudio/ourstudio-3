import assert from 'node:assert/strict'
import express from 'express'
import {mkdir} from 'node:fs/promises'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,resolveReady;const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const origin='http://127.0.0.1:'+server.address().port
const fixture={id:'menu-fixture',name:'Untitled project',updatedAt:'fixture',versions:[{site:{...structuredClone(original),title:'Menu fixture'},label:'Original'}],current:0,messages:[]}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try {
 for(const width of [1440,390,320]){
  for(const kind of ['reduced']){
   const context=await browser.newContext({viewport:{width,height:width===1440?900:720},reducedMotion:kind==='reduced'?'reduce':'no-preference'})
   await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort())
   await context.addInitScript(({fixture,kind})=>{
    if(window!==window.top)return
    localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([fixture]));localStorage.setItem('ourstudio.guest.activeProject.v2',fixture.id)
    window.__sheens=0
    new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node instanceof HTMLElement&&node.classList.contains('os-site-menu-sheen'))window.__sheens++}).observe(document,{childList:true,subtree:true})
    if(kind==='fallback'){const native=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return this.classList.contains('os-site-menu-sheen')?null:native.call(this,type,...args)}}
   },{fixture,kind})
   const page=await context.newPage(),errors=[],posts=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.method()==='POST'&&new URL(r.url()).origin===origin)posts.push(r.url())})
   await page.goto(origin);const trigger=page.getByRole('button',{name:'Choose site'}),panel=page.locator('#index-project-menu')
   await trigger.waitFor();await page.getByRole('status',{name:'Loading OurStudio'}).waitFor({state:'hidden'})
   assert.equal(await panel.getAttribute('inert'),'');assert.equal(await panel.isVisible(),false)
   await trigger.click();await panel.waitFor()
   assert.equal(await panel.getAttribute('aria-hidden'),'false');assert.equal(await panel.getAttribute('inert'),null)
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('#index-project-menu')).opacity==='1')
   if(kind==='normal')assert((await page.evaluate(()=>window.__sheens))>0,'actual procedural shader rendered')
   else assert.equal(await page.evaluate(()=>window.__sheens),0)
   await page.waitForTimeout(230);assert.equal(await panel.locator('canvas').count(),0)
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
   assert(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth))
   if(process.env.SCREENSHOT_DIR&&kind==='normal'){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.SCREENSHOT_DIR+'/menu-motion-'+width+'.png'})}
   await panel.getByRole('button',{name:'Open Menu fixture in editor'}).focus()
   await page.keyboard.press('Escape')
   assert.equal(await panel.getAttribute('aria-hidden'),'true');assert.equal(await panel.getAttribute('inert'),'')
   assert(await trigger.evaluate(e=>document.activeElement===e))
   assert.equal(await page.getByRole('region',{name:'Projects'}).count(),0)
   await panel.waitFor({state:'hidden'});await page.waitForTimeout(220);assert.equal(await panel.locator('canvas').count(),0)
   // Rapid reversals do not leave an interactive ghost or a shader loop.
   await trigger.evaluate(async e=>{for(let i=0;i<4;i++){e.click();await new Promise(r=>setTimeout(r,25))}})
   await page.waitForFunction(()=>document.querySelector('#index-project-menu').getAttribute('data-site-menu-open')==='false')
   await panel.waitFor({state:'hidden'});await page.waitForFunction(()=>!document.querySelector('#index-project-menu canvas'))
   assert.equal(await panel.isVisible(),false);assert.equal(await panel.locator('canvas').count(),0)
   assert.equal(await trigger.getAttribute('aria-expanded'),'false')
   await trigger.click();await panel.getByRole('button',{name:'Open Menu fixture in editor'}).click()
   await page.waitForURL('**/builder?project=menu-fixture');await page.getByRole('status',{name:'Loading OurStudio'}).waitFor({state:'hidden'})
   const bt=page.getByRole('button',{name:'Menu fixture site switcher'}),bp=page.locator('#studio-projects-panel')
   assert(await page.getByRole('button',{name:'Publish site'}).isVisible());await bt.click();await bp.waitFor();assert.equal(await bp.getAttribute('inert'),null);assert(await bp.evaluate(e=>e.scrollWidth<=e.clientWidth));
   assert.equal(await bp.getByText('Published',{exact:true}).count(),0);
   assert.equal(await bp.getByText('Untitled project',{exact:true}).count(),0);
   assert.equal(await bp.getByRole('button',{name:'Create new'}).count(),1);
   assert(!await bp.getByRole('button',{name:'Export backup'}).isVisible());
   await bp.getByText('Project tools',{exact:true}).click();
   assert(await bp.getByRole('button',{name:'Export backup'}).isVisible());assert(await bp.getByLabel('Import private project backup').count()===0);
   assert(await bp.getByRole('button',{name:'History changelog'}).isVisible());
   await bp.getByText('Project tools',{exact:true}).click();
   await bp.getByRole('button',{name:'Rename active site'}).focus();await page.keyboard.press('Escape')
   assert.equal(await bp.getAttribute('inert'),'');assert(await bt.evaluate(e=>document.activeElement===e));await bp.waitFor({state:'hidden'})
   await page.waitForFunction(()=>!document.querySelector('#studio-projects-panel canvas'))
   assert.equal(await bp.locator('canvas').count(),0)
   assert.deepEqual(errors,[]);assert.deepEqual(posts,[])
   await context.close();console.log('PASS',width,kind,'open/close, focus, rapid toggle, cleanup and builder')
  }
 }
} finally{await browser.close();await new Promise(r=>server.close(r))}
