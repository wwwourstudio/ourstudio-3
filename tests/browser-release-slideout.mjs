import assert from 'node:assert/strict'
import express from 'express'
import {createServer as createViteServer} from 'vite'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,readyResolve
const ready=new Promise(r=>readyResolve=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();readyResolve()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const vite=await createViteServer({server:{host:'127.0.0.1',port:0,hmr:false}});await vite.listen()
const fixture='http://127.0.0.1:'+vite.httpServer.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const calls=[],errors=[]
 let releaseHeld=false,unhold
 await ctx.route('**/*',async route=>{
   const u=new URL(route.request().url());if(u.origin!==base&&u.origin!==fixture)return route.abort()
   if(u.pathname.startsWith('/api/'))calls.push([u.pathname,route.request().method()])
   if(u.pathname==='/api/release/status'){
     if(releaseHeld)await new Promise(r=>unhold=r)
     if(u.origin===fixture){const actual=await fetch(base+'/api/release/status');return route.fulfill({status:actual.status,contentType:'application/json',body:await actual.text()})}
   }
   return route.continue()
 })
 await ctx.addInitScript(site=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'release-test',name:'Release test',updatedAt:'fixture',versions:[{site,label:'Original'}],current:0,messages:[]} ]));localStorage.setItem('ourstudio.guest.activeProject.v2','release-test')},original)
 const page=await ctx.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message))
 await page.goto(base+'/builder?project=release-test')
 const publish=page.getByRole('button',{name:'Publish site'});await publish.waitFor();await publish.click()
 const dialog=page.getByRole('dialog',{name:'Publish site'});await dialog.waitFor()
 await dialog.getByText('Release connection unavailable',{exact:true}).waitFor()
 assert(await dialog.getByRole('button',{name:'Sign in to publish link'}).isVisible())
 assert.equal(await dialog.getByRole('tablist').count(),0)
 assert.equal(await dialog.getByRole('button',{name:'Review release readiness'}).count(),0)
 if(process.env.SCREENSHOT_PREFIX)await page.screenshot({path:process.env.SCREENSHOT_PREFIX+'-connections.png'})
 await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert(await publish.evaluate(e=>document.activeElement===e))
 await page.goto(fixture+'/tests/publish-slideout-fixture.html')
 await page.getByRole('button',{name:'Open fixture'}).click();await dialog.getByText('Release connection unavailable',{exact:true}).waitFor()
 releaseHeld=true;await dialog.getByRole('button',{name:'Publish',exact:true}).click()
 const progress=dialog.getByRole('region',{name:'Release progress'});await progress.locator('[role=progressbar]').waitFor()
 assert.equal(await progress.getAttribute('data-release-phase'),'checking')
 if(process.env.SCREENSHOT_PREFIX)await page.screenshot({path:process.env.SCREENSHOT_PREFIX+'-checking.png'})
 releaseHeld=false;unhold?.()
 await progress.getByText('Publish blocked',{exact:true}).waitFor()
 assert.equal(await progress.getAttribute('data-release-phase'),'blocked')
 assert.equal(await progress.getByRole('link',{name:'View published site'}).count(),0)
 assert.equal(await progress.getByRole('button',{name:'Publish exact revision'}).count(),0)
 const beforeFix=calls.length;await progress.getByRole('button',{name:'Fix',exact:true}).click();await progress.getByText('Publish blocked',{exact:true}).waitFor();assert(calls.length>beforeFix);assert.deepEqual(await progress.getByRole('link',{name:'View published site'}).count(),0)
 if(process.env.SCREENSHOT_PREFIX)await page.screenshot({path:process.env.SCREENSHOT_PREFIX+'-blocked.png'})
 for(const width of [390,320]){await page.setViewportSize({width,height:568});const rect=await dialog.boundingBox();assert(rect.x>=0&&Math.abs(rect.x+rect.width-width)<=1&&rect.height===568);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);if(process.env.SCREENSHOT_PREFIX)await page.screenshot({path:process.env.SCREENSHOT_PREFIX+'-blocked-'+width+'.png'})}
 await progress.getByRole('button',{name:'Back to connections'}).click();await dialog.getByRole('button',{name:'Publish',exact:true}).waitFor()
 await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'})
 assert(await page.getByRole('button',{name:'Open fixture'}).evaluate(e=>document.activeElement===e))
 assert(calls.some(x=>x[0]==='/api/release/status'&&x[1]==='GET'));assert(calls.every(x=>x[1]==='GET'));assert.deepEqual(errors,[])
 console.log('PASS production guest and test-only signed-in UI: same slideout, actual unavailable status, progress then blocked, mobile bounds, Escape focus, no release POSTs')
}finally{if(browser)await browser.close();await vite.close();await new Promise(r=>server.close(r))}
