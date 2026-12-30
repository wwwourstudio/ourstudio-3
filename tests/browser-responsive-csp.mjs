// Actual app preview and nonce-only hidden geometry frame, built production assets.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { original } from '../src/builderData.ts'
import { attachModuleToSite, createDefaultModule } from '../src/modules.ts'
const { chromium }=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const site={...attachModuleToSite({...structuredClone(original),buildPhase:'compiled',styles:{...original.styles,body:{contrastMode:'auto',backgroundColor:'#ffffff'}}},createDefaultModule('store')),activePageId:'home'}
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname
  const file=path==='/'||path==='/builder'?'dist/index.html':'dist'+path
  try{res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'})[extname(file)]||'application/octet-stream');res.end(await readFile(resolve(file)))}
  catch{res.statusCode=404;res.end('Not found')}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const origin='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE})
try{
  const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
  await ctx.addInitScript(site=>{
    if(window!==top)return
    localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({dismissed:true,completed:false,lastChapter:0}))
    localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'csp-fixture',name:'Responsive CSP',updatedAt:'fixture',versions:[{site,label:'Fixture'}],current:0,messages:[]}]))
    localStorage.setItem('ourstudio.guest.activeProject.v2','csp-fixture')
  },site)
  const page=await ctx.newPage(),inlineCsp=[],errors=[]
  page.on('console',m=>{if(/(?:inline script|script-src)/i.test(m.text())&&/Content Security Policy/i.test(m.text()))inlineCsp.push(m.text())})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(origin+'/builder?project=csp-fixture')
  await page.locator('[data-studio-route-scene="settled"]').waitFor({timeout:30000})
  const frame=page.frameLocator('iframe[title$="website preview"]')
  await frame.getByRole('heading',{level:1}).waitFor()
  await frame.locator('body[data-os-contrast-state]').waitFor()
  const status=page.getByRole('button',{name:'Responsive layout check'})
  await status.waitFor()
  await page.waitForFunction(()=>['verified','failed'].includes(document.querySelector('[aria-label="Responsive layout check"]')?.dataset.responsiveStatus),{},{timeout:20000})
  assert.equal(await status.getAttribute('data-responsive-status'),'verified')
  await page.getByRole('button',{name:'Preview device: desktop'}).click()
  await page.getByRole('menuitemradio',{name:'Mobile'}).click()
  const button=frame.getByRole('button',{name:'Website menu'})
  await button.click()
  assert.equal(await button.getAttribute('aria-expanded'),'true')
  await frame.getByRole('link',{name:'Pricing',exact:true}).click()
  await frame.locator('.plans').waitFor()
  assert.equal(await frame.locator('.plans').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),1)
  await page.waitForFunction(()=>['verified','failed'].includes(document.querySelector('[aria-label="Responsive layout check"]')?.dataset.responsiveStatus),{},{timeout:20000})
  assert.deepEqual(inlineCsp,[],'no blocked inline scripts in real preview or hidden geometry frame')
  assert.deepEqual(errors,[])
  console.log('PASS geometry receipt verified, real contextual contrast and mobile navigation, 0 inline CSP violations, 0 page errors')
}finally{await browser.close();server.close()}
