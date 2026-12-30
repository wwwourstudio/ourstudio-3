import express from 'express'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const app=express();app.use(express.static(resolve('dist')));app.get('*',(_q,r)=>r.sendFile(resolve('dist/index.html')))
const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'}),external=[]
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===base)return r.continue();if(/github|crossref|wikipedia/.test(u.hostname))external.push(u.href);return r.abort()})
 const p=await context.newPage();await p.goto(base)
 const home=p.getByRole('textbox',{name:'What would you like to build?'});await home.fill('Build a photography website named "River Light" with an About page');await home.press('Enter')
 const frame=p.frameLocator('iframe[title$="website preview"]');await frame.locator('[data-el="hero-title"]').waitFor({timeout:30000});const skip=p.getByRole('button',{name:'Skip',exact:true});if(await skip.isVisible())await skip.click()
 const menuButton=p.getByRole('button',{name:'Home',exact:true}).filter({has:p.locator('svg')}).last();await menuButton.click();const menu=p.getByRole('menu',{name:'Site pages'});await menu.waitFor();await menu.getByRole('button',{name:'About',exact:true}).click()
 const about=frame.locator('[data-el="about-title"]'),body=frame.locator('[data-el="about-body"]');await about.waitFor();const priorBody=await body.innerText()
 const box=p.getByRole('textbox',{name:'Describe a website change'})
 await box.fill('Set the About heading to "Space. Light. Perspective."');await box.press('Enter')
 await about.getByText('Space. Light. Perspective.',{exact:true}).waitFor({timeout:20000});assert.equal(await body.innerText(),priorBody)
 await p.getByText('Verified dependency graph',{exact:true}).waitFor()
 await box.fill('Hey Dojo, make this better.');await box.press('Enter');await p.getByText('Current dependency findings',{exact:true}).waitFor()
 await box.fill('Hey Dojo, fix those errors.');await box.press('Enter');await p.getByText(/No eligible changes were needed|Repaired [0-9]+ eligible issues/).last().waitFor()
 await box.fill('Hey Dojo, what about the prompt pills? What do you think we should do next?');await box.press('Enter');await p.getByText(/For About, I recommend/).waitFor()
 assert.equal(external.length,0)
 console.log('Actual About heading change passed independent renderer with unchanged body; all three natural Dojo-prefixed requests handled locally.')
}finally{await browser.close();await new Promise(r=>server.close(r))}
