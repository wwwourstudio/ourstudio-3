import assert from 'node:assert/strict'
import express from 'express'
import {composeInitialPreviewPair} from '../src/initialPreviewGraph'
import {documentFor} from '../src/builderData'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,readyFn
const ready=new Promise(r=>readyFn=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();readyFn()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const prompt='Build an award-worthy website for a contemporary architectural photography studio called Lumen & Form. Create an art-directed editorial experience with a full-bleed cinematic hero, striking oversized typography, a horizontal Gallery, a distinct Portfolio page, a Services page, a thoughtful About page, a contact page, a distinct logo, and refined motion. Make it visually exceptional and responsive.'
let browser
async function websiteLink(frame,name){
 const toggle=frame.getByRole('button',{name:'Website menu'})
 if(await toggle.isVisible()&&await toggle.getAttribute('aria-expanded')!=='true')await toggle.click()
 await frame.getByRole('navigation',{name:'Website'}).getByRole('link',{name,exact:true}).click()
}
async function checkWidth(frame){
 assert(await frame.locator('body').evaluate(e=>e.scrollWidth<=e.ownerDocument.defaultView.innerWidth+1))
}
try {
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'})
  const page=await context.newPage(),posts=[],errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url())
   if(u.origin!==base)return route.abort()
   if(route.request().method()==='POST')posts.push(u.pathname)
   if(u.pathname==='/test-photography-export')return route.fulfill({status:200,contentType:'text/html',body:documentFor(composeInitialPreviewPair(prompt).a.site,[],{exportMultiPage:true})})
   return route.continue()
  })
  await page.goto(base)
  await page.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor({timeout:30000})
  const input=page.getByRole('textbox',{name:'What would you like to build?'})
  await input.fill(prompt);await input.press('Enter')
  const choices=page.getByRole('radiogroup',{name:'Preview draft direction'})
  await choices.waitFor({timeout:30000});const skip=page.getByRole('button',{name:'Skip',exact:true});if(await skip.isVisible())await skip.click();await choices.getByRole('radio').first().click()
  const frame=page.frameLocator('iframe[title$="website preview"]')
  await frame.getByRole('heading',{level:1,name:'Architecture, framed by light.',exact:true}).waitFor({timeout:30000})
  assert.equal(await frame.locator('main [data-section-id]').count(),4)
  await page.locator('[data-responsive-status=verified]').waitFor({timeout:30000})
  assert.match(await frame.locator('[data-el=brand]').innerText(),/Lumen & Form/)
  assert.equal(await frame.locator('[data-preview-cinematic=true]').count(),1)
  assert(await frame.locator('[data-preview-grid-mode=horizontal]').evaluate(e=>e.scrollWidth>e.clientWidth))
  assert.equal(await frame.locator('[data-preview-generated-logo="aperture"]').count(),2)
  assert.equal(await frame.locator('[data-preview-frame]').count(),3)
  assert(await frame.getByText('Original illustrations of the portfolio layout', {exact:false}).isVisible())
  assert((await frame.locator('[data-el="about-body"]').innerText()).trim().length>10)
  assert((await frame.locator('[data-el="contact-body"]').innerText()).includes('pending'))
  assert.equal(await frame.locator('img,form').count(),0)
  await checkWidth(frame)
  if(process.env.SCREENSHOT_DIR)await page.screenshot({path:process.env.SCREENSHOT_DIR+'/photo-builder-'+width+'.png',fullPage:true})
  await frame.locator('[data-el="hero-cta"]').click()
  await frame.getByRole('heading',{name:'Gallery',exact:true}).waitFor()
  assert.equal(await frame.locator('[data-preview-frame]').count(),6);await checkWidth(frame)
  await websiteLink(frame,'Services');await frame.getByRole('heading',{name:'Services',exact:true}).waitFor()
  assert((await frame.locator('[data-el="about-body"]').innerText()).includes('Service details are pending'));await checkWidth(frame)
  await websiteLink(frame,'Portfolio');await frame.getByRole('heading',{name:'Portfolio',exact:true}).waitFor()
  assert.equal(await frame.locator('[data-preview-frame]').count(),6);await checkWidth(frame)
  await websiteLink(frame,'About');await frame.getByRole('heading',{name:'About',exact:true}).waitFor()
  assert.equal(await frame.locator('[data-preview-original-art="about-study"]').count(),1)
  assert((await frame.locator('[data-el="about-body"]').innerText()).includes('Light reveals texture'));await checkWidth(frame)
  await websiteLink(frame,'Contact');await frame.getByRole('heading',{name:'Contact',exact:true}).waitFor()
  assert((await frame.locator('[data-el="contact-body"]').innerText()).includes('pending'));await checkWidth(frame)
  await frame.getByRole('link',{name:'Back to the collection'}).click()
  await frame.getByRole('heading',{name:'Gallery',exact:true}).waitFor()
  await websiteLink(frame,'Home');await frame.getByRole('heading',{level:1,name:'Architecture, framed by light.'}).waitFor()
  await page.waitForFunction(()=>{const ps=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')||'[]');const p=ps.find(p=>p.id===localStorage.getItem('ourstudio.guest.activeProject.v2'));return p?.versions[p.current].site.previewComposition==='complete-v2'})
  await page.reload();await frame.getByRole('heading',{level:1,name:'Architecture, framed by light.'}).waitFor({timeout:30000})
  assert.equal(await frame.locator('main [data-section-id]').count(),4)
  assert.match(await frame.locator('[data-el=brand]').innerText(),/Lumen & Form/)
  assert.equal(await frame.locator('[data-preview-cinematic=true]').count(),1)
  assert(await frame.locator('[data-preview-grid-mode=horizontal]').evaluate(e=>e.scrollWidth>e.clientWidth))
  // The actual exporter opens directly to a page slug. All ids stay unique
  // and browser history returns to the previous page without reloading.
  await page.goto(base+'/test-photography-export#page-gallery')
  const gallery=page.locator('[data-export-page="gallery"]')
  await gallery.waitFor({state:'visible'})
  assert.equal(await gallery.locator('[data-preview-frame]').count(),6)
  assert.equal(await page.locator('[data-export-page="home"]').isVisible(),false)
  assert(await page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.length===new Set(ids).size && document.documentElement.scrollWidth<=innerWidth+1}))
  await websiteLink(page,'Contact');await page.locator('[data-export-page="contact"]').waitFor({state:'visible'})
  assert.equal(new URL(page.url()).hash,'#page-contact')
  await page.goBack();await gallery.waitFor({state:'visible'})
  assert.equal(new URL(page.url()).hash,'#page-gallery')
  if(process.env.SCREENSHOT_DIR)await page.screenshot({path:process.env.SCREENSHOT_DIR+'/photo-gallery-'+width+'.png',fullPage:true})
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[])
  console.log(JSON.stringify({width,homeSections:4,dedicatedGalleryFrames:6,brandMark:'aperture',aboutAndContact:true,savedReload:true,directExportRoute:true,historyBack:true,posts:posts.length,errors:errors.length}))
  await context.close()
 }
} finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
