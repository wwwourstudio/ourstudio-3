import assert from 'node:assert/strict'
import express from 'express'
import {generalPlanForSite} from '../src/generalDojoIntent.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,done
const ready=new Promise(r=>done=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();done()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 for(const [width,height,prompt,title,feature] of [
  [390,844,'Build a rental website named "Studio One" with booking','Studio One','rentals'],
  [1440,900,'Build an inventory app with an AI tool and database','Workspace','ai-tool'],
  [320,568,'I want a website with a mysterious new capability','Welcome',null],
  [390,844,'Build a website with a gallery but not payments and maybe booking','Gallery','gallery'],
  [390,844,'A neighborhood bakery website','Welcome',null],
  [1440,900,'Design an editorial purple and orange website for a photography studio named "Lumen House"','Lumen House','gallery'],
  [1440,900,'Build a doctor website','Healthcare',null]
 ]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'})
  const page=await context.newPage(),posts=[],errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(r.request().method()==='POST')posts.push({path:u.pathname,body:r.request().postData()});return r.continue()})
  const saved=()=>page.evaluate(()=>{const ps=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')??'[]');const p=ps.find(p=>p.id===localStorage.getItem('ourstudio.guest.activeProject.v2'));return p?.versions[p.current]?.site})
  try {
   await page.goto(base)
  await page.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor({timeout:30000})
   const home=page.getByRole('textbox',{name:'What would you like to build?'})
   await home.fill(prompt);await page.getByRole('button',{name:'Send prompt',exact:true}).waitFor();assert.equal(await home.inputValue(),prompt);await home.press('Enter')
   await page.getByRole('button',{name:'Use A',exact:true}).click()
   const frame=page.frameLocator('iframe[title$="website preview"]')
   await frame.getByRole('heading',{level:1,name:title,exact:true}).waitFor({timeout:30000})
   await page.waitForFunction(()=>{const ps=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')??'[]');const p=ps.find(p=>p.id===localStorage.getItem('ourstudio.guest.activeProject.v2'));return !!p?.versions[p.current]?.site.dojoIntent},{timeout:20000})
   let site=await saved();let plan=generalPlanForSite(site)
   const receipt=await page.evaluate(()=>{const ps=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'));const p=ps.find(p=>p.id===localStorage.getItem('ourstudio.guest.activeProject.v2'));return p.messages.find(m=>m.localPreviewExecution)?.localPreviewExecution})
   assert(receipt?.verified);assert.equal(receipt.policy,'matrix.local-admission.v1');assert.equal(receipt.device,'local-cpu');assert(/^[a-f0-9]{64}$/.test(receipt.resultDigest))

   assert(plan.nodes.some(n=>n.id==='dashboard'));assert(!plan.releaseReady)
   if(feature)assert(plan.capabilities.includes(feature))
   if(prompt.includes('not payments')){
    assert(site.dojoIntent.excluded.includes('payments'));assert(site.dojoIntent.uncertain.includes('booking'))
    assert(!plan.capabilities.includes('payments'));assert(!plan.capabilities.includes('booking'))
    await page.getByRole('button',{name:'Open chat',exact:true}).click()
    await page.getByText(/Would you like to include Booking/).waitFor()
    const chat=page.getByRole('textbox',{name:'Describe a website change'})
    await chat.fill('add booking to plan');await chat.press('Enter')
    await page.getByText(/Added booking to the plan/).waitFor()
    const answered=generalPlanForSite(await saved())
    assert(answered.nodes.some(n=>n.id==='intent:include:booking'&&n.label.includes('owner answered yes')))
    assert(answered.nodes.some(n=>n.id==='feature:booking'&&n.dependsOn.includes('intent:include:booking')))
    await page.getByRole('button',{name:'Collapse chat',exact:true}).click()
   }
   assert.equal(await frame.locator('img').count(),0)
   assert.equal(await frame.locator('form').count(),0)
   assert(await frame.locator('body').evaluate(e=>e.scrollWidth<=e.ownerDocument.defaultView.innerWidth+1))
   if(prompt.includes('Lumen House')){
     assert.equal(site.previewArt.typeface,'editorial-serif')
     assert((await frame.getByRole('heading',{level:1}).evaluate(e=>getComputedStyle(e).fontFamily)).includes('Georgia'))
     assert.equal(site.previewVisual.status,'provisional')
     await page.screenshot({path:'/tmp/general-dojo-editorial-preview.png'})
   }
   if(prompt.includes('inventory app')){
    const chat=page.getByRole('textbox',{name:'Describe a website change'})
    await chat.fill('add store to plan');await chat.press('Enter')
    await page.getByText('Added store to the plan, including its dashboard and prerequisite requirements. It is not installed or connected yet.',{exact:true}).waitFor()
    site=await saved();plan=generalPlanForSite(site);assert(plan.capabilities.includes('catalog'));assert(plan.capabilities.includes('store'))
    await chat.fill('remove catalog from plan');await chat.press('Enter')
    await page.getByText('Required by another active capability.',{exact:true}).waitFor()
    assert(generalPlanForSite(await saved()).capabilities.includes('catalog'))
    await chat.fill('remove store from plan');await chat.press('Enter')
    await page.getByText('Removed store from the plan. No installed data or endpoints were changed.',{exact:true}).waitFor()
    assert(!generalPlanForSite(await saved()).capabilities.includes('catalog'))
    assert(!generalPlanForSite(await saved()).capabilities.includes('store'))
   }
   if(prompt.includes('inventory app')){
    await page.getByRole('button',{name:'Responsive layout check'}).click()
    const nav=page.getByRole('navigation',{name:'Dependency map hierarchy'})
    await nav.getByRole('button').first().click()
    await page.locator('[data-map-child="group-general-dojo"]').getByRole('button',{name:'Open sub-map'}).click()
    await page.locator('[data-map-child="group-owner-dashboard"]').getByRole('button',{name:'Open sub-map'}).click()
    await page.locator('[data-map-child="leaf-dojo-owner-auth"]').waitFor()
    assert.equal(await page.locator('[data-map-child="leaf-dojo-dashboard--ai-tool--ai-tool-settings"]').count(),1)
    assert.equal(await page.locator('[data-map-child="leaf-dojo-dashboard--store--orders"]').count(),0)
    await page.screenshot({path:'/tmp/general-dojo-dashboard-map.png'})
   }
   if(prompt.includes('doctor')){
     const chat=page.getByRole('complementary',{name:'Studio chat'})
     const custom=async(v)=>{const box=chat.getByPlaceholder('Write your own answer…').last();if(!await box.isVisible())await chat.getByRole('button',{name:'Other',exact:true}).last().click();await box.fill(v);await box.press('Enter')}
     await chat.getByText('Doctor or clinic website: What is the exact public business or practice name?',{exact:true}).last().waitFor({timeout:20000})
     await custom('Example Clinic Synthetic')
     await chat.getByText('Doctor or clinic website: What services may the public website describe? No patient details.',{exact:true}).last().waitFor()
     await custom('Synthetic public wellness services')
     await chat.getByText('Doctor or clinic website: What public contact method should the site display? No private records.',{exact:true}).last().waitFor()
     await custom('Contact clinic@example.invalid')
     await chat.getByRole('button',{name:/Clean blue and white/}).last().click()
     await chat.getByRole('button',{name:'Generate Plan',exact:true}).last().click()
     await chat.getByRole('button',{name:'Approve & Build',exact:true}).click({timeout:20000})
     await frame.getByRole('heading',{level:1,name:'Example Clinic Synthetic'}).waitFor({timeout:20000})
     const p=await page.evaluate(()=>{const ps=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'));return ps.find(p=>p.id===localStorage.getItem('ourstudio.guest.activeProject.v2'))})
     assert(p.messages.at(-1).localBuildReceipt.rows.length===8)
     assert.equal(p.messages.at(-1).localExecution.policy,'matrix.local-admission.v1')
     assert(generalPlanForSite(await saved()).nodes.some(n=>n.id==='dashboard'))
   }
   await page.reload()
   await frame.getByRole('heading',{level:1,name:prompt.includes('doctor')?'Example Clinic Synthetic':title,exact:true}).waitFor({timeout:20000})
   assert(generalPlanForSite(await saved()).nodes.some(n=>n.id==='dashboard'))
   assert.deepEqual(errors,[])
   if(!prompt.includes('doctor'))assert.deepEqual(posts,[])
   else for(const post of posts)assert(!post.body.includes('Build a doctor website'))
   console.log('PASS general preview, exact private save/reload and graph',width,height,prompt,posts.length)
  }catch(e){console.log('FAIL state',width,page.url(),await page.locator('body').innerText().catch(()=>''),JSON.stringify(await saved()),errors,posts);await page.screenshot({path:'/tmp/general-dojo-browser-fail.png'}).catch(()=>{});throw e}
  await context.close()
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
