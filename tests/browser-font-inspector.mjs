import assert from 'node:assert/strict'
import express from 'express'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen;let server,resolveReady;const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
 const site=structuredClone(original);site.styles['hero-title']={...site.styles['hero-title'],fontFamily:'Arial, sans-serif'}
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 await context.addInitScript(site=>{if(window!==top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'font-edit',name:'Font fixture',updatedAt:'fixture',versions:[{site,label:'Original'}],current:0,messages:[]}])) ;localStorage.setItem('ourstudio.guest.activeProject.v2','font-edit')},site)
 const blocked=[],errors=[],posts=[]
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base){blocked.push(u);return r.abort()}if(r.request().method()==='POST')posts.push(u.pathname);return r.continue()})
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000)
 await page.goto(base+'/builder?project=font-edit');const frame=page.frameLocator('iframe[title$="website preview"]');await frame.locator('[data-el="hero-title"]').waitFor();await page.getByRole('status',{name:'Loading OurStudio'}).waitFor({state:'hidden'})
 const stored=()=>page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='font-edit');return p.versions[p.current].site.styles['hero-title']})
 assert.equal((await stored()).fontSource,undefined)
 async function select(){
  await page.getByRole('button',{name:'Edit',exact:true}).click();await frame.locator('[data-el="hero-title"]').click()
  const tools=page.getByRole('button',{name:'Show element tools'});if(await tools.isVisible())await tools.click()
  const inspector=page.locator('#studio-element-inspector:not([inert])');await inspector.getByRole('tab',{name:/style/i}).click();return inspector
 }
 let inspector=await select();await inspector.getByRole('button',{name:/Font Arial/}).click()
 const search=inspector.getByRole('textbox',{name:'Search Google Fonts'});await search.fill('Inter');await search.press('Enter')
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='font-edit');const s=p.versions[p.current].site.styles['hero-title'];return s.fontSource==='google-selected'&&s.fontFamily.includes('Inter')})
 assert.equal((await stored()).fontSource,'google-selected')
 await page.reload({waitUntil:'domcontentloaded'});await frame.locator('[data-el="hero-title"]').waitFor();await page.getByRole('status',{name:'Loading OurStudio'}).waitFor({state:'hidden'});assert.equal((await stored()).fontSource,'google-selected')
 inspector=await select();await inspector.getByRole('button',{name:'Reset font'}).click()
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='font-edit');const s=p.versions[p.current].site.styles['hero-title'];return !s?.fontSource&&!s?.fontFamily})
 assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);assert(blocked.some(u=>u.hostname==='fonts.googleapis.com'))
 console.log('PASS actual picker commits explicit Google provenance, reload retains, reset clears; all external origins blocked')
}finally{await browser.close();await new Promise(r=>server.close(r))}
