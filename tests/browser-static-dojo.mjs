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
 await home.fill(prompt)
 await home.press('Enter')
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
 assert.equal(await frame.locator('[data-el="about-body"]').innerText(),offer)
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
 await check('Build a doctor website','Example Clinic Synthetic','Synthetic public wellness services')
 await check('Build a service website','Example Garden','Garden maintenance')
 await check('Build a product catalog website','Example Stationery','Handmade journals')
} finally {await browser.close()}
