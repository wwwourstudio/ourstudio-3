const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile,mkdir} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {original} from '../src/builderData.ts'
import {createDefaultModule,attachModuleToSite} from '../src/modules.ts'
const server=createServer(async(req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname
 const file=p==='/'||p==='/builder'?'dist/index.html':'dist'+p
 try {const b=await readFile(resolve(file));res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'})[extname(file)]||'application/octet-stream');res.end(b)}
 catch {res.statusCode=404;res.end('not found')}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port
const source=attachModuleToSite(original,createDefaultModule('store','Fixture store'))
const packaged=process.env.CHROMIUM_MODULE?(await import(process.env.CHROMIUM_MODULE)).default:null
const browser=await chromium.launch({headless:true,...(packaged?{executablePath:await packaged.executablePath(),args:packaged.args}:{executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})})
let errors=[],calls=[],blocked=[]
try {
 async function makePage(site,id='proj-fixture-a',width=1440){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'})
  await ctx.route('**/*',route=>{
   const url=new URL(route.request().url())
   if(url.origin!==base){blocked.push(url.hostname);return route.abort()}
   if(url.pathname.startsWith('/api/')){calls.push([url.pathname,route.request().method()]);return route.fulfill({status:503,contentType:'application/json',body:'{}'})}
   return route.continue()
  })
  await ctx.addInitScript(({site,id})=>{
   if(window!==window.top)return
   if(localStorage.getItem('ourstudio.guest.activeProject.v2')!==id){
    localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id,name:'Fixture',updatedAt:'fixture',versions:[{site,label:'Initial'}],current:0,messages:[]}]))
    localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({dismissed:true,completed:false,lastChapter:0}))
    localStorage.setItem('ourstudio.guest.activeProject.v2',id)
   }
  },{site,id})
  const page=await ctx.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message))
  await page.goto(base+'/builder?project='+id)
  await page.frameLocator('iframe[title$="website preview"]').locator('body').waitFor()
  return {ctx,page}
 }
 async function openMap(page){
  await page.getByRole('button',{name:'Expand diagnostics panel'}).click()
  await page.getByRole('button',{name:'Show map'}).first().click()
  const map=page.locator('[data-dependency-map="true"]')
  await map.getByText('Dependency Map',{exact:true}).waitFor()
  // A diagnostic may now focus its exact failing leaf. Root inventory is reached via the actual hierarchy.
  await map.getByRole('navigation',{name:'Dependency map hierarchy'}).getByRole('button').first().click()
  const closeDetails=map.getByRole('button',{name:'Close dependency details'})
  if(await closeDetails.isVisible())await closeDetails.click()
  await map.getByText(/Rendered element graph ·/).waitFor()
  return map
 }
 const a=await makePage(source)
 const map=await openMap(a.page)
 assert.equal(await map.getByRole('button',{name:'Compile',exact:true}).count(),1)
 assert.equal(await map.getByRole('complementary',{name:'Dependency details'}).count(),0)
 assert.equal(await map.locator('[data-map-fix-current=true]').isVisible(),true)
 if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await a.page.screenshot({path:process.env.SCREENSHOT_DIR+'/map-desktop-initial.png'})}
 const inventory=map.locator('[data-graph-inventory]')
 const tally=await inventory.locator(':scope > summary').innerText()
 assert.match(tally,/\d+ instances \/ \d+ reusable definitions/)
 const counts=tally.match(/(\d+) instances \/ (\d+)/)
 assert(+counts[1]>+counts[2]&&+counts[1]>100)
 async function inspectHeader(map){
   const inv=map.locator('[data-graph-inventory]')
   await inv.locator(':scope > summary').click()
   const home=inv.locator(`[data-graph-tree-node='${JSON.stringify(['home','element:body',0])}']`)
   await home.locator(':scope > div').getByRole('button',{name:'Expand body',exact:true}).click()
   const h=home.locator(`[data-graph-tree-node='${JSON.stringify(['home','element:header',0])}']`)
   await h.getByRole('button',{name:'header',exact:true}).click()
   await h.locator(':scope > details[data-parameter-disclosure] > summary').click()
   const header=h.locator('[data-graph-instance]').first()
   await header.locator(':scope > summary').click()
   await header.getByText('CSS & layout',{exact:true}).click()
   assert(await header.getByText('Rendered inline CSS',{exact:true}).isVisible())
   return header
 }
 await map.locator('[data-dep-card="group-app-core"]').getByRole('button').first().click()
 await map.getByRole('complementary',{name:'Dependency details'}).waitFor()
 await map.getByRole('button',{name:'Close dependency details'}).click()
 assert.equal(await map.getByRole('complementary',{name:'Dependency details'}).count(),0)
 const header=await inspectHeader(map)
 const recipe=await header.getAttribute('data-graph-recipe')
 await header.getByText(/Matching stylesheet declarations/).click()
 assert(await header.getByText(/height|padding/).count()>0)
 // Exact template identity remains invariant when the instance parameter values change.
 const b=await makePage({...source,styles:{...source.styles,header:{padding:'24px',backgroundColor:'#222222'}},textOverrides:{...source.textOverrides,brand:'Different brand'}},'proj-fixture-b')
 const map2=await openMap(b.page)
 const header2=await inspectHeader(map2)
 assert.equal(await header2.getAttribute('data-graph-recipe'),recipe)
 assert.equal(await header2.locator('[data-writable-css=padding] input').inputValue(),'24px')
 // Simple view defaults to exact saved values and canonical CSS labels.
 assert.equal(await header2.getByRole('button',{name:'Simple',exact:true}).getAttribute('aria-pressed'),'true')
 const padding=header2.locator('[data-writable-css=padding] input')
 const background=header2.locator('[data-writable-css="background-color"] input')
 assert.equal(await background.inputValue(),'#222222')
 assert(await header2.locator('input[readonly]').count()>0)
 await padding.fill('24px; color: red')
 await header2.getByRole('button',{name:'Save padding',exact:true}).click()
 await header2.getByRole('alert').waitFor()
 assert.equal(await b.page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0].versions.length),1)
 await padding.fill('22px')
 await header2.getByRole('button',{name:'Save padding',exact:true}).click()
 // Versioned, exact saved style path only. The renderer recipe remains stable.
 await b.page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0];return p.versions.at(-1).site.styles.header.padding==='22px'&&p.versions.length===2})
 assert.equal(await header2.getAttribute('data-graph-recipe'),recipe)
 await header2.getByRole('button',{name:'Code',exact:true}).click()
 assert.equal(await header2.getByRole('button',{name:'Code',exact:true}).getAttribute('aria-pressed'),'true')
 await header2.getByText(/padding: 22px;/).first().waitFor()
 assert((await header2.locator('pre').first().innerText()).includes('background-color: #222222;'))
 assert.equal(await header2.locator('[data-writable-css]').count(),0)
 await header2.getByRole('button',{name:'Simple',exact:true}).click()
 assert.equal(await header2.locator('[data-writable-css=padding] input').inputValue(),'22px')
 if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await header2.screenshot({path:process.env.SCREENSHOT_DIR+'/map-header-parameters.png'});await b.page.screenshot({path:process.env.SCREENSHOT_DIR+'/graph-map-detail.png'})}
 for(const width of [1440,1024,768,390,320]){
   await b.page.setViewportSize({width,height:900})
   if(width<768){const collapse=b.page.getByRole('button',{name:'Collapse chat',exact:true}); if(await collapse.isVisible())await collapse.click()}
   const box=await map2.boundingBox(); assert(box && box.x>=-1 && box.x+box.width<=width+1,'Map within viewport '+width)
   const horizontal=await map2.evaluate(el=>el.scrollWidth<=el.clientWidth+1)
   assert(horizontal,'Map horizontal overflow '+width)
   if(width===390||width===320){
     await header2.getByRole('button',{name:'Code',exact:true}).click()
     assert(await map2.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Code view overflow '+width)
     await header2.getByRole('button',{name:'Simple',exact:true}).click()
     assert(await map2.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Simple view overflow '+width)
   }
   if(process.env.SCREENSHOT_DIR&&width===390)await b.page.screenshot({path:process.env.SCREENSHOT_DIR+'/map-mobile-detail.png'})
 }
 await b.page.reload(); await b.page.frameLocator('iframe[title$="website preview"]').locator('body').waitFor()
 assert.equal(await b.page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0].versions.at(-1).site.styles.header.padding),'22px')
 const saved=await b.page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0];return {versionCount:p.versions.length,receipt:p.messages.find(m=>m.graphEditExecution)?.graphEditExecution}})
 assert.equal(saved.versionCount,2)
 assert.equal(saved.receipt?.scope.projectId,'proj-fixture-b')
 assert.equal(saved.receipt?.graphVerified,true)
 assert.equal(saved.receipt?.rendererChecked,true)
 assert.equal(saved.receipt?.plan.value,'22px')
 assert.match(saved.receipt?.resultDigest??'',/^[a-f0-9]{64}$/)
 assert.equal(await b.page.frameLocator('iframe[title$="website preview"]').locator('[data-el="header"]').evaluate(el=>el.style.padding),'22px')
 assert.deepEqual(errors,[])
 assert(calls.every(c=>c[0]==='/api/axiom/status'&&c[1]==='GET'))
 console.log('PASS '+tally+'; reusable recipe invariant on CSS/content edit, local reload, 1440/1024/768/390/320 map bounds, no provider requests, blocked external hosts='+new Set(blocked).size)
}finally{await browser.close();server.close()}
