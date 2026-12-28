import assert from 'node:assert/strict'
import express from 'express'
import {mkdir} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen;let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
let browser
const snap=async(page,name)=>{if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.SCREENSHOT_DIR+'/'+name+'.png',animations:'disabled'})}}
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 for(const width of [1440,390,320]){
   const height=width===1440?900:width===390?844:568
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<1024})
   const page=await context.newPage(),errors=[],calls=[]
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(12000)
   await context.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(u.origin!==base)return r.abort();if(u.pathname.startsWith('/api/'))calls.push({path:u.pathname,method:req.method(),body:req.postData()});return r.continue()})
   await page.goto(base)
   const home=page.getByRole('textbox',{name:'What would you like to build?'})
   await home.waitFor();await page.locator('[data-portal-phase]').waitFor({state:'detached'})
   assert.equal(await page.getByRole('button',{name:'Choose site'}).count(),1);assert.equal(await page.getByRole('button',{name:'Send prompt'}).isDisabled(),true)
   await snap(page,'polish-idle-'+width)
   await home.fill('I want to build a website for a doctor');await home.press('Enter')
   await page.waitForURL('**/builder?project=*');await page.locator('[data-portal-phase]').waitFor({state:'detached'})
   const chat=page.getByRole('complementary',{name:'Studio chat'})
   await chat.locator('[data-dependency-state=waiting]').waitFor()
   const question=chat.getByText('Doctor or clinic website: What is the exact public business or practice name?',{exact:true}).last()
   await question.waitFor()
   assert.equal(await page.getByText('Created Untitled project.',{exact:true}).count(),0)
   const geometry=await page.evaluate(()=>{const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}};return{workspace:rect(document.querySelector('.os-studio-workspace')),chat:rect(document.querySelector('.os-studio-chat')),preview:rect(document.querySelector('.os-studio-preview')),composer:rect(document.querySelector('.os-studio-chat form'))}})
   if(width<1024){assert(geometry.chat.height>geometry.workspace.height*.56,JSON.stringify(geometry));assert(geometry.preview.height<=134,JSON.stringify(geometry))}
   assert(geometry.composer.y>=geometry.chat.y&&geometry.composer.bottom<=height+1,JSON.stringify(geometry))
   // A real blocking publish attempt must not cover the active required-answer composer.
   await page.getByRole('button',{name:'Publish site'}).click()
   const notice=page.locator('.os-studio-notice')
   await notice.waitFor();await notice.getByText('Complete planning and build a draft before publishing.',{exact:true}).waitFor()
   if(width<1024){const b=await notice.boundingBox();assert(b.y+b.height<=geometry.composer.y,JSON.stringify(b))}
   await notice.getByRole('button',{name:'Dismiss notification'}).click();await notice.waitFor({state:'detached'})
   assert.equal(await page.getByRole('dialog',{name:'Publish site'}).count(),0)
   await snap(page,'polish-questionnaire-'+width)
   // Footer is an independent compact control strip, never allowed to overlap.
   const footer=page.locator('[data-diagnostics-footer=true]')
   assert(await footer.evaluate(el=>{const a=el.querySelector('[data-diagnostics-counts=true]').getBoundingClientRect(),b=el.querySelector('[aria-label^="Version"]').getBoundingClientRect();return a.right<=b.left+1}))
   const custom=async v=>{const text=chat.getByPlaceholder('Write your own answer…').last();if(!await text.isVisible())await chat.getByRole('button',{name:'Other',exact:true}).last().click();await text.fill(v);await text.press('Enter')}
   await custom('QA Clinic Synthetic');await custom('Synthetic public services');await custom('contact@example.invalid')
   await chat.getByRole('button',{name:/Clean blue and white/}).last().click()
   await chat.getByRole('button',{name:'Generate Plan',exact:true}).last().click()
   await chat.locator('[data-dependency-state=plan-ready]').waitFor()
   const card=chat.getByRole('button',{name:/Implementation plan/}).last()
   await card.getByText('Ready for draft approval',{exact:true}).waitFor()
   assert.equal(await card.getByText(/build unavailable/).count(),0)
   await chat.getByRole('button',{name:'Approve & Build',exact:true}).waitFor()
   const timeline=chat.locator('[data-dependency-state=plan-ready]').last()
   assert.equal(await timeline.locator('[data-stage=generation][data-status=unavailable][data-display-status=waiting]').count(),1)
   await timeline.getByText('Plan ready · awaiting approval',{exact:true}).waitFor()
   await snap(page,'polish-plan-ready-'+width)
   await card.click();const dialog=page.getByRole('dialog',{name:'Implementation plan',exact:true});await dialog.waitFor()
   await dialog.getByText('Required inputs accepted · draft approval available',{exact:true}).waitFor()
   if(width<1024){assert.equal(await dialog.locator('details').evaluate(d=>d.open),false);await snap(page,'polish-artifact-'+width);await dialog.locator('summary').click()}
   await dialog.getByRole('button',{name:'Verification & next steps',exact:true}).click()
   await dialog.getByText('Awaiting approval',{exact:true}).waitFor()
   assert.equal(await dialog.getByRole('button',{name:/approve|publish/i}).count(),0)
   if(width<1024)assert.equal(await dialog.locator('details').evaluate(d=>d.open),false)
   assert(await dialog.getByRole('heading',{name:'Verification & next steps'}).evaluate(e=>document.activeElement===e))
   await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert(await card.evaluate(e=>document.activeElement===e))
   await chat.getByRole('button',{name:'Approve & Build',exact:true}).click()
   await page.frameLocator('iframe[title$="website preview"]').getByRole('heading',{name:'QA Clinic Synthetic',level:1}).waitFor()
   assert.equal(await page.locator('[data-portal-phase]').count(),0)
   if(width<1024&&await page.getByRole('button',{name:'Open chat',exact:true}).isVisible())await page.getByRole('button',{name:'Open chat',exact:true}).click()
   await chat.locator('[data-dependency-state=draft-ready]').waitFor()
   await page.getByRole('button',{name:'Responsive layout check'}).waitFor()
   const footerClear=await footer.evaluate(el=>{const a=el.querySelector('[data-diagnostics-counts=true]').getBoundingClientRect(),b=el.querySelector('[aria-label^="Version"]').getBoundingClientRect();return a.right<=b.left+1})
   assert(footerClear)
   assert.equal(calls.filter(c=>c.path==='/api/ai/plan'&&c.method==='POST').length,2)
   assert(!JSON.stringify(calls).includes('contact@example.invalid'));assert.deepEqual(errors,[])
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
   console.log('PASS responsive planning polish',width,JSON.stringify(geometry))
   await context.close()
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
