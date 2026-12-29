import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile, mkdir } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { documentFor, original, assets } from '../src/builderData.ts'
import { attachModuleToSite, createDefaultModule } from '../src/modules.ts'
import { measureResponsiveLayout, RESPONSIVE_WIDTHS } from '../src/responsiveVerification.ts'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const fixture={...structuredClone(original),buildPhase:'compiled',styles:{'pricing-grid':{gridColumns:'3'},'journeys-grid':{gridColumns:'3'}}}
let all=fixture
for(const type of ['store','blog','booking','services','app-workspace','newsletter','pricing','faq']) all=attachModuleToSite(all,createDefaultModule(type))
all={...all,activePageId:'home'}
const exportHtml=documentFor(all, assets.map(a=>'/'+a.replace(/^\//,'')), {exportMultiPage:true})
const server=createServer(async(req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname
 if (p==='/fixture.html') {res.setHeader('Content-Type','text/html');res.end(exportHtml);return}
 const file=p==='/'||p==='/builder'?'dist/index.html':'dist'+p
 try{const b=await readFile(resolve(file));res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'})[extname(file)]||'application/octet-stream');res.end(b)}
 catch{res.statusCode=404;res.end('Not found')}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port
const packaged=process.env.CHROMIUM_MODULE?(await import(process.env.CHROMIUM_MODULE)).default:null
const browser=await chromium.launch({headless:true,...(packaged?{executablePath:await packaged.executablePath(),args:packaged.args}:process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})})
const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce',hasTouch:true})
let external=0;const errors=[]
await ctx.route('**/*',async r=>new URL(r.request().url()).origin===base?r.continue():(++external,r.abort()))
await ctx.addInitScript(site=>{
 if(window!==window.top||!location.pathname.startsWith('/builder'))return
 const override=sessionStorage.getItem('responsive-test-next');if(override){site=JSON.parse(override);sessionStorage.removeItem('responsive-test-next')}
 if(override||!localStorage.getItem('ourstudio.guest.projects.v2')){localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'responsive-fixture',name:'Northline',updatedAt:'fixture',versions:[{site,label:'Fixture'}],current:0,messages:[]}]))
 localStorage.setItem('ourstudio.guest.activeProject.v2','responsive-fixture')}
},fixture)
try {
 const standalone=await ctx.newPage();standalone.on('pageerror',e=>errors.push(e.message));await standalone.goto(base+'/fixture.html')
 const allChecks=[]
 for(const width of RESPONSIVE_WIDTHS){
  await standalone.setViewportSize({width,height:900})
  const checks=await standalone.evaluate(({fn,width})=>{
    const __name=f=>f;const measure=eval('('+fn+')')
    const pages=[...document.querySelectorAll('[data-export-page]')]
    return pages.map(p=>{pages.forEach(q=>q.style.display=p===q?'block':'none');p.querySelectorAll('details').forEach(d=>d.open=true);return {page:p.dataset.exportPage,width,issues:measure(document)}})
  },{fn:measureResponsiveLayout.toString(),width})
  allChecks.push(...checks)
 }
 console.log('all standalone issues',JSON.stringify(allChecks.filter(c=>c.issues.length),null,2))
 assert.equal(allChecks.length,all.pages.length*RESPONSIVE_WIDTHS.length)
 // Negative control deliberately creates an overflow. Geometry verifier must reject it.
 await standalone.evaluate(()=>{document.querySelector('[data-export-page]').style.display='block';document.querySelector('h1').style.minWidth='3000px'})
 assert((await standalone.evaluate(fn=>{const __name=f=>f;return eval('('+fn+')')(document)},measureResponsiveLayout.toString())).length>0)
 await standalone.setViewportSize({width:390,height:900})
 await standalone.evaluate(()=>{document.querySelectorAll('[data-export-page]').forEach(p=>p.style.display=p.dataset.exportPage==='pricing'?'block':'none');const cards=document.querySelectorAll('.plan-card');cards[1].style.transform='translateY(-200px)';cards[0].style.height='65px';cards[0].style.overflow='hidden'})
 const negatives=await standalone.evaluate(fn=>{const __name=f=>f;return eval('('+fn+')')(document)},measureResponsiveLayout.toString())
 assert(negatives.some(i=>i.kind==='overlap'),'sibling overlap rejected')
 assert(negatives.some(i=>i.kind==='clipping'),'clipped text rejected')
 await standalone.close()
 const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/builder?project=responsive-fixture')
 const frame=page.frameLocator('iframe[title$="website preview"]')
 await frame.getByRole('heading',{level:1}).waitFor()
 const geometry=await page.evaluate(()=>['header','#studio-chat-dock','.os-studio-preview','iframe[title$="website preview"]'].map(sel=>{const r=document.querySelector(sel).getBoundingClientRect();return {w:r.width,h:r.height}}))
 console.log('desktop geometry',geometry)
 assert(Math.abs(geometry[0].h-69)<1 && Math.abs(geometry[1].w-403.1875)<1 && Math.abs(geometry[2].w-1036.796875)<1 && Math.abs(geometry[3].h-707)<1,'preserve benchmark desktop geometry')

 await page.getByRole('button',{name:'Responsive layout check'}).waitFor()
 await page.waitForFunction(()=>['verified','failed'].includes(document.querySelector('[aria-label="Responsive layout check"]')?.dataset.responsiveStatus),{},{timeout:20000}).catch(()=>{})
 const runtimeStatus=await page.getByRole('button',{name:'Responsive layout check'}).getAttribute('data-responsive-status');console.log('runtime leaf',runtimeStatus);assert.equal(runtimeStatus,'verified');assert.equal((await page.getByRole('button',{name:'Responsive layout check'}).innerText()).trim(),'')
 await page.getByRole('button',{name:'Preview device: desktop'}).click()
 await page.getByRole('menuitemradio',{name:'Mobile'}).click()
 await frame.getByRole('button',{name:'Website menu'}).click()
 await frame.getByRole('link',{name:'Pricing',exact:true}).click()
 const pricegrid=frame.locator('.plans')
 await pricegrid.waitFor()
 const cardColumns=await pricegrid.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)
 assert.equal(cardColumns,1)
 await page.getByRole('button',{name:'Preview device: mobile'}).click()
 await page.getByRole('menuitemradio',{name:'Tablet'}).click()
 assert.equal(await pricegrid.evaluate(async el=>{for(let i=0;i<20;i++){if(getComputedStyle(el).gridTemplateColumns.split(' ').length===2)return 2;await new Promise(r=>setTimeout(r,40))}return getComputedStyle(el).gridTemplateColumns.split(' ').length}),2)
 await page.getByRole('button',{name:'Preview device: tablet'}).click()
 await page.getByRole('menuitemradio',{name:'Desktop'}).click()
 assert.equal(await pricegrid.evaluate(async el=>{for(let i=0;i<20;i++){if(getComputedStyle(el).gridTemplateColumns.split(' ').length===3)return 3;await new Promise(r=>setTimeout(r,40))}return getComputedStyle(el).gridTemplateColumns.split(' ').length}),3)
 await page.getByRole('button',{name:'Preview device: desktop'}).click()
 await page.getByRole('menuitemradio',{name:'Mobile'}).click()
 assert.equal(await pricegrid.evaluate(el=>el.scrollWidth<=el.clientWidth+2),true)
 const screenshotDir=process.env.SCREENSHOT_DIR
 if(screenshotDir){await mkdir(screenshotDir,{recursive:true});await frame.locator('.plans').first().screenshot({path:screenshotDir+'/pricing-cards.png'})}
 for(const width of [1440,1024,768,390,320]){
   await page.setViewportSize({width,height:900})
   await frame.locator('.plans').waitFor()
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   assert(await frame.locator('.plans').evaluate(el=>el.scrollWidth<=el.clientWidth+2))
   if(width<1024){
     const dock=page.getByRole('button',{name:'Open chat'})
     assert(await dock.isVisible())
     await dock.focus();await page.keyboard.press('Space')
     assert(await page.getByRole('button',{name:'Collapse chat'}).isVisible())
     assert(await page.getByRole('button',{name:'Capabilities',exact:true}).isVisible())
     assert(await page.locator('iframe[title$="website preview"]').isVisible())
     const b=await page.locator('iframe[title$="website preview"]').boundingBox()
     assert(b&&b.height>50)
     if(screenshotDir&&width===390)await page.screenshot({path:screenshotDir+'/mobile-chat.png'})
     await page.getByRole('button',{name:'Collapse chat'}).click()
     if(screenshotDir&&width===390)await page.screenshot({path:screenshotDir+'/mobile-preview.png'})
   }
 }
 await page.setViewportSize({width:1440,height:900})
 const setFixture=async site=>{
   await page.evaluate(site=>sessionStorage.setItem('responsive-test-next',JSON.stringify(site)),site)
   await page.reload()
   await page.getByRole('button',{name:'Responsive layout check'}).waitFor()
 }
 await setFixture(all)
 await page.waitForFunction(()=>['verified','failed'].includes(document.querySelector('[aria-label="Responsive layout check"]')?.dataset.responsiveStatus),{},{timeout:15000})
 console.log('all capabilities runtime',await page.getByRole('button',{name:'Responsive layout check'}).innerText())
 assert.equal(await page.getByRole('button',{name:'Responsive layout check'}).getAttribute('data-responsive-status'),'verified')
 await setFixture({...fixture,styles:{...fixture.styles,'hero-title':{transform:'translateX(1000px)'}}})
 await page.getByRole('button',{name:'Responsive layout check'}).evaluate(e=>{if(e.dataset.responsiveStatus==='verified')throw Error('Stale layout receipt')})
 await page.waitForFunction(()=>document.querySelector('[aria-label="Responsive layout check"]')?.dataset.responsiveStatus==='failed',{},{timeout:15000}).catch(async e=>{console.log('negative actual status',await page.getByRole('button',{name:'Responsive layout check'}).innerText(),await frame.locator('h1').evaluate(el=>({style:el.getAttribute('style'),rect:el.getBoundingClientRect().toJSON()})));throw e})
 await page.getByRole('button',{name:'Responsive layout check'}).click()
 const failureDetails=page.getByRole('complementary',{name:'Dependency details'}).locator('[data-map-inspector-issues]')
 await failureDetails.locator('summary').click()
 await failureDetails.locator('div').filter({hasText:/^RESPONSIVE_GEOMETRY_FAIL$/}).first().waitFor()
 assert(await page.getByRole('button',{name:'Recheck rendered layout'}).isVisible())
 await page.getByRole('button',{name:'Publish site'}).click()
 await page.getByRole('dialog',{name:'Publish site'}).getByText('Responsive layout must pass the rendered browser check for this exact version.').waitFor().catch(async error=>{console.log('Blocked publish visible state',await page.getByRole('dialog',{name:'Publish site'}).innerText());throw error})
 assert(!await page.getByRole('button',{name:'Publish live link'}).count(),'no live publish action with invalid layout')
 if(screenshotDir)await page.getByRole('dialog',{name:'Publish site'}).screenshot({path:screenshotDir+'/publish-responsive-blocked.png'})
 await page.getByRole('dialog',{name:'Publish site'}).getByRole('button',{name:'Fix',exact:true}).click()
 await page.getByRole('dialog',{name:'Publish site'}).waitFor({state:'hidden'})
 await page.getByRole('region',{name:'Compiler dependency map'}).waitFor()

 console.log('errors',errors,'external requests blocked',external)
 assert.deepEqual(errors,[])
 assert.deepEqual(allChecks.filter(c=>c.issues.length),[])
 console.log('PASS',allChecks.length,'exported page/width geometry checks and real nested preview reflow, keyboard-expandable mobile chat')
}finally{await browser.close();server.close()}
