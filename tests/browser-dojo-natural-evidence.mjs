import assert from 'node:assert/strict'
import express from 'express'
import {resolve} from 'node:path'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const app=express();app.use(express.static(resolve('dist')));app.get('*',(_q,r)=>r.sendFile(resolve('dist/index.html')))
const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const external=[],workers=[],posts=[]
 await context.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(req.method()!=='GET'){posts.push(req.url());return r.abort()}if(u.origin===base){if(u.pathname.includes('worker-'))workers.push(u.pathname);return r.continue()}if(['api.github.com','api.crossref.org','en.wikipedia.org'].includes(u.hostname)){external.push(u.href);const json=u.hostname==='en.wikipedia.org'?{query:{pages:{123:{pageid:123,title:'WebGPU',extract:'WebGPU is a graphics and compute API.'}}}}:u.hostname==='api.github.com'?{items:[{full_name:'gfx-rs/wgpu',private:false,description:'Graphics implementation'}]}:{message:{items:[{DOI:'10.1234/example',title:['WebGPU paper']}]}};return r.fulfill({json,headers:{'access-control-allow-origin':'*'}})}return r.abort()})
 const page=await context.newPage();await page.goto(base)
 const home=page.getByRole('textbox',{name:'What would you like to build?'});await home.fill('Build a photography website named "River Light"');await home.press('Enter')
 await page.frameLocator('iframe[title$="website preview"]').getByRole('heading',{name:'River Light',exact:true}).waitFor({timeout:30000})
 await page.getByRole('dialog').getByRole('button',{name:'Skip',exact:true}).click()
 posts.length=0
 const box=page.getByRole('textbox',{name:'Describe a website change'})
 const before=await page.evaluate(()=>{const id=localStorage.getItem('ourstudio.guest.activeProject.v2');return JSON.stringify(JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id===id).versions)})
 await box.fill('hi');await box.press('Enter');await page.getByText(/Hi, I’m Dojo\./).waitFor()
 await box.fill('What is WebGPU?');await box.press('Enter')
 const publicCard=page.getByLabel('Public research sources');await publicCard.waitFor({timeout:20000});assert.match(await publicCard.innerText(),/WebGPU is a graphics and compute API/);assert.equal(external.length,3);assert(external.every(u=>u.includes('WebGPU')&&!u.includes('River')))
 await box.fill('What pages does my website have?');await box.press('Enter')
 const privateCard=page.getByLabel('Current site evidence');await privateCard.waitFor({timeout:10000}).catch(async e=>{console.log(await page.locator('body').innerText());throw e});assert.match(await privateCard.innerText(),/Home|About|Contact/);assert.equal(external.length,3)
 await box.fill('fix the about page');await box.press('Enter');await page.getByText(/I inspected About|I could not find one matching page/).waitFor()
 assert.equal(external.length,3)
 const after=await page.evaluate(()=>{const id=localStorage.getItem('ourstudio.guest.activeProject.v2');return JSON.stringify(JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id===id).versions)})
 assert.equal(before,after);assert.equal(posts.filter(p=>/api\/ai|api\.github|api\.crossref|wikipedia/.test(p)).length,0)
 assert(workers.some(x=>x.includes('neoResearch.worker')));assert(workers.some(x=>x.includes('dojoSiteEvidence.worker')))
 console.log('Natural public question → actual Neo worker → retrieved source excerpt; private graph question → local Neo worker; no external site data or draft mutations.')
 await context.close()
}finally{await browser.close();await new Promise(r=>server.close(r))}
