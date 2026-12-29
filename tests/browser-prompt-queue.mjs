import assert from 'node:assert/strict'
import express from 'express'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const packaged=process.env.CHROMIUM_MODULE?(await import(process.env.CHROMIUM_MODULE)).default:null
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen;let server,readyResolve;const ready=new Promise(r=>readyResolve=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();readyResolve()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const projects=['Alpha','Beta'].map((name,i)=>({id:'queue-'+(i+1),name,updatedAt:'fixture',versions:[{site:{...structuredClone(original),title:name},label:'Original'}],current:0,messages:[]}))
let browser
try{
 browser=await chromium.launch({executablePath:packaged?await packaged.executablePath():process.env.CHROMIUM_EXECUTABLE,args:packaged?packaged.args:['--no-sandbox'],headless:true})
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 await context.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify(p));localStorage.setItem('ourstudio.guest.activeProject.v2',p[0].id)},projects)
 const page=await context.newPage(),calls=[],errors=[],blocked=new Set();let hold=false,release;const pending=new Promise(r=>release=r)
 page.on('pageerror',e=>errors.push(e.message))
 await context.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==base){blocked.add(u.hostname);return route.abort()}if(route.request().method()==='POST')calls.push(u.pathname);if(hold&&u.pathname==='/api/ai/status')await pending;return route.continue().catch(()=>{})})
 await page.goto(base)
 const home=page.getByRole('textbox',{name:'What would you like to build?'})
 await home.fill('Original user draft');const homeEnhance=page.getByRole('button',{name:'AI enhance prompt'});assert(await homeEnhance.isDisabled());await homeEnhance.focus();await page.keyboard.press('Enter');assert.equal(await home.inputValue(),'Original user draft')
 // Navigate via actual home site menu, not a full reload; queue stays in same workspace session.
 await page.getByRole('button',{name:'Choose site'}).click();await page.getByRole('region',{name:'Projects',exact:true}).getByRole('button',{name:/^Alpha/}).click()
 await page.getByRole('button',{name:'Choose site'}).click();await page.getByRole('button',{name:'Open Alpha in editor'}).click()
 await page.getByRole('button',{name:'Open without sending'}).click()
 await page.waitForURL('**/builder?project=queue-1');await page.locator('[data-portal-phase]').waitFor({state:'detached'})
 const chat=page.getByRole('complementary',{name:'Studio chat'})
 const composer=chat.getByRole('textbox',{name:'Describe a website change'})
 const queue=chat.getByRole('region',{name:'Queued messages'})
 const add=async (text,keyboard=false)=>{await composer.fill(text);assert.equal(await chat.getByRole('button',{name:'Queue draft'}).count(),0);const queueButton=chat.getByRole('button',{name:'Queue message'});await queueButton.waitFor();if(keyboard)await composer.press('Enter');else await queueButton.click();assert.equal(await composer.inputValue(),'')}
 await composer.fill('Do not rewrite this');const builderEnhance=chat.getByRole('button',{name:'AI enhance prompt'});assert(await builderEnhance.isDisabled());await builderEnhance.focus();await page.keyboard.press('Enter');assert.equal(await composer.inputValue(),'Do not rewrite this')
 hold=true;await composer.fill('Redesign the whole existing website');await composer.press('Enter');await chat.getByRole('button',{name:'Stop generation'}).waitFor();await add('Add booking');await add('Add contact',true);await add('Add store');await chat.getByRole('button',{name:'Stop generation'}).click();hold=false;release()
 await queue.getByRole('button',{name:/Queue · 3/}).waitFor();assert.equal(await queue.locator('ol').count(),0)
 await queue.getByRole('button',{name:/Queue · 3/}).click()
 const row=()=>queue.locator('li')
 await queue.getByRole('button',{name:'Move queued message 2 up'}).click();assert((await row().first().innerText()).includes('Add contact'))
 await queue.getByRole('button',{name:'Edit queued message 2'}).click();await queue.getByRole('textbox',{name:'Edit queued message 2'}).fill('Add appointment booking');const queueEnhance=queue.getByRole('button',{name:'AI enhance prompt'});assert(await queueEnhance.isDisabled());await queueEnhance.focus();await page.keyboard.press('Enter');assert.equal(await queue.getByRole('textbox',{name:'Edit queued message 2'}).inputValue(),'Add appointment booking');await queue.getByRole('button',{name:'Save draft'}).click()
 assert((await row().nth(1).innerText()).includes('Add appointment booking'))
 // Actual drag handle moves item from third to second, then delete it.
 await row().nth(2).locator('[draggable=true]').dragTo(row().nth(1));assert((await row().nth(1).innerText()).includes('Add store'))
 await queue.getByRole('button',{name:'Remove queued message 2'}).click()
 assert.equal(await row().count(),2)
 await queue.getByRole('button',{name:'Resume'}).click();await queue.getByRole('button',{name:'Pause'}).click();assert(await queue.getByRole('button',{name:'Send next'}).isDisabled())
 await queue.getByRole('button',{name:'Resume'}).click();assert(!await queue.getByRole('button',{name:'Send next'}).isDisabled())
 // Existing operation won't execute until explicit dispatch.
 assert.equal(await chat.getByText('Dojo can assemble the verified local capability recipe', {exact:false}).count(),0)
 await queue.getByRole('button',{name:'Send next'}).click()
 await chat.getByText('Dojo can assemble the verified local capability recipe', {exact:false}).waitFor()
 assert.equal(await row().count(),1);assert(await queue.getByRole('button',{name:'Send next'}).isDisabled())
 assert((await queue.innerText()).includes('Finish or cancel the capability questions first'))
 // Hide entire deck while the actual element inspector is open; restore collapsed with draft intact.
 const frame=page.frameLocator('iframe[title$="website preview"]')
 await page.getByRole('button',{name:'Edit',exact:true}).last().click()
 await frame.locator('[data-el=hero-title]').click()
 const tools=chat.getByRole('button',{name:'Show element tools'});if(await tools.isVisible())await tools.click()
 await queue.waitFor({state:'hidden'})
 await chat.getByRole('button',{name:'Hide element tools'}).click()
 await queue.waitFor()
 assert.equal(await queue.locator('ol').count(),0)
 // Switch projects from the real dropdown; original unsent draft is scoped and paused when restored.
 const chooser=page.getByRole('button',{name:'Alpha site switcher'})
 await chooser.click();await page.getByRole('button',{name:/^Beta/}).click();await page.waitForURL('**/builder?project=queue-2')
 assert.equal(await queue.count(),0)
 await page.getByRole('button',{name:'Beta site switcher'}).click();await page.getByRole('button',{name:/^Alpha/}).click();await page.waitForURL('**/builder?project=queue-1')
 await queue.waitFor();assert((await queue.innerText()).includes('Paused'))
 for(const width of [390,320]){await page.setViewportSize({width,height:844});if(!await chat.isVisible())await page.locator('button[aria-controls=studio-chat-dock]').click();await queue.waitFor();const bounds=await queue.boundingBox();assert(bounds.x>=0&&bounds.x+bounds.width<=width+1);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);await queue.getByRole('button',{name:/Queue · 1/}).click();const expanded=await queue.boundingBox();assert(expanded.height<400);await queue.getByRole('button',{name:/Queue · 1/}).click()}
 assert.deepEqual(calls,[]);assert.deepEqual(errors,[])
 console.log('PASS actual home and builder prompt tools disabled/original intact; queue collapsed, reorder by buttons and drag, edit/remove/pause/resume, explicit send blocks questionnaire, hidden during inspector, project-scoped draft retained/paused, 390/320 bounds; external origins blocked:',blocked.size)
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
