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
 const box=p.getByRole('textbox',{name:'Describe a website change'});await box.fill('fix the home page');await box.press('Enter')
 await p.getByText(/I inspected Home\. The current dependency graph shows no failing leaf/).waitFor({timeout:12000})
 const pr=await p.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='proj-repair-fixture'));assert.equal(pr.current,1);assert.notEqual(pr.versions[1].site.styles['hero-title'].fontSize,'999px')
 console.log('Initial automatic verified repair committed one revision; subsequent named-page request checks exact current Home scope without duplicate mutation.')
}finally{await browser.close();await new Promise(r=>server.close(r))}
