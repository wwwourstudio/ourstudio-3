import express from 'express'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {original,normalizeSite} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const app=express();app.use(express.static(resolve('dist')));app.get('*',(_q,r)=>r.sendFile(resolve('dist/index.html')))
const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
 const site=normalizeSite({...original,styles:{...original.styles,'hero-title':{fontSize:'999px'}}})
 await context.addInitScript(site=>{if(window!==top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'proj-repair-fixture',name:'Repair fixture',versions:[{site,label:'Fixture'}],current:0,messages:[]} ]));localStorage.setItem('ourstudio.guest.activeProject.v2','proj-repair-fixture')},site)
 const p=await context.newPage();await p.goto(base+'/builder?project=proj-repair-fixture');await p.locator('[data-studio-route-scene=settled][data-studio-route-view=builder]').waitFor();const skip=p.getByRole('button',{name:'Skip',exact:true});if(await skip.isVisible())await skip.click()
 const collapsed=p.getByText('Automatic repair verified · Details',{exact:true});await collapsed.waitFor({timeout:20000});const details=collapsed.locator('..');assert.equal(await details.getAttribute('open'),null);assert.equal(await p.getByText(/Dependency receipts · .* Neo workers/).isVisible(),false);assert.equal(await p.getByText(/Saved .* verified repairs; unresolved leaves retained/).count(),0)
 await collapsed.click();await p.getByText(/Dependency receipts · .* Neo workers/).waitFor();assert(await p.getByRole('button',{name:'Undo last change'}).isVisible());await collapsed.click()
 const box=p.getByRole('textbox',{name:'Describe a website change'});await box.fill('fix the home page');await box.press('Enter')
 await p.getByText(/I inspected Home\. The current dependency graph shows no failing leaf/).waitFor({timeout:12000})
 const pr=await p.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-repair-fixture'));assert.equal(pr.current,1);assert.notEqual(pr.versions[1].site.styles['hero-title'].fontSize,'999px');const automatic=pr.messages.find(m=>m.automaticRepair);assert(automatic?.neoDagExecution?.fixedNodeIds.length);assert(automatic.neoDagExecution.workerStarts>0);assert(automatic.neoDagExecution.nodes.some(n=>n.receiptDigest));assert(automatic.neoDagExecution.complete);assert.equal(await p.getByText('Automatic repair verified · Details',{exact:true}).count(),1)
 const failed=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});let blockedWorkers=0
 await failed.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(u.pathname.includes('siteNeoDependencyDag.worker')){blockedWorkers++;return r.abort()}return r.continue()})
 await failed.addInitScript(site=>{if(window!==top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'proj-repair-failure',name:'Repair failure fixture',versions:[{site,label:'Fixture'}],current:0,messages:[]} ]));localStorage.setItem('ourstudio.guest.activeProject.v2','proj-repair-failure')},site)
 const broken=await failed.newPage();await broken.goto(base+'/builder?project=proj-repair-failure');await broken.locator('[data-studio-route-scene=settled][data-studio-route-view=builder]').waitFor();const skipBroken=broken.getByRole('button',{name:'Skip',exact:true});if(await skipBroken.isVisible())await skipBroken.click()
 await broken.getByText(/Automatic repair (needs attention|stopped)/).first().waitFor({timeout:30000});assert(blockedWorkers>0);assert.equal(await broken.getByText('Automatic repair verified · Details',{exact:true}).count(),0)
 const failure=await broken.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-repair-failure'));assert.equal(failure.current,0);assert.equal(failure.versions[0].site.styles['hero-title'].fontSize,'999px');await failed.close()
 console.log('PASS actual automatic scalar repair: one private local revision and observed Neo receipts; no success toast, collapsed accessible details and exact undo; explicit manual request remains visible, no duplicate mutation. Actual blocked worker stays visible with unchanged prior revision.')
}finally{await browser.close();await new Promise(r=>server.close(r))}
