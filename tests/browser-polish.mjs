const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const packaged = process.env.CHROMIUM_MODULE ? (await import(process.env.CHROMIUM_MODULE)).default : null
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { documentFor, original, assets } from '../src/builderData.ts'

const exportHtml = documentFor(original, assets.map(a => '/'+a.replace(/^\/+/,'')), {exportMultiPage:true})
const server=createServer(async(req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname
 if (p==='/fixture.html') {res.setHeader('Content-Type','text/html');res.end(exportHtml);return}
 const file=p==='/'||p==='/builder' ? 'dist/index.html' : 'dist'+p
 try{const b=await readFile(resolve(file)); res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'})[extname(file)]||'application/octet-stream');res.end(b)}
 catch{res.statusCode=404;res.end('Not found')}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,...(packaged ? {executablePath:await packaged.executablePath(),args:packaged.args} : process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {})})
 const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce',acceptDownloads:true,hasTouch:true})
 const errors=[];const attempted=[];const aiCalls=[]
 await ctx.route('**/*',async route=>{
  const url=new URL(route.request().url())
  if(url.origin!==base){attempted.push(url.hostname);return route.abort()}
  if(url.pathname.startsWith('/api/')){aiCalls.push({path:url.pathname,method:route.request().method(),body:route.request().postData()});return route.fulfill({status:503,contentType:'application/json',body:'{"error":"Mock unavailable"}'})}
  return route.continue()
 })
 await ctx.addInitScript(site=>{
  if (window !== window.top) return
  if(!localStorage.getItem('ourstudio.guest.projects.v2')){
   localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'fixture-northline',name:'Northline',updatedAt:'fixture',versions:[{site,label:'Original website'}],current:0,messages:[]}]))
   localStorage.setItem('ourstudio.guest.activeProject.v2','fixture-northline')
  }
 },original)
 const page=await ctx.newPage(); page.setDefaultTimeout(12000); page.on('pageerror',e=>errors.push(e.message))
 await page.goto(base+'/builder?project=fixture-northline')
 const frame=page.frameLocator('iframe[title$="website preview"]')
 await frame.getByRole('heading',{level:1}).waitFor()
 assert.equal(await frame.getByRole('navigation',{name:'Website'}).isVisible(),true)
 assert.equal(await frame.getByRole('button',{name:'Website menu'}).isVisible(),false)
 const projects=page.getByRole('button',{name:'Northline site switcher'})
 await projects.click()
 await page.getByRole('region',{name:'Sites'}).waitFor()
 assert.equal(await page.getByText('In progress',{exact:true}).isVisible(),true)
 assert.equal(await page.getByText('Published',{exact:true}).isVisible(),true)
 assert.equal(await page.getByText('Sign in to view your live links.',{exact:true}).isVisible(),true)
 assert.equal(await page.getByRole('region',{name:'Sites'}).locator('a[href*="preview="]').count(),0)
 await projects.click()
 const capabilities=page.getByRole('button',{name:'Capabilities',exact:true})
 assert(await capabilities.isVisible())
 await capabilities.click()
 assert.equal(await capabilities.getAttribute('aria-pressed'),'true')
 assert.equal(await page.getByRole('button',{name:'Add Store module',exact:true}).count(),1)
 assert.equal(await page.getByRole('button',{name:'Add FAQ',exact:true}).count(),1)
 await capabilities.click()
 assert.equal(await capabilities.getAttribute('aria-pressed'),'false')
 await page.getByRole('button',{name:'Edit',exact:true}).click()
 await frame.getByRole('heading',{level:1}).click()
 const tools=page.getByRole('button',{name:'Show element tools'})
 await tools.waitFor()
 await tools.click()
 const inspector=page.locator('#studio-element-inspector'); assert.equal(await inspector.getAttribute('aria-hidden'),'false')
 // Existing editor retains the selected inspector while closed for animations, but it must be inert.
 await page.getByRole('button',{name:'Hide element tools'}).click()
 const hiddenInspector=page.locator('#studio-element-inspector[inert][aria-hidden="true"]')
 assert(await hiddenInspector.count()>0)
 const hiddenFocus=await hiddenInspector.first().evaluate(el=>{
   const target=el.querySelector('button,input')
   if(!target)return false
   target.focus()
   return el.contains(document.activeElement)
 })
 assert.equal(hiddenFocus,false)
 await page.getByRole('button',{name:'Exit edit mode',exact:true}).count().then(async n=>{if(n)await page.getByRole('button',{name:'Exit edit mode',exact:true}).click()})
 // The visible Edit control becomes a Save/Done label depending on current source state.
 const editingButton=page.locator('button[aria-pressed="true"]').filter({hasText:/Edit|Save|Done/})
 if(await editingButton.count())await editingButton.first().click()
 const history=page.locator('aside[aria-label="History changelog"]')
 assert.equal(await history.evaluate(el=>el.inert),true)
 await page.getByRole('button',{name:'Preview device: desktop'}).click()
 await page.getByRole('menuitemradio',{name:'Mobile'}).click()
 const menu=frame.getByRole('button',{name:'Website menu'})
 await menu.waitFor()
 assert.equal(await frame.getByRole('navigation',{name:'Website'}).isVisible(),false)
 await menu.focus()
 await page.keyboard.press('Space')
 assert.equal(await menu.getAttribute('aria-expanded'),'true')
 const pricing=frame.getByRole('link',{name:'Pricing',exact:true})
 assert(await pricing.isVisible())
 await pricing.click()
 await frame.locator('#os-site-nav a[data-page-link="pricing"][aria-current="page"]').waitFor({state:'attached'})
 assert.equal(await frame.locator('#os-site-nav a[aria-current="page"]').innerText(),'Pricing')
 assert.equal(await menu.getAttribute('aria-expanded'),'false')
 await menu.click()
 await frame.getByRole('link',{name:'Our story',exact:true}).click()
 await frame.locator('#os-site-nav a[data-page-link="story"][aria-current="page"]').waitFor({state:'attached'})
 assert.equal(await frame.locator('#os-site-nav a[aria-current="page"]').innerText(),'Our story')
 await menu.click()
 await page.keyboard.press('Escape')
 assert.equal(await menu.getAttribute('aria-expanded'),'false')
 assert.equal(await menu.evaluate(el=>el.ownerDocument.activeElement===el),true)
 // The same generated nav must work on standalone exported HTML, without Studio.
 const standalone=await ctx.newPage();standalone.on('pageerror',e=>errors.push(e.message))
 await standalone.setViewportSize({width:320,height:640})
 await standalone.goto(base+'/fixture.html')
 const standaloneMenu=standalone.getByRole('button',{name:'Website menu'})
 await standaloneMenu.waitFor()
 assert.equal(await standalone.getByRole('navigation',{name:'Website'}).isVisible(),false)
 await standaloneMenu.focus()
 await standalone.keyboard.press('Space')
 await standalone.getByRole('link',{name:'Pricing',exact:true}).click()
 assert.equal(await standalone.locator('#os-site-nav a[aria-current="page"]').innerText(),'Pricing')
 assert(standalone.url().includes('#page-pricing'))
 assert.equal(await standaloneMenu.getAttribute('aria-expanded'),'false')
 await standaloneMenu.tap()
 await standalone.getByRole('link',{name:'Our story',exact:true}).tap()
 assert.equal(await standalone.locator('#os-site-nav a[aria-current="page"]').innerText(),'Our story')
 assert.equal(await standaloneMenu.getAttribute('aria-expanded'),'false')
 assert(await standalone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await standalone.close()
 // User layout at actual viewport widths, not just scaled preview.
 await page.getByRole('button',{name:'Preview device: mobile'}).click()
 await page.getByRole('menuitemradio',{name:'Desktop'}).click()
 for(const width of [1440,768,390,320]){
   await page.setViewportSize({width,height:Math.max(700,width/1.6)})
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   await projects.click()
   const box=await page.getByRole('region',{name:'Sites'}).boundingBox()
   assert(box && box.x>=0 && box.x+box.width<=width+1,'menu width at '+width)
   await projects.click()
   if(width<1024){
     if(await page.getByRole('button',{name:'Open chat'}).isVisible()) await page.getByRole('button',{name:'Open chat'}).click()
     assert(await capabilities.isVisible(),'capability at '+width)
     await page.getByRole('button',{name:'Collapse chat',exact:true}).click()
   }
 }
 await page.setViewportSize({width:1440,height:900})
 // Download only; no real publish or provider call.
 await page.getByRole('button',{name:'Publish site'}).click()
 const publish=page.getByRole('dialog',{name:'Publish site'})
 await publish.waitFor()
 assert(await publish.getByRole('button',{name:'Sign in to publish link'}).isVisible())
 await publish.getByText('Connections & checks',{exact:true}).click()
 const downloading=page.waitForEvent('download')
 await publish.getByRole('button',{name:'Download',exact:true}).click()
 const download=await downloading
 assert(download.suggestedFilename().endsWith('.html'))
 await page.getByText(/Downloaded V\d/).first().waitFor()
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0].versions.some(v=>v.published)),false)
 await publish.getByRole('button',{name:'Close publish dialog'}).click()
 assert.equal(await page.getByRole('button',{name:'Publish site'}).getAttribute('aria-busy'),'false')
 assert.deepEqual(errors,[])
 assert(aiCalls.every(c=>['/api/ai/status','/api/release/status'].includes(c.path) && c.method==='GET' && c.body===null),'No private data or generation POST in manual fixture')
 console.log('PASS studio layout 1440/768/390/320, menu groups signed-out honest state, pinned capabilities, inert hidden inspector/history, mobile preview and standalone export navigation keyboard/touch-sized controls, exact routes and active page markers, HTML download leaves release state untouched, no browser exceptions. External hosts blocked:',new Set(attempted).size)
}finally{if(browser)await browser.close();server.close()}
