// Exercise the actual static Hosting bundle in isolation. No Firebase writes,
// external requests, API fallbacks, or synthetic planner responses.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve,sep} from 'node:path'
import {runAdvisoryPlan} from '../src/server/advisoryPlanner.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=resolve(process.argv[2]||'dist-staging')
const {origin,draftStorage}=JSON.parse(readFileSync(resolve(dir,'ourstudio-stage-build.json'),'utf8'))
assert.equal(draftStorage,'firebase-owner-direct')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true})
async function check(prompt, name, offer) {
const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
const api=[],errors=[]
await ctx.route('**/*',route=>{
  const req=route.request(),url=new URL(req.url())
  if(url.pathname.startsWith('/api/')||req.method()!=='GET') api.push(url.pathname)
  if(url.origin!==origin||url.pathname.startsWith('/api/')||req.method()!=='GET') return route.abort()
  const file=resolve(dir,'.'+(['/','/builder'].includes(url.pathname)?'/index.html':url.pathname))
  assert(file.startsWith(dir+sep))
  return route.fulfill({path:file})
})
const page=await ctx.newPage()
page.setDefaultTimeout(15000)
page.on('pageerror',e=>errors.push(e.message))
try {
 const home=page.getByRole('textbox',{name:'What would you like to build?'})
 const chat=page.getByRole('complementary',{name:'Studio chat'})
 const frame=page.frameLocator('iframe[title$="website preview"]')
 const project=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id===localStorage.getItem('ourstudio.guest.activeProject.v2')))
 const answer=async value=>{
   const box=chat.getByPlaceholder('Write your own answer…').last()
   if(!await box.isVisible())await chat.getByRole('button',{name:'Other',exact:true}).last().click()
   await box.fill(value)
   await box.press('Enter')
 }
 await page.goto(origin)
 await page.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor()
 await page.getByRole('button',{name:'Sign in',exact:true}).click()
 const dialog=page.getByRole('dialog',{name:'OurStudio account'})
 await dialog.getByRole('button',{name:'Continue with Google'}).waitFor()
 assert.equal(await dialog.locator('input').count(),0)
 assert.equal(await dialog.getByText(/GitHub/).count(),0)
 await page.keyboard.press('Escape')
 if (prompt==='Build a custom app') {
   await home.fill(prompt)
   await home.press('Enter')
   await chat.getByRole('button',{name:'Use A',exact:true}).click()
   await frame.locator('[data-el="hero-title"]').waitFor()
   const input=chat.getByRole('textbox',{name:'Describe a website change'})
   await input.click()
   const rail=chat.locator('.os-composer-suggestions')
   await rail.waitFor()
   const pills=rail.getByRole('button')
   const labels=await pills.allTextContents()
   assert.deepEqual(labels,['Add Hero Subtitle','Complete Brand Kit','Add Brand Mark','Add Footer Brand'])
   assert.equal(new Set(await pills.evaluateAll(buttons=>buttons.map(b=>b.offsetTop))).size,1)
   await rail.hover()
   await page.mouse.wheel(0,50)
   await chat.locator('[data-overflow-left="true"][data-overflow-right="true"]').waitFor()
   if(name==='Add Hero Subtitle' && process.env.SCREENSHOT_DIR) await chat.locator('[data-builder-composer]').screenshot({path:process.env.SCREENSHOT_DIR+'/custom-app-composer.png'})
   const previous=(await project()).current
   await rail.getByRole('button',{name,exact:true}).click()
   assert.match(await input.inputValue(),/subtitle|logo|footer/i)
   assert.equal((await project()).current,previous)
   await input.press('Enter')
   if(name==='Add Hero Subtitle'){
     const question=chat.getByRole('textbox',{name:'Your answer'}),editor=page.getByRole('textbox',{name:/Edit text for Hero subtitle/i});await Promise.race([question.waitFor(),editor.waitFor()]);assert.equal((await project()).current,previous)
     if(await question.isVisible()){await question.fill('New owner copy');await chat.getByRole('button',{name:'Save',exact:true}).last().click();await chat.getByRole('button',{name:'Submit answer'}).click()}else{assert((await chat.innerText()).includes('What exact text should be used for Hero Subtitle?'));await editor.fill('New owner copy');await editor.press('Enter')}
     await frame.locator('[data-el="hero-subtitle"]').filter({hasText:'New owner copy'}).waitFor()
   } else if(name==='Add Footer Brand'){
     const editor=page.getByRole('textbox',{name:/Edit text for Footer brand/i})
     await editor.fill('New owner copy');await editor.press('Enter')
     await frame.locator('[data-el="footer-brand"]').filter({hasText:'New owner copy'}).waitFor()
   } else {
     await chat.getByRole('region',{name:'Brand Kit workflow'}).waitFor()
     assert.equal((await project()).current,previous)
   }
   assert.deepEqual(errors,[])
   console.log('PASS custom app pill scroll, prefill and editor',name)
   return
 }
 await home.fill(prompt)
 await home.press('Enter')
 await chat.getByRole('button',{name:'Use A',exact:true}).click()
 await chat.getByText(/What is the exact public business/).last().waitFor()
 await answer(name)
 await chat.getByText(/What (?:services|products) may the public/).last().waitFor()
 await answer(offer)
 await chat.getByText(/What public contact method/).last().waitFor()
 await answer('Contact clinic@example.invalid')
 await chat.getByRole('button',{name:/Clean blue and white/}).last().click()
 await chat.getByRole('button',{name:'Generate Plan',exact:true}).last().click()
 const approve=chat.getByRole('button',{name:'Approve & Build',exact:true})
 await approve.waitFor()
 await page.reload()
 await approve.waitFor()
 const plan=(await project()).messages.at(-1).localBuildPlan
 assert.equal(plan.evidenceDigest,runAdvisoryPlan(plan.binding.input).evidence.receiptDigest)
 await approve.click()
 await frame.getByRole('heading',{level:1,name}).waitFor()
 await frame.locator('[data-el=hero-cta]').click();await frame.locator('[data-el=about-body]').waitFor();assert.equal(await frame.locator('[data-el=about-body]').innerText(),offer)
 await frame.locator('[data-el=brand]').click();await frame.getByRole('heading',{level:1,name}).waitFor()
 const input=chat.getByRole('textbox',{name:'Describe a website change'})
 await input.fill('Set the headline to “Care for everyone”')
 await input.press('Enter')
 await frame.getByRole('heading',{level:1,name:'Care for everyone'}).waitFor()
 await page.reload()
 await frame.getByRole('heading',{level:1,name:'Care for everyone'}).waitFor()
 if(prompt.includes('doctor')){
   await page.getByRole('button',{name:'Responsive layout check'}).click()
   const nav=page.getByRole('navigation',{name:'Dependency map hierarchy'})
   await nav.getByRole('button').first().click()
   await page.locator('[data-map-child="group-general-dojo"]').getByRole('button',{name:'Open sub-map'}).click()
   await page.locator('[data-map-inspect="leaf-dojo-release"]').click()
   const requirements=page.getByRole('navigation',{name:'Requirements to review'})
   await requirements.getByRole('button',{name:'Dashboard entry page'}).click()
   await requirements.getByRole('button',{name:'Owner dashboard authentication and roles'}).waitFor()
 }
 assert.deepEqual(errors,[])
 assert.deepEqual(api.filter(path=>path!=='/api/ai/status'),[])
 console.log(prompt,'PASS static staging sign-in UI, questionnaire, Node receipt parity, reload, approval, build, edit and reload')
} catch(e) {
 console.error(errors,api,(await page.locator('body').innerText()).slice(-1000))
 throw e
} finally {await ctx.close()}
}
try {
 for (const label of ['Add Hero Subtitle','Add Footer Brand','Add Brand Mark','Complete Brand Kit']) await check('Build a custom app',label)
 await check('Build a doctor website','Example Clinic Synthetic','Synthetic public wellness services')
 await check('Build a service website','Example Garden','Garden maintenance')
 await check('Build a product catalog website','Example Stationery','Handmade journals')
} finally {await browser.close()}
