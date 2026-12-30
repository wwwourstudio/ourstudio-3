import assert from 'node:assert/strict'
import express from 'express'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen;let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const page=await context.newPage(),calls=[],errors=[],outbound=[]
 page.on('pageerror',e=>errors.push(e.message))
 await context.route('**/*',async route=>{const req=route.request(),url=new URL(req.url());if(url.origin!==base){outbound.push(url.hostname);return route.abort()}if(url.pathname.startsWith('/api/'))calls.push({path:url.pathname,method:req.method(),body:req.postData()});return route.continue()})
 const home=page.getByRole('textbox',{name:'What would you like to build?'})
 const chat=page.getByRole('complementary',{name:'Studio chat'})
 const custom=async(v)=>{const box=chat.getByPlaceholder('Write your own answer…').last();if(!await box.isVisible())await chat.getByRole('button',{name:'Other',exact:true}).last().click();await box.fill(v);await box.press('Enter')}
 const project=()=>page.evaluate(()=>{const projects=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'));return projects.find(p=>p.id===localStorage.getItem('ourstudio.guest.activeProject.v2'))})
 await page.goto(base);await page.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor();await home.fill('I want to build a website for a doctor');await home.press('Enter')
 const firstQuestion=chat.getByText('Doctor or clinic website: What is the exact public business or practice name?',{exact:true}).last()
 const pairCard=chat.getByRole('radiogroup',{name:'Preview draft direction'})
 await pairCard.waitFor({timeout:30000})
 assert.equal(await firstQuestion.count(),0);assert.equal(calls.filter(x=>x.path==='/api/ai/plan').length,0)
 const initialFrame=page.frameLocator('iframe[title$="website preview"]')
 await initialFrame.locator('[data-original-art="health"][data-art-composition="split"]').waitFor()
 const split=await initialFrame.locator('[data-original-art="health"]').boundingBox()
 await pairCard.getByRole('radio',{name:/Artwork-first stacked/}).click()
 await initialFrame.locator('[data-original-art="health"][data-art-composition="stacked"]').waitFor()
 const stacked=await initialFrame.locator('[data-original-art="health"]').boundingBox()
 assert(split&&stacked&&(Math.abs(split.x-stacked.x)>10||Math.abs(split.y-stacked.y)>10))
 assert.equal(await firstQuestion.count(),0)
 await chat.getByRole('button',{name:'Use B',exact:true}).click()
 await firstQuestion.waitFor()
 const preview=page.frameLocator('iframe[title$="website preview"]');await preview.getByText('Local preview · not published',{exact:true}).waitFor();await custom('Example Clinic Synthetic')
 await chat.getByText('Doctor or clinic website: What services may the public website describe? No patient details.',{exact:true}).last().waitFor()
 await custom('Synthetic public wellness services')
 await chat.getByText('Doctor or clinic website: What public contact method should the site display? No private records.',{exact:true}).last().waitFor()
 await custom('Contact clinic@example.invalid')
 await chat.getByRole('button',{name:/Clean blue and white/}).last().click()
 await chat.getByRole('button',{name:'Generate Plan',exact:true}).last().click()
 const approve=chat.getByRole('button',{name:'Approve & Build',exact:true})
 await approve.waitFor({timeout:15000});assert.equal(await preview.getByText('Local preview · not published',{exact:true}).count(),1);assert.equal(new URL(page.url()).pathname,'/builder')
 let before=await project();assert.equal(before.versions.length,3);assert.equal(before.versions[before.current].site.buildPhase,'local-preview');assert(before.versions[before.current].site.dojoIntent)
 if(process.env.SCREENSHOT_DIR)await page.screenshot({path:process.env.SCREENSHOT_DIR+'/planning-graph-preview-1440.png'});
 const callCount=calls.length;await page.reload();await approve.waitFor();assert.equal(calls.length,callCount)
 await approve.click();try{await page.waitForURL('**/builder?project=*',{timeout:10000})}catch(e){console.log('approval page',await page.locator('body').innerText());const p=await project();console.log('project',p?.current,p?.versions?.length,p?.messages?.at(-1)?.reply,'errors',errors);throw e}
 const frame=page.frameLocator('iframe[title$="website preview"]')
 await frame.getByRole('heading',{level:1,name:'Example Clinic Synthetic'}).waitFor({timeout:15000});assert.equal(await preview.getByText('Local preview · not published',{exact:true}).count(),0);assert.equal(await frame.locator('[data-original-art="health"][data-art-composition="stacked"]').count(),1)
 // Real internal CTA navigation enters the independently registered offer page.
 await frame.locator('[data-el="hero-cta"]').click()
 await frame.locator('[data-el="about-body"]').waitFor()
 assert.equal(await frame.locator('[data-el="about-body"]').innerText(),'Synthetic public wellness services')
 const navigate=async id=>{const menu=frame.getByRole('button',{name:'Website menu'});if(await menu.isVisible())await menu.click();await frame.locator('nav [data-page-link="'+id+'"]').click()}
 await navigate('contact');await frame.locator('[data-el="contact-body"]').waitFor()
 assert.equal(await frame.locator('[data-el="contact-body"]').innerText(),'Contact clinic@example.invalid')
 await navigate('services');await frame.locator('[data-el="about-body"]').waitFor()
 assert.equal(await frame.locator('[data-el="footer-tagline"]').innerText(),'Contact clinic@example.invalid')
 assert.equal(await frame.locator('img').count(),0);assert.equal(await frame.locator('form').count(),0)
 assert.equal(await frame.locator('body').innerText().then(s=>s.includes('Northline')),false)
 let built=await project();assert.equal(built.versions.length,4);assert.equal(built.versions[built.current].site.sourceKind,'axiom.local-text-site.v1');assert.deepEqual(built.versions[built.current].site.pages.map(p=>p.id),['home','services','contact'])
 assert.equal(built.messages.at(-1).localBuildReceipt.rows.length,8);assert.equal(built.messages.at(-1).dependencyTimeline.state,'draft-ready')
 const execution=built.messages.at(-1).localExecution;assert.equal(execution.policy,'matrix.local-admission.v1');assert.equal(execution.concurrency,1);assert.equal(execution.leaseScope,'same-origin');assert.equal(execution.workUnitsUpperBound,8);assert.equal(execution.criticalPathUnits,3);assert(execution.inputBytes>0&&execution.inputBytes<=execution.maxInputBytes);assert(execution.elapsedMs>=0);assert.equal(execution.siteDigest,built.messages.at(-1).localBuildReceipt.siteDigest)
 assert.equal(await page.getByRole('button',{name:'Approve & Build',exact:true}).count(),0)
 assert.equal(calls.filter(c=>c.path==='/api/ai/plan'&&c.method==='POST').length,2)
 assert(calls.filter(c=>c.method==='POST').every(c=>!c.body.includes('Example Clinic Synthetic')&&!c.body.includes('clinic@example.invalid')&&!c.body.includes('Synthetic public wellness services')))
 // Real inline editor changes persist, then a required leaf is intentionally emptied and repaired via actual diagnostics.
 await page.getByRole('button',{name:'Edit',exact:true}).last().click()
 const about=frame.locator('[data-el="about-body"]')
 const edit=async(id,text)=>{await frame.locator('[data-el="'+id+'"]').click();const open=page.getByRole('button',{name:'Show element tools'});const inspector=page.locator('#studio-element-inspector:not([inert])');await Promise.race([open.waitFor({timeout:5000}),inspector.waitFor({timeout:5000})]);if(await open.isVisible())await open.click();await inspector.getByRole('tab',{name:/content/i}).click({timeout:5000});const field=inspector.getByRole('textbox',{name:/Edit text for/});await field.fill(text);await field.blur()};
 try{await edit('about-body','Owner edited services')}catch(e){console.log('editor state',await page.locator('body').innerText());throw e}
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id===localStorage.getItem('ourstudio.guest.activeProject.v2'));return p.versions[p.current].site.textOverrides['about-body']==='Owner edited services'})
 await edit('footer-top','Owner up link')
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id===localStorage.getItem('ourstudio.guest.activeProject.v2'));return p.versions[p.current].site.textOverrides['footer-top']==='Owner up link'})
 await edit('about-body','')
 await page.getByRole('button',{name:/^\d+ errors$/}).last().waitFor({timeout:10000})
 await page.getByRole('button',{name:/^\d+ errors$/}).last().click()
 const fix=page.getByRole('button',{name:'Restore approved value',exact:true});await fix.waitFor();await fix.click()
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id===localStorage.getItem('ourstudio.guest.activeProject.v2'));return p.versions[p.current].site.textOverrides['about-body']==='Synthetic public wellness services'})
 let repaired=await project();assert.equal(repaired.versions[repaired.current].site.textOverrides['footer-top'],'Owner up link')
 assert.equal(await frame.locator('[data-el="about-body"]').innerText(),'Synthetic public wellness services')
 // The same approved leaf may be restored directly from the selected dependency inspector.
 await edit('about-body','')
 const exactRepairRow=page.getByRole('button',{name:'Restore approved value',exact:true}).first().locator('..')
 const showMap=exactRepairRow.getByRole('button',{name:'Show map',exact:true})
 await showMap.waitFor();await showMap.click()
 const restore=page.getByRole('button',{name:'Restore approved value',exact:true});await restore.waitFor();await restore.click()
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id===localStorage.getItem('ourstudio.guest.activeProject.v2'));return p.versions[p.current].site.textOverrides['about-body']==='Synthetic public wellness services'})
 assert.equal((await project()).versions.at(-1).site.textOverrides['footer-top'],'Owner up link')
 // Edit the new Contact section through the real page-selector and inspector,
 // then reload the selected page. Other approved fields and earlier history stay intact.
 await page.getByRole('button',{name:'Back to site',exact:true}).click()
 const choosePage=async(from,to)=>{await page.locator('.os-preview-toolbar').getByRole('button',{name:from,exact:true}).click();await page.getByRole('menu',{name:'Site pages'}).getByRole('button',{name:to,exact:true}).click()}
 await choosePage('Services','Contact');await frame.locator('[data-el="contact-body"]').waitFor()
 await edit('contact-body','Public contact updated by the owner')
 await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id===localStorage.getItem('ourstudio.guest.activeProject.v2'));return p.versions[p.current].site.textOverrides['contact-body']==='Public contact updated by the owner'})
 await page.reload();await frame.locator('[data-el="contact-body"]').waitFor({timeout:15000})
 assert.equal(await frame.locator('[data-el="contact-body"]').innerText(),'Public contact updated by the owner')
 await choosePage('Contact','Services');await frame.locator('[data-el="about-body"]').waitFor()
 // Reload retains edited service content/history and the selected interior page.
 await page.reload();await frame.locator('[data-el="about-body"]').waitFor({timeout:15000})
 assert.equal(await frame.locator('[data-el="about-body"]').innerText(),'Synthetic public wellness services')
 assert.equal((await project()).versions.at(-1).site.textOverrides['footer-top'],'Owner up link')
 assert.equal(errors.length,0,JSON.stringify(errors))
 console.log('PASS actual doctor home plan → explicit approval → editable renderer, local reload before approval, no photo/form/demo, manual edits persisted, exact missing approved leaf repaired via diagnostics while unrelated edit preserved, no additional generation POST; external origins blocked:',new Set(outbound).size)
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
