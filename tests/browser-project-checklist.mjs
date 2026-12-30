import assert from 'node:assert/strict'
import express from 'express'
import {mkdir} from 'node:fs/promises'
import { original } from '../src/builderData.ts'
import { attachModuleToSite,createDefaultModule } from '../src/modules.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen;let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const saved={id:'checklist-store',name:'Synthetic store',current:0,updatedAt:'fixture',versions:[{site:attachModuleToSite(structuredClone(original),createDefaultModule('store')),label:'Original'}],messages:[]}
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:width===1440?900:844},reducedMotion:'reduce'})
  await context.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)},saved)
  const page=await context.newPage(),errors=[],calls=[]
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000)
  await context.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.origin!==base)return r.abort();if(u.pathname.startsWith('/api/'))calls.push({path:u.pathname,method:req.method(),body:req.postData()});return r.continue()})
  await page.goto(base+'/builder?project=checklist-store')
  await page.locator('[data-portal-phase]').waitFor({state:'detached'})
  if(width<1024){const open=page.getByRole('button',{name:'Open chat',exact:true});await open.waitFor();await open.click()}
  const chat=page.getByRole('complementary',{name:'Studio chat'})
  const card=chat.getByRole('region',{name:'Project next steps'})
  const requestTodo=async()=>{const composer=chat.getByRole('textbox',{name:'Describe a website change'});await composer.fill('To-do list');await composer.press('Enter');await card.waitFor()}
  assert.equal(await card.count(),0);await requestTodo();assert.equal(await card.locator('details').evaluate(e=>e.open),false)
  await card.locator('summary').click()
  await card.getByText(/Store preview is not connected to verified checkout/).waitFor()
  assert.equal(await card.getByRole('button',{name:'Review release',exact:true}).count(),0)
  await card.locator('summary').click()
  assert.equal(await page.getByRole('button',{name:'Add Testimonials',exact:true}).count(),0)
  await page.getByRole('button',{name:'OurStudio home'}).click()
  const home=page.getByRole('textbox',{name:'What would you like to build?'})
  await home.waitFor();await home.fill('I want to build a website for a doctor');await home.press('Enter');await page.getByRole('button',{name:'Use A',exact:true}).click()
  await page.waitForURL('**/builder?project=*')
  assert(!page.url().endsWith('checklist-store'))
  await chat.getByText('Doctor or clinic website: What is the exact public business or practice name?',{exact:true}).last().waitFor()
  await requestTodo()
  const next=card.getByRole('button',{name:'Add business name'})
  await next.waitFor();assert.equal(await card.locator('details').evaluate(e=>e.open),false)
  await next.click();assert.equal(calls.filter(c=>c.path==='/api/ai/plan'&&c.method==='POST').length,1)
  await card.locator('summary').click()
  assert.equal(await card.getByText(/Store preview is not connected/).count(),0)
  await card.getByText('Add public contact',{exact:true}).waitFor()
  await card.locator('summary').click()
  if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await card.scrollIntoViewIfNeeded();await page.screenshot({path:process.env.SCREENSHOT_DIR+'/checklist-'+width+'.png'})}
  const custom=async v=>{const text=chat.getByPlaceholder('Write your own answer…').last();if(!await text.isVisible())await chat.getByRole('button',{name:'Other',exact:true}).last().click();await text.fill(v);await text.press('Enter')}
  await custom('Checklist Clinic');await custom('Synthetic services');await custom('test@example.invalid')
  await chat.getByRole('button',{name:/Clean blue and white/}).last().click()
  await card.getByRole('button',{name:'Review answers',exact:true}).waitFor()
  await chat.getByRole('button',{name:'Generate Plan',exact:true}).last().click()
  if(!await card.isVisible())await requestTodo()
  await card.getByRole('button',{name:'Review draft approval',exact:true}).waitFor()
  await card.getByRole('button',{name:'Review draft approval',exact:true}).click()
  assert.equal(await page.frameLocator('iframe[title$="website preview"]').getByRole('heading',{name:'Checklist Clinic',level:1}).count().catch(()=>0),0)
  await chat.getByRole('button',{name:'Approve & Build',exact:true}).click()
  await page.frameLocator('iframe[title$="website preview"]').getByRole('heading',{name:'Checklist Clinic',level:1}).waitFor()
  if(width<1024&&await page.getByRole('button',{name:'Open chat',exact:true}).isVisible())await page.getByRole('button',{name:'Open chat',exact:true}).click()
  assert.equal(await card.getByRole('button',{name:'Review draft approval',exact:true}).count(),0)
  await page.getByRole('button',{name:'Responsive layout check'}).waitFor();await page.waitForFunction(()=>['verified','failed'].includes(document.querySelector('[aria-label="Responsive layout check"]')?.dataset.responsiveStatus))
  assert.equal(await chat.getByRole('button',{name:'Review release',exact:true}).count(),0)
  assert.equal(calls.filter(c=>c.path==='/api/ai/plan'&&c.method==='POST').length,2)
  assert.equal(calls.filter(c=>c.method==='POST'&&c.path.startsWith('/api/release')).length,0)
  assert(!JSON.stringify(calls).includes('test@example.invalid'));assert.deepEqual(errors,[])
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  console.log('PASS project checklist',width)
  await context.close()
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
