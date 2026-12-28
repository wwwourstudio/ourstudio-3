import assert from 'node:assert/strict'
import express from 'express'
import {execFileSync} from 'node:child_process'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const clip=execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i','testsrc2=size=160x90:rate=12','-t','1','-an','-c:v','libvpx-vp9','-f','webm','pipe:1'])
const site=structuredClone(original);site.mediaOverrides['hero-img']={kind:'video',src:'data:video/webm;base64,'+clip.toString('base64')}
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen;let server,resolveReady;const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
 const blocked=new Set();const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 await context.addInitScript(site=>{if(window!==top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'video',name:'Motion video fixture',updatedAt:'fixture',versions:[{site,label:'Original'}],current:0,messages:[]}])) ;localStorage.setItem('ourstudio.guest.activeProject.v2','video')},site)
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base){blocked.add(u.hostname);return r.abort()}return r.continue()})
 const page=await context.newPage(),errors=[],posts=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.method()==='POST'&&new URL(r.url()).origin===base)posts.push(r.url())});page.setDefaultTimeout(10000)
 await page.goto(base+'/builder?project=video')
 const frame=page.frameLocator('iframe[title$="website preview"]')
 const media=frame.locator('video[data-el="hero-img"]');await media.waitFor()
 await page.getByRole('status',{name:'Loading OurStudio'}).waitFor({state:'hidden'})
 await page.getByRole('button',{name:'Edit',exact:true}).click()
 await media.click({position:{x:10,y:10}})
 const tools=page.getByRole('button',{name:'Show element tools'});await tools.waitFor();await tools.click()
 const inspector=page.locator('#studio-element-inspector:not([inert])')
 await inspector.getByRole('tab',{name:/motion/i}).click()
 const scrub=inspector.getByRole('button',{name:'Scroll video',exact:true})
 await scrub.waitFor();assert.equal(await inspector.getByRole('button',{name:'Genie scroll',exact:true}).count(),0);await scrub.click()
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='video');return p.versions[p.current].site.styles['hero-img']?.animation?.scroll==='scroll-video'})
 assert.equal(await media.getAttribute('data-anim-scroll'),'scroll-video');assert(await media.evaluate(v=>v.muted&&v.paused&&!v.autoplay&&!v.loop))
 await page.reload({waitUntil:'domcontentloaded'});await frame.locator('video[data-el="hero-img"][data-anim-scroll="scroll-video"]').waitFor()
 assert.deepEqual(errors,[]);assert.deepEqual(posts,[]);await context.close();console.log('PASS actual editor scroll video selection saves exact existing source and reload, excludes image effect; external origins blocked:',blocked.size)
}finally{await browser.close();await new Promise(r=>server.close(r))}
