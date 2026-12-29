import assert from 'node:assert/strict'
import express from 'express'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,resolveReady;const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const first=structuredClone(original),second={...first,title:'Synthetic second revision'}
const alpha={id:'action-alpha',name:'Alpha',updatedAt:'fixture',versions:[{site:first,label:'First'},{site:second,label:'Second'}],current:1,messages:[
 {prompt:'Earlier request',reply:'Synthetic recorded reply.',versionIndex:0,siteSnapshot:first,recordedAtMs:Date.now()-120000,processingElapsedMs:1350},
 {prompt:'Legacy request',reply:'Legacy no timestamp.',todo:{steps:['Old step'],thoughts:[],durationMs:999000}},
 {prompt:'Later request',reply:'Latest synthetic reply.'}
]}
const beta={id:'action-beta',name:'Beta',updatedAt:'fixture',versions:[{site:first,label:'Initial'}],current:0,messages:[{prompt:'Beta message',reply:'Beta only reply.'}]}
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'})
  await context.grantPermissions(['clipboard-read','clipboard-write'],{origin:base})
  await context.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify(p));localStorage.setItem('ourstudio.guest.activeProject.v2',p[0].id)},[alpha,beta])
  const page=await context.newPage(),posts=[],errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000)
  await context.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.origin!==base)return r.abort();if(req.method()==='POST')posts.push(u.pathname);if(u.pathname==='/api/ai/status')await new Promise(resolve=>setTimeout(resolve,350));return r.continue()})
  const chat=page.getByRole('complementary',{name:'Studio chat'})
  const open=async()=>{await page.locator('iframe[title$="website preview"]').waitFor();await page.locator('[data-portal-phase]').waitFor({state:'detached'});if(width<1024&&!await chat.isVisible())await page.getByRole('button',{name:'Open chat',exact:true}).click()}
  const composer=chat.getByRole('textbox',{name:'Describe a website change'})
  await page.goto(base+'/builder?project=action-alpha');await open()
  const old=chat.locator('#studio-chat-message-0'),legacy=chat.locator('#studio-chat-message-1')
  const icon=await old.locator('[data-assistant-icon]').boundingBox(),label=await old.locator('[data-assistant-label]').boundingBox()
  assert.ok(Math.abs(icon.y+icon.height/2-label.y-label.height/2)<1)
  await old.getByText('1.4 s',{exact:true}).waitFor()
  assert.match(await old.locator('time').textContent(),/^2m ago$/)
  assert.equal(await legacy.locator('time').count(),0);assert.equal(await legacy.getByLabel('Measured processing time').count(),0);assert(!String(await legacy.textContent()).includes('999.0s'))
  assert.equal(await legacy.getByRole('button',{name:/Rewind site/}).count(),0)
  await old.getByRole('button',{name:'Copy response'}).click()
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'Synthetic recorded reply.')
  await composer.fill('Protect my unsent draft')
  await old.getByRole('button',{name:'Reuse as prompt'}).click();assert.equal(await composer.inputValue(),'Protect my unsent draft')
  await composer.fill('')
  await old.getByRole('button',{name:'Reuse as prompt'}).focus();await old.getByRole('button',{name:'Reuse as prompt'}).press('Enter')
  assert.match(await composer.inputValue(),/Earlier request/);assert.match(await composer.inputValue(),/Synthetic recorded reply/);assert.equal(posts.length,0)
  await composer.fill('')
  const rewind=old.getByRole('button',{name:'Rewind site to edit 1'})
  await rewind.click();await old.getByRole('button',{name:'Keep history'}).waitFor()
  await old.getByRole('button',{name:'Cancel',exact:true}).click()
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')))
  assert.equal((await stored()).find(p=>p.id==='action-alpha').current,1)
  await rewind.click();await old.getByRole('button',{name:'Keep history'}).click()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id==='action-alpha').current===0)
  assert.equal((await stored()).find(p=>p.id==='action-alpha').messages.length,3)
  await rewind.click();await old.getByRole('button',{name:'Reset here'}).waitFor()
  await page.getByRole('button',{name:'Alpha site switcher'}).click();await page.getByRole('region',{name:'Sites'}).getByRole('button',{name:/^Beta/}).click()
  await page.waitForURL('**/builder?project=action-beta');await open()
  assert.equal(await chat.getByRole('button',{name:'Reset here'}).count(),0)
  assert.equal(await chat.getByText('Synthetic recorded reply.',{exact:true}).count(),0)
  assert.equal(await composer.inputValue(),'')
  assert.equal((await stored()).find(p=>p.id==='action-alpha').versions.length,2)
  await page.getByRole('button',{name:'Beta site switcher'}).click();await page.getByRole('region',{name:'Sites'}).getByRole('button',{name:/^Alpha/}).click()
  await page.waitForURL('**/builder?project=action-alpha');await open()
  assert.equal(await chat.getByRole('button',{name:'Reset here'}).count(),0)
  await rewind.click();await old.getByRole('button',{name:'Reset here'}).click()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id==='action-alpha').versions.length===1)
  const after=await stored()
  assert.equal(after.find(p=>p.id==='action-alpha').messages.length,1)
  assert.equal(after.find(p=>p.id==='action-beta').messages.length,1)
  assert.equal(after.find(p=>p.id==='action-alpha').versions[0].site.title,first.title)
  assert.equal(posts.length,0);assert.deepEqual(errors,[])
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  console.log('PASS response copy clipboard, alignment, real vs legacy time, protected reuse, exact rewind, project scope at '+width)
  await context.close()
 }
 // New actual planning turn records measured processing time and persisted wall clock in local project.
 const c=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const page=await c.newPage();await c.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(u.pathname==='/api/ai/status')await new Promise(resolve=>setTimeout(resolve,350));return r.continue()})
 await page.goto(base);const home=page.getByRole('textbox',{name:'What would you like to build?'})
 await home.fill('I want to build a website for a doctor');await home.press('Enter')
 const firstQuestion=page.getByText('Doctor or clinic website: What is the exact public business or practice name?',{exact:true}).last();await firstQuestion.waitFor()
 await page.waitForFunction(()=>{const active=localStorage.getItem('ourstudio.guest.activeProject.v2');return JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id===active)?.messages.some(m=>m.recordedAtMs&&m.processingElapsedMs>=300)})
 await page.getByLabel('Measured processing time').last().waitFor()
 await page.reload();await page.getByLabel('Measured processing time').last().waitFor()
 await c.close();console.log('PASS actual advisory processing time and timestamp persistence across reload')
}finally{await browser?.close();await new Promise(r=>server.close(r))}
