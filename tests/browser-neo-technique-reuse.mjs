import assert from 'node:assert/strict'
import express from 'express'
import {resolve} from 'node:path'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const app=express();app.use(express.static(resolve('dist')));app.get('*',(_q,r)=>r.sendFile(resolve('dist/index.html')))
const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'}),workers=[],thirdParty=[]
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===base){if(u.pathname.includes('neoSkill.worker')||u.pathname.includes('neoTutorialReference.worker'))workers.push(u.pathname);return r.continue()}if(/tympanus|github/.test(u.hostname))thirdParty.push(u.href);return r.abort()})
 const p=await context.newPage();await p.goto(base);await p.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor({timeout:30000})
 await p.getByRole('textbox',{name:'What would you like to build?'}).fill('Build a photography website named "River Light"');await p.getByRole('button',{name:'Send prompt'}).click();await p.getByRole('radiogroup',{name:'Preview draft direction'}).waitFor({timeout:30000})
 const frame=p.frameLocator('iframe[title$="website preview"]');await frame.locator('[data-el="hero-title"]').waitFor();const skip=p.getByRole('button',{name:'Skip',exact:true});if(await skip.isVisible())await skip.click()
 const box=p.getByRole('textbox',{name:'Describe a website change'})
 const initialTitle=await frame.locator('[data-el="hero-title"]').innerText()
 await box.fill('Study tutorial https://tympanus.net/codrops/2026/03/09/example-study/');await box.press('Enter');await p.getByText(/individual Neo study graph/).waitFor()
 await box.fill('Add ghost trails');await box.press('Enter');const trace=frame.locator('[data-neo-technique="hero-trace"]');await trace.waitFor({timeout:30000}).catch(async e=>{console.log(await p.locator('body').innerText());throw e})
 assert.equal(await trace.locator('circle').count(),120);assert.equal(await trace.getAttribute('aria-hidden'),'true');assert.equal(await trace.evaluate(e=>getComputedStyle(e).animationName),await trace.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)?'none':'os-neo-trace-breathe');assert(await trace.evaluate(()=>[...document.querySelectorAll('style')].some(s=>s.textContent.includes('@media(prefers-reduced-motion:reduce){.os-neo-hero-trace{animation:none}}'))));assert.equal(await frame.locator('[data-el="hero-title"]').innerText(),initialTitle);assert(workers.some(x=>x.includes('neoSkill.worker')));assert(workers.some(x=>x.includes('neoTutorialReference.worker')))
 const data=await p.evaluate(()=>{const id=localStorage.getItem('ourstudio.guest.activeProject.v2');const r=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id===id);return {site:r.versions[r.current].site,messages:r.messages,queues:Object.keys(localStorage).filter(k=>k.startsWith('ourstudio.neo.study-queue')).map(k=>JSON.parse(localStorage.getItem(k))),recipes:Object.keys(localStorage).filter(k=>k.startsWith('ourstudio.neo.original-recipe.v1:')).map(k=>JSON.parse(localStorage.getItem(k)))}})
 assert.equal(data.site.neoTechnique.fullTutorialVerified,false);assert.equal(data.site.neoTechnique.qualification,'verified-numeric-and-rendered');assert.equal(data.recipes.length,1);assert.equal(data.site.neoTechnique.recipeReference.recipeDigest,data.recipes[0].recipeDigest);assert.equal(data.site.neoTechnique.recipeReference.reuse,'qualified-now');assert(data.queues[0].jobs.some(j=>j.reference.includes('example-study')&&j.state==='reference-only'&&j.referenceReceipt?.rights==='unverified'));assert.equal(thirdParty.length,0)
 await p.reload();await p.locator('[data-studio-route-scene=settled][data-studio-route-view=builder]').waitFor();await trace.waitFor();assert.equal(await trace.locator('circle').count(),120)
 console.log('Actual builder: distinct URL study graph, real Neo numeric worker, applied original hero trace in rendered preview, durable verified receipt, reduced-motion CSS policy and reload PASS.')
 const fresh=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce',storageState:await context.storageState()})
 await fresh.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
 const q=await fresh.newPage(),newWorkers=[];q.on('worker',w=>newWorkers.push(w.url()));await q.goto(base);await q.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor()
 await q.getByRole('textbox',{name:'What would you like to build?'}).fill('Build a photography website named "River Trace" with ghost trails');await q.getByRole('button',{name:'Send prompt'}).click()
 const choices=q.getByRole('radiogroup',{name:'Preview draft direction'});await choices.waitFor({timeout:30000});const skip2=q.getByRole('button',{name:'Skip',exact:true});if(await skip2.isVisible())await skip2.click()
 await q.getByRole('button',{name:'Use A',exact:true}).click()
 const newTrace=q.frameLocator('iframe[title$="website preview"]').locator('[data-neo-technique="hero-trace"]');await newTrace.waitFor({timeout:30000}).catch(async e=>{console.log(await q.locator('body').innerText());throw e});assert.equal(await newTrace.locator('circle').count(),120);assert.equal(newWorkers.filter(x=>x.includes('neoSkill.worker')).length,0);const second=await q.evaluate(()=>{const id=localStorage.getItem('ourstudio.guest.activeProject.v2');const r=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id===id);return r.versions[r.current].site.neoTechnique});assert.equal(second.recipeReference.recipeDigest,data.recipes[0].recipeDigest);assert.equal(second.recipeReference.reuse,'retained-recipe');assert.notEqual(second.recipeReference.siteScopeDigest,data.site.neoTechnique.recipeReference.siteScopeDigest)
 console.log('Explicit ghost trails brief → verified A/B selection → actual Neo technique reuse during initial website creation PASS.')
 await fresh.close()
}finally{await browser.close();await new Promise(r=>server.close(r))}
