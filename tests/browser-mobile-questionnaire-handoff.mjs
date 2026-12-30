import assert from 'node:assert/strict'
import express from 'express'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen
let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'})
  const page=await context.newPage(),calls=[],errors=[],outbound=[]
  page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==base){outbound.push(u.hostname);return r.abort()}if(r.request().method()==='POST')calls.push({path:u.pathname,body:r.request().postData()});return r.continue()})
  await page.goto(base);await page.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor({timeout:30000})
  const home=page.getByRole('textbox',{name:'What would you like to build?'})
  await home.fill('I want to build a website for a doctor');await home.press('Enter');await page.getByRole('button',{name:'Use A',exact:true}).click()
  const question='Doctor or clinic website: What is the exact public business or practice name?'
  const dock=page.locator('#studio-chat-dock')
  const frame=page.frameLocator('iframe[title$="website preview"]')
  await frame.getByText('Local preview · not published',{exact:true}).waitFor()
  await dock.getByText(question,{exact:true}).last().waitFor({state:'attached',timeout:30000})
  const state=await page.evaluate(()=>({chatDisplay:getComputedStyle(document.querySelector('#studio-chat-dock')).display,toggle:document.querySelector('.os-studio-chat-toggle')?.getAttribute('aria-expanded'),preview:document.querySelector('.os-studio-preview')?.getAttribute('aria-label'),workspace:document.querySelector('.os-studio-workspace')?.className}))
  console.log('Questionnaire DOM / viewport',width,height,JSON.stringify(state))
  assert(await dock.isVisible(),'Questionnaire chat must be visible, not only present in DOM.')
  assert.equal(state.preview,'Live website preview');assert.equal(await page.getByRole('region',{name:'Compiler dependency map'}).count(),0)
  if(width<1024){
   assert.equal(state.toggle,'true')
   // Manual collapse must still work; the fix is not a forced chat overlay.
   await page.getByRole('button',{name:'Collapse chat'}).click();assert(!await dock.isVisible())
   await frame.getByText('Local preview · not published',{exact:true}).waitFor()
   await page.getByRole('button',{name:'Open chat'}).click();assert(await dock.isVisible())
  }
  await dock.getByText(question,{exact:true}).last().waitFor({state:'visible'})
  const custom=async(value)=>{const field=dock.getByPlaceholder('Write your own answer…').last();if(!await field.isVisible())await dock.getByRole('button',{name:'Other',exact:true}).last().click();await field.fill(value);await field.press('Enter')}
  await custom('Synthetic Clinic')
  const next='Doctor or clinic website: What services may the public website describe? No patient details.'
  await dock.getByText(next,{exact:true}).last().waitFor({state:'visible'})
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')||'[]').some(p=>p.messages.some(m=>m.clarifyingQuestions?.some(q=>q.answered==='Synthetic Clinic'))))
  await page.reload()
  await page.locator('[data-studio-route-scene=settled][data-studio-route-view=builder]').waitFor({timeout:30000})
  await dock.getByText(next,{exact:true}).last().waitFor({state:'visible'})
  assert(await dock.isVisible());assert.equal(await page.getByRole('region',{name:'Live website preview'}).count(),1)
  await custom('Synthetic public services')
  await dock.getByText('Doctor or clinic website: What public contact method should the site display? No private records.',{exact:true}).last().waitFor({state:'visible'})
  await custom('public@example.invalid')
  await dock.getByText('Doctor or clinic website: What visual brand or style should the site use?',{exact:true}).last().waitFor({state:'visible'})
  await dock.getByRole('button',{name:/Clean blue and white/}).last().click()
  await dock.getByRole('button',{name:'Generate Plan',exact:true}).last().click()
  const approve=dock.getByRole('button',{name:'Approve & Build',exact:true})
  await approve.waitFor({timeout:30000})
  await page.reload();await approve.waitFor({timeout:30000})
  assert.equal(await page.getByRole('region',{name:'Live website preview'}).count(),1)
  assert.equal(await page.getByRole('region',{name:'Compiler dependency map'}).count(),0)
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  assert.deepEqual(errors,[])
  assert.equal(calls.filter(c=>c.path==='/api/ai/plan').length,2)
  assert(calls.every(c=>c.path==='/api/ai/plan'&&!c.body.includes('public@example.invalid')&&!c.body.includes('Synthetic Clinic')))
  console.log('PASS visible questionnaire, real answers, reload, pending approval and preview',width,height,'blocked origins',new Set(outbound).size)
  await context.close()
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
