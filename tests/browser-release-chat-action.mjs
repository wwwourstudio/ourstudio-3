import assert from 'node:assert/strict'
import express from 'express'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const origin='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
 for(const width of [1440,390,320]){
 const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'})
 const calls=[],errors=[]
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(u.pathname.startsWith('/api/'))calls.push([u.pathname,r.request().method()]);return r.continue()})
 await context.addInitScript(site=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({dismissed:true,completed:false,lastChapter:0}));localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'release-chat-test',name:'Release chat',updatedAt:'fixture',versions:[{site,label:'Original'}],current:0,messages:[]} ]));localStorage.setItem('ourstudio.guest.activeProject.v2','release-chat-test')},original)
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000)
 await page.goto(origin+'/builder?project=release-chat-test');await page.waitForFunction(()=>document.querySelector('.os-route-target')?.inert===false);await page.locator('[data-portal-phase]').waitFor({state:'detached'})
 const chat=page.getByRole('complementary',{name:'Studio chat'})
 if(width<1024){const toggle=page.getByRole('button',{name:/Open chat|Collapse chat/});await toggle.waitFor();if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click()}
 const input=chat.locator('textarea').last()
 const send=async text=>{await input.fill(text);await input.press('Enter')}
 const before=calls.length
 await send('Publish my site')
 const card=chat.getByRole('button',{name:/Publish site Review exact revision/})
 await card.waitFor()
 assert.equal(await page.getByRole('dialog',{name:'Publish site'}).count(),0)
 assert.equal(calls.length,before,'chat card cannot call provider or release')
 await card.click()
 const drawer=page.getByRole('dialog',{name:'Publish site'})
 await drawer.waitFor()
 assert.equal(calls.filter(c=>c[1]==='POST').length,0)
 await page.keyboard.press('Escape');await drawer.waitFor({state:'hidden'})
 await send('Buy a domain')
 const domain=chat.getByRole('button',{name:/Domain options Review exact revision/})
 await domain.waitFor()
 const chatDomain=chat.getByRole('group',{name:'Domain'}).getByRole('textbox',{name:/Enter your domain/})
 await chatDomain.fill('example.com');await chat.getByText('Connect an existing domain manually; registration purchasing is not connected.').waitFor()
 await domain.click();await drawer.waitFor()
 const drawerDomain=drawer.getByRole('group',{name:'Domain'}).getByRole('textbox',{name:/Enter your domain/})
 assert.equal(await drawerDomain.inputValue(),'example.com');await drawerDomain.fill('example.net')
 assert.equal(calls.filter(c=>c[1]==='POST').length,0)
 await drawer.getByRole('button',{name:'Close publish dialog'}).click();await drawer.waitFor({state:'hidden'})
 assert.equal(await chatDomain.inputValue(),'example.net')
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id==='release-chat-test')?.messages.filter(m=>m.releaseChatAction).length===2)
 await page.reload();await page.waitForFunction(()=>document.querySelector('.os-route-target')?.inert===false);await page.locator('[data-portal-phase]').waitFor({state:'detached'})
 if(width<1024){const toggle=page.getByRole('button',{name:/Open chat|Collapse chat/});await toggle.waitFor();if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click()}
 await card.waitFor();await domain.waitFor();assert.deepEqual(errors,[])
 await context.close()
 console.log('PASS exact scoped chat release and domain review card, same shared domain draft and drawer, no purchase/POST, reload',width)
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
