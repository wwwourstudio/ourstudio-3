import assert from 'node:assert/strict'
import express from 'express'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE)
const packaged=(await import(process.env.CHROMIUM_MODULE)).default
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,resolveReady;const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({executablePath:await packaged.executablePath(),args:packaged.args,headless:true})
try{
 const ctx=await browser.newContext({viewport:{width:1600,height:1000},reducedMotion:'reduce'})
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
 await ctx.addInitScript(site=>{if(window!==top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'edit-stable',name:'Editor fixture',versions:[{site,label:'Fixture'}],current:0,updatedAt:'fixture',messages:[]} ]));localStorage.setItem('ourstudio.guest.activeProject.v2','edit-stable')},original)
 const page=await ctx.newPage();page.on('pageerror',e=>console.log('PAGE ERROR',e.message));let navs=0,previewFrame=null
 page.on('framenavigated',f=>{if(f===previewFrame&&f.url()==='about:srcdoc')navs++})
 await page.goto(base+'/builder?project=edit-stable');await page.getByRole('button',{name:'Edit',exact:true}).click()
 const fp=page.frameLocator('iframe[title="Editor fixture website preview"]'),tag=fp.locator('[data-el="footer-tagline"]')
 await tag.scrollIntoViewIfNeeded();await tag.click()
 await page.getByRole('button',{name:'Show element tools'}).click();const input=page.getByRole('textbox',{name:'Edit text for Footer tagline'});await input.waitFor()
 previewFrame=await (await page.locator('iframe[title="Editor fixture website preview"]').elementHandle()).contentFrame();const baseline=navs;const initial=await tag.evaluate(e=>({scroll:window.scrollY,top:e.getBoundingClientRect().top,viewport:innerHeight}))
 let text='Stable footer copy';const samples=[]
 for(let i=0;i<3;i++){text+=' '+i;await input.fill(text);await page.waitForTimeout(600);samples.push(await tag.evaluate(e=>({scroll:window.scrollY,top:e.getBoundingClientRect().top,text:e.textContent})))}
 const textNavs=navs-baseline
 console.log('TEXT',JSON.stringify({initial,samples,textNavs}))
 assert.equal(samples.at(-1).text,text)
 if(process.env.ENFORCE==='1'){assert.equal(textNavs,0);assert(samples.every(x=>Math.abs(x.scroll-initial.scroll)<10),JSON.stringify(samples))}
 await tag.hover()
 const move=fp.locator('.os-corner[data-corner="move"]'),resize=fp.locator('.os-corner[data-corner="se"]')
 await move.waitFor();const b=await move.boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2+28,b.y+b.height/2-16,{steps:8});await page.mouse.up()
 await page.waitForTimeout(550)
 let state=await page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='edit-stable'));let st=state.versions[state.current].site.styles['footer-tagline']
 console.log('MOVE',JSON.stringify(st));if(process.env.ENFORCE==='1')assert.match(st?.transform||'',/translate\(/)
 await tag.hover();await resize.waitFor();const c=await resize.boundingBox(),oldWidth=await tag.evaluate(e=>e.getBoundingClientRect().width)
 await page.mouse.move(c.x+c.width/2,c.y+c.height/2);await page.mouse.down();await page.mouse.move(c.x+c.width/2+40,c.y+c.height/2+12,{steps:8});await page.mouse.up();await page.waitForTimeout(550)
 state=await page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='edit-stable'));st=state.versions[state.current].site.styles['footer-tagline']
 const measured=await tag.evaluate(e=>e.getBoundingClientRect().width);console.log('RESIZE',JSON.stringify({oldWidth,measured,st}));if(process.env.ENFORCE==='1'){assert.match(st?.width||'',/px$/);assert(measured>oldWidth+8)}
 if(process.env.ENFORCE==='1'){await page.reload();await tag.waitFor();assert.equal(await tag.textContent(),text)}
 await ctx.close()
}finally{await browser.close();await new Promise(r=>server.close(r))}
