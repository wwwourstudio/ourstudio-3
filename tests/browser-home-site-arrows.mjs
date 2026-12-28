import assert from 'node:assert/strict'
import express from 'express'
import {mkdir} from 'node:fs/promises'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen;let server,resolveReady;const ready=new Promise(r=>resolveReady=r);express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server};await import('../server.ts');await ready;express.application.listen=listen
const origin='http://127.0.0.1:'+server.address().port
const fixtures=['Alpha shop','Beta booking'].map((name,i)=>({id:'site-'+i,name,updatedAt:'fixture',versions:[{site:{...structuredClone(original),title:name},label:'Fixture original'}],current:0,messages:[{prompt:'Saved '+name,reply:'Original '+name}]}))
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
try{for(const width of [1440,390,320]){
 const context=await browser.newContext({viewport:{width,height:width===1440?900:720},reducedMotion:'reduce'})
 await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort())
 await context.addInitScript(items=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify(items));localStorage.setItem('ourstudio.guest.activeProject.v2',items[0].id);localStorage.setItem('ourstudio.projects.v1',JSON.stringify([{id:'private-mixed',name:'Unrelated mixed account'}]));window.__portalObserved=false;new MutationObserver(()=>{if(document.querySelector('[data-portal-phase]'))window.__portalObserved=true}).observe(document,{childList:true,subtree:true})},fixtures)
 const page=await context.newPage(),calls=[],errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(new URL(r.url()).origin===origin&&new URL(r.url()).pathname.startsWith('/api/'))calls.push({method:r.method(),path:new URL(r.url()).pathname})})
 const home=page.getByRole('textbox',{name:'What would you like to build?'}),chooser=page.getByRole('button',{name:'Choose site'}),menu=page.getByRole('region',{name:'Projects',exact:true});const other=page.getByRole('button',{name:'Open Beta booking in editor'}),alpha=page.getByRole('button',{name:'Open Alpha shop in editor'});
 const settle=async()=>{await page.getByRole('status',{name:'Loading OurStudio'}).waitFor({state:'hidden'});await page.waitForFunction(()=>document.querySelector('.os-route-target')?.inert===false)}
 const openMenu=async()=>{await chooser.click();await menu.waitFor()}
 const assertRecords=async()=>{const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')));assert.equal(stored.length,2);for(const item of fixtures){const found=stored.find(p=>p.id===item.id);assert(found);assert.deepEqual(found.messages,item.messages);assert.equal(found.versions.length,item.versions.length)};assert.equal(calls.filter(c=>c.method==='POST').length,0)}
 await page.goto(origin);await home.waitFor();await settle();await openMenu();assert.equal(await menu.getByText('Unrelated mixed account').count(),0);assert.equal(await menu.getByRole('button',{name:'Continue editing'}).count(),0);assert.equal(await menu.getByRole('button',{name:/^Open .* in editor$/}).count(),2);assert.equal(await menu.evaluate(e=>e.scrollWidth<=e.clientWidth),true)
 const a=await alpha.boundingBox(),b=await other.boundingBox();assert(a&&b&&a.width>=36&&b.width>=36&&Math.abs(a.x-b.x)<1);if(width<640)assert(a.width>=44);if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.SCREENSHOT_DIR+'/site-arrows-'+width+'.png'})}
 // Rename the selected non-active project, not the editor's persisted active project.
 await menu.getByRole('button',{name:/^Beta booking/}).click();await openMenu()
 await menu.getByRole('button',{name:'Rename active site'}).click()
 const rename=menu.getByRole('textbox',{name:'Edit active site name'})
 await rename.fill('Beta renamed')
 await menu.getByRole('button',{name:'Save',exact:true}).click()
 await menu.getByRole('button',{name:'Rename active site'}).waitFor()
 assert.match(await chooser.textContent(),/Beta renamed/)
 let records=await page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')))
 assert.equal(records.find(p=>p.id==='site-1').name,'Beta renamed')
 assert.equal(records.find(p=>p.id==='site-0').name,'Alpha shop')
 assert.equal(await page.evaluate(()=>localStorage.getItem('ourstudio.guest.activeProject.v2')),'site-0')
 assert.equal(new URL(page.url()).pathname,'/')
 assert.equal(calls.filter(c=>c.method==='POST').length,0)
 assert(await menu.evaluate(e=>e.scrollWidth<=e.clientWidth))
 if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.SCREENSHOT_DIR+'/index-menu-renamed-'+width+'.png'})}
 await menu.getByRole('button',{name:'Rename active site'}).click();await rename.fill('Discarded');await menu.getByRole('button',{name:'Cancel rename'}).click()
 assert.match(await chooser.textContent(),/Beta renamed/)
 await menu.getByRole('button',{name:'Rename active site'}).click();await rename.fill('Beta booking');await menu.getByRole('button',{name:'Save',exact:true}).click();await menu.getByRole('button',{name:'Rename active site'}).waitFor()
 await menu.getByRole('button',{name:'Create new'}).click();assert.match(await chooser.textContent(),/New site/);assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')))).length,2);await openMenu()
 // Selecting a name only focuses the composer, never navigates or requests AI.
 await menu.getByRole('button',{name:/^Alpha shop/}).click();await home.waitFor();assert.equal(new URL(page.url()).pathname,'/');assert.match(await chooser.textContent(),/Alpha shop/);await home.fill('Unsent Alpha instruction');await page.getByRole('button',{name:'Add attachment',exact:true}).click();const [fileChooser]=await Promise.all([page.waitForEvent('filechooser'),page.getByRole('region',{name:'Attachment options'}).getByRole('button',{name:'Add files'}).click()]);await fileChooser.setFiles({name:'unsent.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jB2sAAAAASUVORK5CYII=','base64')});await page.getByText('unsent.png',{exact:true}).waitFor();await openMenu();await other.focus();await page.keyboard.press('Enter');const confirm=menu.getByRole('group',{name:'Confirm opening without sending'});await confirm.waitFor();assert.equal(await confirm.getByRole('button',{name:'Cancel'}).evaluate(e=>e===document.activeElement),true);await confirm.getByRole('button',{name:'Cancel'}).click();assert.equal(await home.inputValue(),'Unsent Alpha instruction');assert(await page.getByText('unsent.png',{exact:true}).isVisible());assert.equal(new URL(page.url()).pathname,'/');await menu.getByRole('button',{name:/^Beta booking/}).click();assert.equal(await home.inputValue(),'');assert.match(await chooser.textContent(),/Beta booking/);await openMenu();await other.click();await confirm.waitFor();await page.evaluate(()=>window.__portalObserved=false);await confirm.getByRole('button',{name:'Open without sending'}).click();await page.waitForURL('**/builder?project=site-1');await settle();assert.equal(await page.getByRole('button',{name:'Beta booking site switcher'}).count(),1);assert(await page.evaluate(()=>window.__portalObserved));await assertRecords();
 // When no text or attachment is staged, a single arrow press opens a different exact saved project.
 await page.getByRole('button',{name:'OurStudio home'}).click();await home.waitFor();await settle();await openMenu();await page.evaluate(()=>window.__portalObserved=false);await alpha.focus();await page.keyboard.press('Enter');await page.waitForURL('**/builder?project=site-0');await settle();assert.equal(await page.getByRole('button',{name:'Alpha shop site switcher'}).count(),1);assert(await page.evaluate(()=>window.__portalObserved));await assertRecords();assert.deepEqual(errors,[]);await context.close();console.log('PASS scoped row selection, direct keyboard open, clean arrow alignment, unsent cancel/confirm, exact two project records and zero POSTs at',width)
}}finally{await browser.close();await new Promise(r=>server.close(r))}
