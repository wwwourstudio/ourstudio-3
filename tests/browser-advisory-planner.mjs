const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
import assert from 'node:assert/strict'
import express from 'express'
import { mkdir } from 'node:fs/promises'
import { original } from '../src/builderData.ts'
process.env.NODE_ENV='production'
delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
// Actual production entry; private test bind only, no fake planner or external API.
const listen=express.application.listen
let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts')
await ready
express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
let browser
try{
 const packaged=process.env.CHROMIUM_MODULE?(await import(process.env.CHROMIUM_MODULE)).default:null
 browser=await chromium.launch({headless:true,...(packaged?{executablePath:await packaged.executablePath(),args:packaged.args}:{executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})})
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const page=await context.newPage(),calls=[],errors=[],blocked=[]
 page.on('pageerror',e=>errors.push(e.message))
 await context.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url())
  if(url.origin!==base){blocked.push(url.hostname);return route.abort()}
  if(url.pathname.startsWith('/api/')){calls.push({path:url.pathname,method:req.method(),body:req.postData()}); if(url.pathname==='/api/ai/status') await new Promise(r=>setTimeout(r,1200))}
  return route.continue()
 })
 const home=page.getByRole('textbox',{name:'What would you like to build?'})
 const homeChat=page.getByRole('complementary',{name:'Studio chat'})
 const timeline=(state)=>homeChat.locator(`[data-dependency-state=${state}]`).last()
 const question=(phrase)=>homeChat.getByText(phrase,{exact:true}).last()
 const custom=async (value)=>{
   const text=page.getByPlaceholder('Write your own answer…').last()
   if(!await text.isVisible())await page.getByRole('button',{name:'Other',exact:true}).last().click()
   await text.fill(value);await text.press('Enter')
 }
 await page.goto(base)
 await home.fill('I want to build a website for a doctor')
 await home.press('Enter')
 await timeline('working').waitFor()
 assert.equal(new URL(page.url()).pathname,'/builder')
 assert.equal(await timeline('working').locator('svg').count(),1)
 await timeline('waiting').waitFor()
 assert.equal(await timeline('waiting').locator('[data-stage="scope"][data-status="complete"]').count(),1)
 assert.equal(await timeline('waiting').locator('[data-stage="required-inputs"][data-status="waiting"]').count(),1)
 assert.equal(await page.locator('iframe').count(),0)
 assert.equal(await page.locator('header').count(),1)
 assert.equal(await homeChat.getByRole('button',{name:'Open editor',exact:true}).count(),0)
 assert.equal(await homeChat.getByRole('button',{name:'Skip',exact:true}).count(),0)
 assert.equal(await timeline('waiting').locator('.motion-safe\\:animate-pulse').count(),0)
 const homeProjectId=await page.evaluate(()=>localStorage.getItem('ourstudio.guest.activeProject.v2'))
 const callCount=calls.length
 await page.reload()
 await timeline('waiting').waitFor()
 assert.equal(calls.length,callCount)
 await question('Doctor or clinic website: What is the exact public business or practice name?').waitFor({timeout:15000})
 if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.SCREENSHOT_DIR+'/doctor-questionnaire.png'})}
 await custom('Example Clinic Synthetic')
 await question('Doctor or clinic website: What services may the public website describe? No patient details.').waitFor()
 await custom('Synthetic general wellness services')
 await question('Doctor or clinic website: What public contact method should the site display? No private records.').waitFor()
 await custom('Synthetic public contact page')
 await question('Doctor or clinic website: What visual brand or style should the site use?').waitFor()
 await homeChat.getByRole('button',{name:/You decide the creative direction/}).last().click()
 await homeChat.getByRole('button',{name:'Generate Plan',exact:true}).last().click()
 await timeline('plan-ready').waitFor({timeout:15000})
 if(process.env.SCREENSHOT_DIR)await page.screenshot({path:process.env.SCREENSHOT_DIR+'/doctor-advisory-ready.png'})
 assert.equal(new URL(page.url()).pathname,'/builder')
 assert.equal(await timeline('plan-ready').locator('[data-status="complete"]').count(),3)
 assert.equal(await timeline('plan-ready').locator('[data-stage="generation"][data-status="unavailable"]').count(),1)
 assert.equal(await homeChat.getByRole('button',{name:'Approve & Build'}).count(),1)
 assert.equal(await page.locator('iframe').count(),0)
 const readyCount=calls.length
 await page.reload()
 await timeline('plan-ready').waitFor()
 assert.equal(calls.length,readyCount)
  await page.waitForURL('**/builder?project=*')
 await page.getByText('Your website will appear here',{exact:true}).waitFor()
 assert.equal(new URL(page.url()).searchParams.get('project'),homeProjectId)
 assert.equal(calls.length,readyCount)
 assert.equal(await page.getByRole('button',{name:'Approve & Build'}).count(),1)
 assert.equal(await page.locator('iframe').count(),0)
 const project=await page.evaluate(()=>{const all=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'));return all.find(p=>p.id===new URLSearchParams(location.search).get('project'))})
 assert.equal(project.versions.length,1);assert.equal(project.versions[0].site.title,'');assert.equal(project.versions[0].site.buildPhase,'awaiting-clarification')
 assert.equal(project.homePlanning,false)
 assert.equal(project.messages.at(-1).dependencyTimeline.state,'plan-ready')
 assert(!JSON.stringify(project.messages).includes('receiptDigest'))
 assert(!JSON.stringify(project.messages).includes('planEvidence'))
 const posts=calls.filter(c=>c.path==='/api/ai/plan'&&c.method==='POST')
 assert.equal(posts.length,2);assert.equal(JSON.parse(posts[1].body).answers.length,4)
 for(const p of posts){assert(!p.body.includes('Example Clinic Synthetic'));assert(!p.body.includes('Synthetic general wellness services'));assert(!p.body.includes('Synthetic public contact page'));assert(!p.body.includes('I want to build'));assert(!p.body.includes('"site"'))}
 assert(calls.every(c=>['/api/ai/status','/api/ai/plan'].includes(c.path)))
 assert.equal(errors.length,0,JSON.stringify(errors))
 console.log('PASS actual homepage doctor prompt → four required questions → receipt-backed SVG plan complete in the builder; no iframe or build, no raw prompt/answers/site transmitted, no page exceptions; external origins blocked:',new Set(blocked).size)
 // Another unfamiliar task gets explicit category question, not fabricated diagnosis.
 const beforeCreate=await page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).map(p=>p.id))
 await page.setViewportSize({width:390,height:844})
 await page.getByRole('button',{name:/site switcher/}).click()
 assert.equal(await page.getByRole('textbox',{name:'New site name'}).count(),0)
 await page.getByRole('button',{name:'Create new',exact:true}).click();await home.waitFor()
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).map(p=>p.id)),beforeCreate)
 assert.equal(calls.length,readyCount)
 // Reopen existing site with no duplicate planning request.
 await page.getByRole('textbox',{name:'What would you like to build?'}).focus();await page.getByRole('button',{name:'Choose site'}).click();await page.getByRole('button',{name:/^Open .* in editor$/}).click()
 await page.waitForURL('**/builder?project=*')
 await page.getByRole('button',{name:'Collapse chat',exact:true}).click()
 await page.getByText('Your website will appear here',{exact:true}).waitFor()
 assert.equal(new URL(page.url()).searchParams.get('project'),homeProjectId)
 assert.equal(calls.length,readyCount)
 await page.getByRole('button',{name:/site switcher/}).click()
 await page.getByRole('button',{name:'Create new',exact:true}).click()
 await home.waitFor()
 await home.fill('I want a website with a mysterious new capability');await home.press('Enter')
 await timeline('waiting').waitFor()
 await question('What kind of website would you like to plan?').waitFor({timeout:15000})
 assert.equal(new URL(page.url()).pathname,'/builder')
 assert.equal(await timeline('waiting').locator('[data-stage="scope"][data-status="waiting"]').count(),1)
 await homeChat.getByRole('button',{name:/Doctor or clinic website/}).last().click()
 await homeChat.getByRole('button',{name:'Generate Plan',exact:true}).last().click()
 await question('Doctor or clinic website: What is the exact public business or practice name?').waitFor({timeout:15000})
 assert.equal(await page.locator('iframe').count(),0)
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).length),beforeCreate.length+1)
 assert.equal(errors.length,0,JSON.stringify(errors))
 console.log('PASS mobile Create New opens initial home without duplication; existing project reopens without new request; unfamiliar prompt → explicit category choice → doctor questionnaire; no preview fabrication.')
 // The exact same SVG appears for a builder capability request. Current planner
 // only qualifies new-site advisory; an add-module request remains honestly blocked.
 const draftContext=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference'})
 const draftCalls=[],draftErrors=[]
 await draftContext.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url())
   if(url.origin!==base)return route.abort()
   if(url.pathname.startsWith('/api/')){draftCalls.push({path:url.pathname,method:req.method(),body:req.postData()}); await new Promise(r=>setTimeout(r,300))}
   return route.continue()
 })
 await draftContext.addInitScript(site=>{
   if(window!==window.top || localStorage.getItem('ourstudio.guest.projects.v2'))return
   localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'fixture-draft',name:'Fixture',updatedAt:'fixture',versions:[{site,label:'Original'}],current:0,messages:[]}]))
   localStorage.setItem('ourstudio.guest.activeProject.v2','fixture-draft')
 },original)
 const draft=await draftContext.newPage()
 draft.on('pageerror',e=>draftErrors.push(e.message))
 await draft.goto(base+'/builder?project=fixture-draft')
 await draft.frameLocator('iframe[title$="website preview"]').getByRole('heading',{level:1}).waitFor()
 const before=await draft.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0].versions)
 await draft.getByRole('button',{name:'Capabilities',exact:true}).click()
 await draft.getByRole('button',{name:'Add Store module',exact:true}).click()
 const pending=draft.locator('[data-dependency-state=waiting]')
 await pending.waitFor()
 assert.equal(await pending.locator('svg').count(),1)
 await draft.getByRole('region',{name:'Capability questions'}).waitFor()
 assert.equal(await pending.locator('[data-stage="required-inputs"][data-status="waiting"]').count(),1)
 assert(draftCalls.every(call=>call.path==='/api/ai/status'&&call.method==='GET'&&call.body===null))
 assert.deepEqual(await draft.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0].versions),before)
 assert.equal(draftErrors.length,0,JSON.stringify(draftErrors))
 if(!packaged)await draftContext.close()
 console.log('PASS in-builder add Store asks explicit local capability questionnaire with waiting SVG; no POST, original draft unchanged before approval.')
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
