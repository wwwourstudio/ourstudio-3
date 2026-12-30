import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile,mkdir} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {composeInitialPreview} from '../src/initialPreviewGraph.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const server=createServer(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname;try{const f=p==='/'||p==='/builder'?'dist/index.html':'dist'+p;const b=await readFile(resolve(f));res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'})[extname(f)]||'application/octet-stream');res.end(b)}catch{res.statusCode=404;res.end()}})
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[],posts=[]
page.on('pageerror',e=>errors.push(e.message))
const dir=process.env.SCREENSHOT_DIR;if(dir)await mkdir(dir,{recursive:true})
const site=composeInitialPreview('Build a blue and green website for a doctor',true).site
delete site.styles['section-hero'].colorSource
site.styles['hero-kicker']={color:site.styles['section-hero'].color};site.styles['hero-subtitle']={color:site.styles['section-hero'].color};site.styles['section-hero'].backgroundColor='#16201c';site.styles['section-hero'].color='#f6f7f2';site.branding.paletteId='editorial-pine'
await ctx.addInitScript(site=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({completed:true,dismissed:true,lastChapter:0}));localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'proj-contrast-fixture',name:'Contrast fixture',updatedAt:'fixture',versions:[{site,label:'Initial'}],current:0,messages:[]} ]));localStorage.setItem('ourstudio.guest.activeProject.v2','proj-contrast-fixture')},site)
await ctx.route('**/*',r=>{const req=r.request();if(new URL(req.url()).origin!==base)return r.abort();if(req.method()==='POST')posts.push(req.url());return req.url().includes('/api/')?r.fulfill({status:503,contentType:'application/json',body:'{}'}):r.continue()})
const snapshot=()=>page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-contrast-fixture');return p.versions[p.current].site})
const frame=page.frameLocator('iframe[title$="website preview"]'),hero=frame.locator('[data-el=section-hero]'),kicker=frame.locator('[data-el=hero-kicker]')
try{
 await page.goto(base+'/builder?project=proj-contrast-fixture');await page.locator('[data-portal-phase]').waitFor({state:'detached'});await hero.waitFor()
 assert.equal(await kicker.evaluate(e=>getComputedStyle(e).color),'rgb(246, 247, 242)')
 if(dir)await page.screenshot({path:dir+'/initial-green-editor.png'})
 await page.getByRole('button',{name:'Edit',exact:true}).click()
 // Select the actual hero wrapper by its empty outer gutter, not child text.
 await hero.click({position:{x:10,y:15}})
 const tools=page.getByRole('button',{name:'Show element tools'});if(await tools.isVisible())await tools.click()
 const inspector=page.locator('#studio-element-inspector:not([inert])');await inspector.waitFor();await page.waitForTimeout(800);const styleTab=inspector.getByRole('tab',{name:/^style$/i});await styleTab.click();await page.waitForTimeout(250);if(await styleTab.getAttribute('aria-selected')!=='true'){await styleTab.focus();await page.keyboard.press('Enter');await page.waitForTimeout(250)}assert.equal(await styleTab.getAttribute('aria-selected'),'true')
 const group=inspector.getByRole('group',{name:'Text contrast'});await group.waitFor({timeout:7000})
 assert.equal(await group.getByRole('button',{name:'auto',exact:true}).getAttribute('aria-pressed'),'true')
 await group.getByRole('button',{name:'auto',exact:true}).click()
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-contrast-fixture');return p.versions[p.current].site.styles['section-hero'].contrastMode==='auto'})
 await inspector.getByLabel('Fill color').fill('#ffffff')
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-contrast-fixture');return p.versions[p.current].site.styles['section-hero'].backgroundColor==='#ffffff'})
 await kicker.waitFor();const foreground=await kicker.evaluate(e=>getComputedStyle(e).color);assert.equal(foreground,'rgb(0, 0, 0)')
 if(dir)await page.screenshot({path:dir+'/auto-light-editor.png'})
 await inspector.getByLabel('Text color').fill('#112233')
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-contrast-fixture');return p.versions[p.current].site.styles['section-hero'].color==='#112233'})
 const authored=await snapshot();assert.equal(authored.styles['section-hero'].colorSource,'owner');assert.equal(authored.styles['section-hero'].contrastMode,undefined)
 assert.equal(await kicker.evaluate(e=>getComputedStyle(e).color),'rgb(17, 34, 51)')
 await page.reload();await hero.waitFor();assert.equal(await kicker.evaluate(e=>getComputedStyle(e).color),'rgb(17, 34, 51)')
 assert.deepEqual(errors,[]);assert.deepEqual(posts,[]);console.log('PASS actual legacy green builder, wrapper Auto selection, fill change auto text, explicit owner color and versioned reload, no provider POST')
}catch(e){console.log('EDITOR FAILURE',e.message);console.log('INSPECTOR',await page.locator('#studio-element-inspector').innerText().catch(()=>''));if(dir)await page.screenshot({path:dir+'/diagnostic.png'});throw e}
finally{await ctx.close();await browser.close();await new Promise(r=>server.close(r))}
