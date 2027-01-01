const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const packaged=process.env.CHROMIUM_MODULE?(await import(process.env.CHROMIUM_MODULE)).default:null
import assert from 'node:assert/strict'
import express from 'express'
import {original,documentFor,assets} from '../src/builderData.ts'
import {buildCapabilityPreview} from '../src/capabilityInstallFlow.ts'
process.env.NODE_ENV='production'
const listen=express.application.listen
let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,...(packaged?{executablePath:await packaged.executablePath(),args:packaged.args}:{executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})})
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const blocked=[],calls=[],errors=[]
 await context.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url())
   if(u.origin!==base&&u.protocol!=='data:'&&u.protocol!=='about:'){blocked.push(u.hostname);return route.abort()}
   if(u.pathname.startsWith('/api/'))calls.push([u.pathname,req.method(),req.postData()])
   return route.continue()
 })
 await context.addInitScript(site=>{
  if(window!==window.top||localStorage.getItem('ourstudio.guest.activeProject.v2')==='proj-cap-test')return
  localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'proj-cap-test',name:'Fixture',updatedAt:'fixture',versions:[{site,label:'Original'}],current:0,messages:[]}]))
  localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({dismissed:true,completed:false,lastChapter:0}));localStorage.setItem('ourstudio.guest.activeProject.v2','proj-cap-test')
 },original)
 const page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message))
 await page.goto(base+'/builder?project=proj-cap-test')
 await page.frameLocator('iframe[title$="website preview"]').getByRole('heading',{level:1}).waitFor()
 const snapshot=()=>page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id==='proj-cap-test');return p.versions[p.current]})
 const ask=async text=>{const composer=page.getByRole('textbox',{name:'Describe a website change'});await composer.click();await composer.fill(text);if(await composer.inputValue()!==text)await composer.fill(text);await page.getByRole('button',{name:'Send prompt'}).click()}
 const card=()=>page.getByRole('region',{name:'Capability questions'})
 const form=async(values,selects={})=>{
  await card().waitFor()
  for(const [name,value] of Object.entries(values))await card().locator('[name="'+name+'"]').fill(value)
  for(const [name,value] of Object.entries(selects))await card().locator('[name="'+name+'"]').selectOption(value)
 }
 await ask('Add store')
 await card().waitFor()
 assert.equal((await snapshot()).site.modules?.length??0,0)
 assert.equal(await page.locator('[data-dependency-state=waiting] svg').count(),0);assert.equal(await card().count(),1)
 await form({name:'Test catalog',slug:'test-catalog',heading:'Explicit catalog',subtitle:'One real fixture item',currency:'$',shippingNote:'Pickup',productName:'Test item',productCategory:'General',productPrice:'25.50',description:'Fixture item description'},{checkoutMode:'cart',inStock:'yes',placeholder:'neutral'})
 await page.evaluate(()=>{window.__fixtureStorageSet=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new Error('fixture quota')}})
 await card().getByRole('button',{name:'Add store preview'}).click()
 await card().getByRole('alert').filter({hasText:/Local storage is full or unavailable/}).waitFor()
 assert.equal((await snapshot()).site.modules?.length??0,0)
 await page.evaluate(()=>{Storage.prototype.setItem=window.__fixtureStorageSet;delete window.__fixtureStorageSet})
 await card().getByRole('button',{name:'Add store preview'}).click()
 await page.getByText(/Store preview added/).waitFor()
 await page.frameLocator('iframe[title$="website preview"]').getByText('Test item',{exact:true}).waitFor()
 assert.equal((await snapshot()).site.modules[0].data.products[0].price,25.5)
 assert.equal((await snapshot()).site.title,original.title)
 const frame=page.frameLocator('iframe[title$="website preview"]')
 await frame.getByRole('button',{name:'Add to cart'}).click()
 await frame.getByRole('button',{name:'Preview checkout'}).click()
 await frame.getByText(/No order or payment was made/).waitFor()
 await ask('Add booking')
 await form({name:'Test booking',slug:'test-booking',heading:'Appointments',subtitle:'Explicit service',timezone:'America/Chicago',serviceName:'Consultation',duration:'30 minutes',price:'$25',provider:'Fixture staff',description:'Fixture description',timeSlots:'10:00 AM\n11:30 AM'})
 await card().getByRole('button',{name:'Add booking preview'}).click()
 await page.getByText(/Booking preview added/).waitFor()
 await page.frameLocator('iframe[title$="website preview"]').getByText('Consultation',{exact:true}).waitFor()
 assert.equal((await snapshot()).site.modules.length,2)
 await ask('Add contact')
 await form({buttonLabel:'Contact fixture'},{method:'email'})
 await card().locator('[name=destination]').fill('public@example.invalid')
 await card().getByRole('checkbox').check()
 await card().getByRole('button',{name:'Add contact preview'}).click()
 await page.getByText(/Contact link preview added/).waitFor()
 assert.equal((await snapshot()).site.linkOverrides['header-cta'],'mailto:public@example.invalid')
 await page.getByRole('button',{name:'Publish site'}).click()
 await page.getByText(/Store preview is not connected/).waitFor()
 assert.equal(await page.getByRole('dialog',{name:'Publish site'}).count(),0)
 await ask('Remove Test catalog')
 await page.getByRole('button',{name:'Confirm remove preview'}).waitFor()
 assert.equal((await snapshot()).site.modules.length,2)
 await page.getByRole('button',{name:'Confirm remove preview'}).click()
 await page.getByText(/Preview removed. Its local data/).waitFor()
 assert.deepEqual((await snapshot()).site.modules.map(m=>m.id),['test-booking'])
 assert((await snapshot()).capabilityBindings.archive.some(row=>row.binding.id==='test-catalog'))
 await page.reload()
 await page.frameLocator('iframe[title$="website preview"]').locator('body').waitFor()
 assert.deepEqual((await snapshot()).site.modules.map(m=>m.id),['test-booking'])
 assert.equal((await snapshot()).site.title,original.title)
 assert(calls.every(c=>c[0]==='/api/axiom/status'&&c[1]==='GET'&&c[2]===null))
 assert.deepEqual(errors,[])
 // Additional fixture: the exported renderer's local preview carts scope even
 // identical product IDs to their own section. No checkout or export action.
 const fixtureAnswers={kind:'store',name:'First',slug:'first',heading:'First catalog',subtitle:'Synthetic',currency:'$',shippingNote:'Pickup',checkoutMode:'cart',productName:'First product',productCategory:'General',productPrice:'20',description:'Synthetic',inStock:'yes',placeholder:'neutral'}
 const first=buildCapabilityPreview(original,undefined,'local','cart-scope',fixtureAnswers)
 const second=buildCapabilityPreview(first.site,first.bindings,'local','cart-scope',{...fixtureAnswers,name:'Second',slug:'second',heading:'Second catalog',productName:'Second product'})
 const localRender=await context.newPage();localRender.on('pageerror',e=>errors.push(e.message))
 await localRender.goto(base)
 await localRender.setContent(documentFor({...second.site,activePageId:'modpage-first'},assets.map(a=>base+'/'+a),{exportMultiPage:true}))
 const s1=localRender.locator('[data-module-id="first"]'),s2=localRender.locator('[data-module-id="second"]')
 await s1.getByRole('button',{name:'Add to cart'}).click()
 assert.equal(await s1.locator('[data-cart-count]').innerText(),'1')
 assert.equal(await s2.locator('[data-cart-count]').innerText(),'0')
 assert.deepEqual(errors,[])
 await localRender.close()
 console.log('PASS actual production entry and Chromium: explicit store/booking/contact questionnaires, truthful demo checkout, original content preserved, release blocked, confirm removal archives configuration and local reload retains project, zero AI POST/provider calls, external hosts blocked='+new Set(blocked).size)
}finally{if(browser)await browser.close();server.close()}
