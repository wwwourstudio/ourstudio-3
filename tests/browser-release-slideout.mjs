import assert from 'node:assert/strict'
import express from 'express'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,readyResolve
const ready=new Promise(r=>readyResolve=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();readyResolve()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const calls=[],errors=[]
 let releaseHeld,unhold
 await ctx.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==base)return route.abort();if(u.pathname.startsWith('/api/'))calls.push([u.pathname,route.request().method()]);if(u.pathname==='/api/release/status'&&releaseHeld){await new Promise(r=>unhold=r)}return route.continue()})
 await ctx.addInitScript(site=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'release-test',name:'Release test',updatedAt:'fixture',versions:[{site,label:'Original'}],current:0,messages:[]} ]));localStorage.setItem('ourstudio.guest.activeProject.v2','release-test')},original)
 const page=await ctx.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message))
 await page.goto(base+'/builder?project=release-test')
 const publish=page.getByRole('button',{name:'Publish site'})
 await publish.waitFor();await publish.click()
 const dialog=page.getByRole('dialog',{name:'Publish site'})
 const review=dialog.getByRole('button',{name:'Review release readiness'})
 await review.waitFor()
 if(process.env.SCREENSHOT_PREFIX)await page.screenshot({path:process.env.SCREENSHOT_PREFIX+'-connections.png'})
 releaseHeld=true;await review.click()
 const progress=dialog.getByRole('region',{name:'Release progress'})
 await progress.locator('[role=progressbar]').waitFor()
 assert.equal(await progress.getAttribute('data-release-phase'),'checking')
 assert(await progress.locator('svg').count()>0)
 if(process.env.SCREENSHOT_PREFIX)await page.screenshot({path:process.env.SCREENSHOT_PREFIX+'-checking.png'})
 releaseHeld=false;unhold?.()
 await progress.getByText('Release not confirmed',{exact:true}).waitFor()
 assert.equal(await progress.getAttribute('data-release-phase'),'blocked')
 assert.equal(await progress.getByRole('link',{name:'View published site'}).count(),0)
 assert.equal(await progress.getByRole('button',{name:'Publish exact revision'}).count(),0)
 if(process.env.SCREENSHOT_PREFIX)await page.screenshot({path:process.env.SCREENSHOT_PREFIX+'-blocked.png'})
 for(const width of [390,320]){await page.setViewportSize({width,height:844});const rect=await dialog.boundingBox();assert(rect.x>=0&&rect.x+rect.width<=width+1);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)}
 if(process.env.SCREENSHOT_PREFIX)await page.screenshot({path:process.env.SCREENSHOT_PREFIX+'-mobile.png'})
 await progress.getByRole('button',{name:'Back to connections'}).click()
 await review.waitFor()
 await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'})
 assert.equal(await publish.evaluate(e=>document.activeElement===e),true)
 assert(calls.some(x=>x[0]==='/api/release/status'&&x[1]==='GET'))
 assert(calls.every(x=>x[1]==='GET'))
 assert.deepEqual(errors,[])
 console.log('PASS real default unavailable release: connections, actual status request, progress, blocked/no success link, mobile bounds, Escape focus and zero release POSTs.')
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
