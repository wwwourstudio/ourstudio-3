import assert from 'node:assert/strict'
import {documentFor,original} from '../src/builderData.ts'
import {contrastRatio} from '../src/branding.ts'
import {createServer} from 'node:http'
import {readFile,mkdir} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
const screens=process.env.SCREENSHOT_DIR
if(screens)await mkdir(screens,{recursive:true})
const fixture=structuredClone(original)
fixture.about=true;fixture.pages=[{id:'home',name:'Home',slug:'home',sections:['about','journeys','hero']}];fixture.activePageId='home';fixture.sections=['about','journeys','hero']
const card='card-'+fixture.journeys[0].id
fixture.styles={...fixture.styles,'section-about':{backgroundColor:'#111111',contrastMode:'auto'},'about-title':{color:'#ff7700'},'section-journeys':{backgroundColor:'#111111',contrastMode:'auto'},[card]:{backgroundColor:'#ffffff',contrastMode:'auto'},'section-hero':{contrastMode:'auto'},header:{backgroundColor:'#ffffff',contrastMode:'auto'},'header-cta':{backgroundColor:'#222222',contrastMode:'auto'}}
const hex=rgb=>'#'+rgb.match(/\d+/g).slice(0,3).map(x=>(+x).toString(16).padStart(2,'0')).join('')
const css=async(el)=>el.evaluate(e=>getComputedStyle(e).color)
const check=async(el,bg)=>{const fg=await css(el),ratio=contrastRatio(hex(fg),bg);assert(ratio>=4.5,fg+' on '+bg+' ratio '+ratio);return fg}
let server
try{
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage()
  await context.route('**/*',r=>r.abort());const errors=[];page.on('pageerror',e=>errors.push(e.message))
  const make=async(exported)=>{await page.setContent(documentFor(fixture,Array(32).fill('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%221%22 height=%221%22/%3E'),{editMode:!exported,exportMultiPage:exported}));await page.locator('[data-el=section-about][data-os-contrast-state]').waitFor();await page.waitForTimeout(280)}
  const locator=id=>page.locator('[data-el="'+id+'"]')
  let expected
  for(const exported of [false,true]){
   await make(exported)
   const initial=[await check(locator('about-body'),'#111111'),await check(locator(card+'-name'),'#ffffff'),await check(locator('header-cta'),'#222222')]
   assert.equal(await css(locator('about-title')),'rgb(255, 119, 0)','explicit child retained')
   assert.equal(await locator('section-hero').getAttribute('data-os-contrast-state'),'unverified','media/gradient abstains')
   assert.equal(await locator('about-body').getAttribute('data-os-context-fg'),'')
   if(expected)assert.deepEqual(initial,expected);else expected=initial
   await locator('header-cta').hover();await page.waitForTimeout(220);await check(locator('header-cta'),'#222222')
   await locator('header-cta').focus();await page.waitForTimeout(40);await check(locator('header-cta'),'#222222')
   if(!exported){
    await page.evaluate(()=>window.postMessage({type:'os-preview-style',id:'section-about',patch:{backgroundColor:'#ffffff',contrastMode:'auto'}},'*'))
    await page.waitForFunction(()=>{const e=document.querySelector('[data-el=about-body]');return getComputedStyle(e).color==='rgb(0, 0, 0)'||getComputedStyle(e).color==='rgb(29, 34, 28)'})
    await check(locator('about-body'),'#ffffff');assert.equal(await css(locator('about-title')),'rgb(255, 119, 0)')
    await page.evaluate(()=>window.postMessage({type:'os-preview-style',id:'section-about',patch:{contrastMode:'light'}},'*'))
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('[data-el=about-body]')).color==='rgb(255, 255, 255)')
    await page.evaluate(()=>window.postMessage({type:'os-preview-style',id:'section-about',patch:{contrastMode:'dark'}},'*'))
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('[data-el=about-body]')).color==='rgb(0, 0, 0)')
   }
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[])
   if(screens&&exported)await page.screenshot({path:screens+'/context-contrast-export-'+width+'.png'})
  }
  await context.close();console.log('PASS preview/export parity, nested card isolation, explicit child, media abstention, hover/focus, dynamic Auto/Light/Dark',width)
 }
 // Browser workflow: click the real editor, persist a mode and reopen the exact owner-scoped local draft.
 server=createServer(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname;try{const f=p==='/'||p==='/builder'?'dist/index.html':'dist'+p;const b=await readFile(resolve(f));res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[extname(f)]||'application/octet-stream');res.end(b)}catch{res.statusCode=404;res.end()}})
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const site=structuredClone(fixture);delete site.styles['section-about'].contrastMode
 await context.addInitScript(site=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'context-contrast-test',name:'Contrast test',updatedAt:'fixture',versions:[{site,label:'Initial'}],current:0,messages:[]} ]));localStorage.setItem('ourstudio.guest.activeProject.v2','context-contrast-test')},site)
 await context.route('**/*',r=>new URL(r.request().url()).origin!==base?r.abort():r.request().url().includes('/api/')?r.fulfill({status:503,contentType:'application/json',body:'{}'}):r.continue())
 const page=await context.newPage();page.setDefaultTimeout(12000);await page.goto(base+'/builder?project=context-contrast-test')
 await page.locator('[data-portal-phase]').waitFor({state:'detached'})
 const frame=page.frameLocator('iframe[title$="website preview"]')
 await frame.locator('[data-el=section-about]').waitFor()
 await page.getByRole('button',{name:'Edit',exact:true}).click()
 await frame.locator('[data-el=section-about]').click({position:{x:20,y:40}})
 const tools=page.getByRole('button',{name:'Show element tools'});if(await tools.isVisible())await tools.click()
 const inspector=page.locator('#studio-element-inspector:not([inert])')
 await inspector.waitFor();await page.waitForTimeout(800);const styleTab=inspector.getByRole('tab',{name:/^style$/i});await styleTab.click();await page.waitForTimeout(250);if(await styleTab.getAttribute('aria-selected')!=='true'){await styleTab.focus();await page.keyboard.press('Enter');await page.waitForTimeout(250)}assert.equal(await styleTab.getAttribute('aria-selected'),'true')
 const group=inspector.getByRole('group',{name:'Text contrast'})
 await group.getByRole('button',{name:'auto',exact:true}).click()
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0];return p.versions[p.current].site.styles['section-about'].contrastMode==='auto'})
 const fill=inspector.getByRole('textbox',{name:'Fill color'}).or(inspector.getByLabel('Fill color'))
 await fill.fill('#ffffff')
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0],s=p.versions[p.current].site.styles['section-about'];return s.backgroundColor==='#ffffff'&&s.contrastMode==='auto'&&!s.color})
 await check(frame.locator('[data-el=about-body]'),'#ffffff')
 await inspector.getByLabel('Text color').fill('#aabbcc')
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0],s=p.versions[p.current].site.styles['section-about'];return s.color==='#aabbcc'&&!s.contrastMode})
 await fill.fill('#111111')
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0],s=p.versions[p.current].site.styles['section-about'];return s.color==='#aabbcc'&&s.backgroundColor==='#111111'&&!s.contrastMode})
 await group.getByRole('button',{name:'light',exact:true}).click()
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0];return p.versions[p.current].site.styles['section-about'].contrastMode==='light'})
 await page.reload();await frame.locator('[data-el=section-about][data-os-contrast-mode=light]').waitFor()
 await frame.locator('[data-el=about-body]').waitFor();assert.equal(await css(frame.locator('[data-el=about-body]')),'rgb(255, 255, 255)')
 await context.close();console.log('PASS real editor mode selection, versioned persistence and reload')
}finally{await browser.close();if(server)await new Promise(r=>server.close(r))}
