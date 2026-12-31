import assert from 'node:assert/strict'
import express from 'express'
import {resolve} from 'node:path'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const app=express();app.use(express.static(resolve('dist')));app.get('*',(_q,r)=>r.sendFile(resolve('dist/index.html')))
const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r))
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox','--disable-gpu']})
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 await context.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined,configurable:true}))
 let modelGets=0,posts=0
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(r.request().method()==='POST')posts++;if(/\/(teacher-checkpoint|heads|visual|dense)-/.test(u.pathname))modelGets++;return r.continue()})
 const page=await context.newPage();await page.goto(base)
 const home=page.getByRole('textbox',{name:'What would you like to build?'})
 assert.equal(await page.getByText('Dojo capabilities and dependencies',{exact:true}).count(),0)
 await home.fill('Dojo JEPA: [0.2,0.4,0.6,0.3,0.5,0.7]');await home.press('Enter')
 const homeReceipt=page.getByLabel('Home canonical Axiom receipt');await homeReceipt.waitFor({timeout:20000});await homeReceipt.locator('summary').click()
 assert.match(await homeReceipt.innerText(),/wasm-cpu/);assert.match(await homeReceipt.innerText(),/"predicted_states":/);assert(modelGets>=4)
 assert.equal(await page.locator('[data-studio-route-view=home]').count(),1)
 console.log('Direct home Dojo JEPA curriculum actual canonical WASM CPU PASS')
 const initialModelGets=modelGets;
await home.fill('Build a photography website named "River Light"');await home.press('Enter')
 await page.frameLocator('iframe[title$="website preview"]').getByRole('heading',{name:'River Light',exact:true}).waitFor({timeout:30000})
 await page.getByRole('dialog').getByRole('button',{name:'Skip',exact:true}).click()
 assert.equal(modelGets,initialModelGets)
 const before=await page.evaluate(()=>{const id=localStorage.getItem('ourstudio.guest.activeProject.v2');return JSON.stringify(JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id===id).versions)})
 const box=page.getByRole('textbox',{name:'Describe a website change'})
 assert.equal(await page.getByText('Dojo capabilities and dependencies',{exact:true}).count(),0)
 assert.equal(await page.getByText('Dojo · installed Axiom model',{exact:true}).count(),0)
 await box.fill('Dojo math: ∀ a b cap : Nat, a + b ≤ cap → a ≤ cap ∧ b ≤ cap');await box.press('Enter')
 const receipt=page.getByLabel('Canonical Axiom inference receipt')
 await receipt.waitFor({timeout:20000});await receipt.locator('summary').click()
 const text=await receipt.innerText()
 assert.match(text,/wasm-cpu/);assert.match(text,/c2cbb6109e4cbb66a634839ea9ac7df28638344c/);assert.match(text,/"tactic":/)
 const after=await page.evaluate(()=>{const id=localStorage.getItem('ourstudio.guest.activeProject.v2');return JSON.stringify(JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id===id).versions)})
 assert.equal(before,after);assert.equal(posts,0);assert(modelGets>=initialModelGets)
 console.log('Direct Dojo chat actual canonical local WASM CPU inference PASS',text)
 await context.close()
}finally{await browser.close();await new Promise(r=>server.close(r))}
