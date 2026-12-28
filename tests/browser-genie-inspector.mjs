import assert from 'node:assert/strict'
import express from 'express'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen;let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 await context.addInitScript(site=>{if(window!==top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'genie',name:'Motion fixture',updatedAt:'fixture',versions:[{site,label:'Original'}],current:0,messages:[]}])) ;localStorage.setItem('ourstudio.guest.activeProject.v2','genie')},original)
 await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000)
 await page.goto(base+'/builder?project=genie')
 const frame=page.frameLocator('iframe[title$="website preview"]')
 await frame.locator('[data-el="hero-img"]').waitFor()
 await page.getByRole('status',{name:'Loading OurStudio'}).waitFor({state:'hidden'})
 await page.getByRole('button',{name:'Edit',exact:true}).click()
 await frame.locator('[data-el="hero-img"]').click({position:{x:10,y:10}})
 const tools=page.getByRole('button',{name:'Show element tools'})
 await tools.waitFor();await tools.click()
 const inspector=page.locator('#studio-element-inspector:not([inert])')
 await inspector.getByRole('tab',{name:/motion/i}).click()
 const genie=inspector.getByRole('button',{name:'Genie scroll',exact:true})
 await genie.waitFor();await genie.click()
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='genie');return p.versions[p.current].site.styles['hero-img']?.animation?.scroll==='genie-scroll'})
 assert.equal(await frame.locator('[data-el="hero-img"]').getAttribute('data-anim-scroll'),'genie-scroll')
 await page.reload({waitUntil:'domcontentloaded'});await frame.locator('[data-el="hero-img"][data-anim-scroll="genie-scroll"]').waitFor()
 assert.deepEqual(errors,[]);await context.close();console.log('PASS actual editor Genie scroll selection saved exact image and reload')
}finally{await browser.close();await new Promise(r=>server.close(r))}
