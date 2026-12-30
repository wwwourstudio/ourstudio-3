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
 const p=await context.newPage();await p.goto(base);await p.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor({timeout:30000})
 const home=p.getByRole('textbox',{name:'What would you like to build?'});await home.fill('Build a photography website named "River Light" with an About page');await p.getByRole('button',{name:'Send prompt'}).click();await p.getByRole('radiogroup',{name:'Preview draft direction'}).waitFor({timeout:30000})
 const frame=p.frameLocator('iframe[title$="website preview"]');await frame.locator('[data-el="hero-title"]').waitFor({timeout:30000});const skip=p.getByRole('button',{name:'Skip',exact:true});if(await skip.isVisible())await skip.click()
 const homeAbout=frame.locator('[data-el="about-title"]');await homeAbout.waitFor();const priorHomeAbout=await homeAbout.innerText()
 const menuButton=p.getByRole('button',{name:'Home',exact:true}).filter({has:p.locator('svg')}).last();await menuButton.click();const menu=p.getByRole('menu',{name:'Site pages'});await menu.waitFor();await menu.getByRole('button',{name:'About',exact:true}).click()
 const about=frame.locator('[data-el="about-title"]'),body=frame.locator('[data-el="about-body"]');await about.waitFor();const priorBody=await body.innerText()
 const box=p.getByRole('textbox',{name:'Describe a website change'})
 await box.fill('Set the About heading to "Space. Light. Perspective."');await box.press('Enter')
 await about.getByText('Space. Light. Perspective.',{exact:true}).waitFor({timeout:8000}).catch(async e=>{console.log('TOP',await p.locator('body').innerText());console.log('TITLE',await about.innerText());throw e});assert.equal(await body.innerText(),priorBody)
 await p.getByText('Verified dependency graph',{exact:true}).waitFor()
 const saved=await p.evaluate(()=>{const id=localStorage.getItem('ourstudio.guest.activeProject.v2');const r=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id===id);return r.versions[r.current].site})
 assert.equal(saved.textOverrides['page:about:about-title'],'Space. Light. Perspective.')
 const aboutPicker=p.getByRole('button',{name:'About',exact:true}).filter({has:p.locator('svg')}).last();await aboutPicker.click();await p.getByRole('menu',{name:'Site pages'}).getByRole('button',{name:'Home',exact:true}).click();await frame.locator('[data-el="hero-title"]').waitFor()
 assert.equal(await frame.locator('[data-el="about-title"]').innerText(),priorHomeAbout)
 await p.getByRole('button',{name:'Home',exact:true}).filter({has:p.locator('svg')}).last().click();await p.getByRole('menu',{name:'Site pages'}).getByRole('button',{name:'About',exact:true}).click();await about.getByText('Space. Light. Perspective.',{exact:true}).waitFor()

 await box.fill('Hey Dojo, make this better.');await box.press('Enter');await p.getByText('Current dependency findings',{exact:true}).waitFor()
 await box.fill('Hey Dojo, fix those errors.');await box.press('Enter');await p.getByText(/No eligible changes were needed|Repaired [0-9]+ eligible issues/).last().waitFor()
 await box.fill('Hey Dojo, what about the prompt pills? What do you think we should do next?');await box.press('Enter');await p.getByText(/For About, I recommend/).waitFor()
 assert.equal(external.length,0)
 console.log('Actual About heading change passed independent renderer with unchanged body; all three natural Dojo-prefixed requests handled locally.')
}finally{await browser.close();await new Promise(r=>server.close(r))}
