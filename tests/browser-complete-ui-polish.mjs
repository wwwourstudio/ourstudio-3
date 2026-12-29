import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import express from 'express'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const packaged=process.env.CHROMIUM_MODULE?(await import(process.env.CHROMIUM_MODULE)).default:null
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen
let server,done;const ready=new Promise(r=>done=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();done()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
let activeBrowser
const launch=async()=>{activeBrowser=await chromium.launch({headless:true,...(packaged?{executablePath:await packaged.executablePath(),args:packaged.args}:process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});return activeBrowser}
const screenshots=process.env.SCREENSHOT_DIR||'/tmp/ourstudio-ui-qa-screens';await mkdir(screenshots,{recursive:true})
const records=[]
async function scope(width,height,site){
 const browser=await launch()
 const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<1024})
 const errors=[],calls=[]
 await context.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(u.pathname.startsWith('/api/'))calls.push({p:u.pathname,m:r.request().method(),body:r.request().postData()});return r.continue()})
 if(site)await context.addInitScript(s=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'qa-draft',name:'Northline',versions:[{site:s,label:'QA fixture'}],current:0,messages:[]} ]));localStorage.setItem('ourstudio.guest.activeProject.v2','qa-draft')},site)
 const page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message))
 return {browser,context,page,errors,calls}
}
const snap=(page,name)=>page.screenshot({path:screenshots+'/'+name+'.png',animations:'disabled'})
const contained=(page)=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)
const geom=(el)=>el.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})
try{
 for(const width of [1440,390,320]){
 const height=width===1440?900:width===390?844:568
 const {browser,context,page,errors,calls}=await scope(width,height)
 const home=page.getByRole('textbox',{name:'What would you like to build?'})
 await page.goto(base);await home.waitFor();await page.locator('[data-portal-phase]').waitFor({state:'detached'});assert(await contained(page));await snap(page,'home-'+width)
 await home.fill('I want to build a website for a doctor');await home.press('Enter')
 const planning=page.getByRole('complementary',{name:'Studio chat'})
 await planning.locator('[data-dependency-state="waiting"]').waitFor()
 assert(await contained(page));await snap(page,'questionnaire-'+width)
 // Open and close pending plan artifact.
 const card=page.getByRole('button',{name:/Implementation plan/}).last(),dialog=page.getByRole('dialog',{name:'Implementation plan',exact:true})
 await card.click();await dialog.waitFor();assert((await geom(dialog)).width<=width+1);await snap(page,'pending-artifact-'+width)
 await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert(await card.evaluate(e=>document.activeElement===e))
 const answer=async value=>{
   const field=page.getByPlaceholder('Write your own answer…').last()
   if(!await field.isVisible())await page.getByRole('button',{name:'Other',exact:true}).last().click()
   await field.fill(value);await field.press('Enter')
 }
 await answer('Example Clinic Synthetic')
 await answer('Synthetic wellness services')
 await answer('Synthetic contact page')
 await page.getByRole('button',{name:/You decide the creative direction/}).last().click()
 await page.getByRole('button',{name:'Generate Plan',exact:true}).last().click()
 await planning.locator('[data-dependency-state="plan-ready"]').waitFor()
 assert(await contained(page));await snap(page,'plan-ready-'+width)
 await card.click();await dialog.waitFor();await snap(page,'ready-artifact-'+width)
 if(width<1024)await dialog.locator('summary').click()
 await dialog.getByRole('button',{name:'Verification & next steps'}).click()
 await dialog.getByRole('button',{name:'Back to chat'}).click()
 await page.waitForURL('**/builder?project=*');await page.getByRole('region',{name:'Planning dependency map'}).waitFor()
 assert(await contained(page));await snap(page,'advisory-editor-'+width)
 assert.equal(await page.locator('iframe[title$="website preview"]').count(),0)
 assert.deepEqual(errors,[]);assert(calls.filter(c=>c.m==='POST').every(c=>c.p==='/api/ai/plan'&&!c.body.includes('Example Clinic Synthetic')))
 records.push({width,flow:'home questionnaire artifact builder',status:'pass'})
 await browser.close();activeBrowser=null
 }
 for(const width of [1440,390,320]){
 const height=width===1440?900:width===390?844:568
 const {browser,context,page,errors,calls}=await scope(width,height,original)
 await page.goto(base+'/builder?project=qa-draft')
 const frame=page.frameLocator('iframe[title$="website preview"]')
 await frame.getByRole('heading',{level:1}).waitFor()
 assert(await contained(page));await snap(page,'editor-'+width)
 const sites=page.getByRole('button',{name:'Northline site switcher'})
 await sites.click();const menu=page.getByRole('region',{name:'Sites'});await menu.waitFor();const m=await geom(menu);assert(m.x>=0&&m.x+m.width<=width+1)
 await snap(page,'projects-menu-'+width);await sites.click()
 const sign=page.getByRole('button',{name:'Sign in',exact:true}).first()
 if(await sign.isVisible()){await sign.click();await page.getByRole('dialog').first().waitFor();await snap(page,'account-'+width);await page.keyboard.press('Escape')}
 if(width<1024 && await page.getByRole('button',{name:'Open chat'}).isVisible())await page.getByRole('button',{name:'Open chat'}).click()
 const caps=page.getByRole('button',{name:'Capabilities',exact:true})
 await caps.click();await page.getByRole('button',{name:'Add Store module',exact:true}).waitFor();await snap(page,'capabilities-'+width)
 await caps.click()
 if(width<1024&&await page.getByRole('button',{name:'Collapse chat'}).isVisible())await page.getByRole('button',{name:'Collapse chat'}).click()
 await page.getByRole('button',{name:'Edit',exact:true}).click()
 await frame.getByRole('heading',{level:1}).click()
 const tools=page.getByRole('button',{name:'Show element tools'})
 await tools.waitFor();await tools.click()
 const inspector=page.locator('#studio-element-inspector')
 await inspector.waitFor();assert(await contained(page));await snap(page,'inspector-'+width)
 const form=page.getByRole('textbox',{name:/Describe a change/});assert(await form.isVisible())
 const composer=await geom(form);assert(composer.y>=0&&composer.y+composer.height<=height+1,'composer remains in viewport while tools are open')
 // Climb to the hero section and inspect the actual media studio; do not call AI generation.
 for(let i=0;i<2;i++){const parent=inspector.getByRole('button',{name:/Select parent/}).first();if(await parent.isVisible())await parent.click()}
 const content=inspector.getByRole('tab',{name:'Content',exact:true})
 if(await content.isVisible()){
   await content.click()
   const modes=inspector.getByRole('tablist',{name:'Media studio modes'})
   if(await modes.count()){
      await modes.scrollIntoViewIfNeeded()
      assert(await modes.isVisible());for(const name of ['Library','Generate','Edit','Video'])assert(await modes.getByRole('tab',{name,exact:true}).isVisible())
      await snap(page,'media-controls-'+width)
   }
 }
 // Keep toolbar/inspector in view: any scrollable panel is acceptable; page may not overflow.
 await page.getByRole('button',{name:'Hide element tools'}).click()
 if(width<1024&&await page.getByRole('button',{name:'Collapse chat'}).isVisible())await page.getByRole('button',{name:'Collapse chat'}).click()
 const responsive=page.getByRole('button',{name:'Responsive layout check'});await responsive.click()
 const map=page.locator('[data-dependency-map=true]');await map.waitFor();assert(await contained(page))
 if(await map.getByRole('button',{name:'Hide properties',exact:true}).isVisible())await map.getByRole('button',{name:'Hide properties',exact:true}).click()
 if(await map.getByRole('button',{name:'Up one level'}).isVisible())await map.getByRole('button',{name:'Up one level'}).click()
 await snap(page,'map-before-'+width);console.log('map content', width, await map.locator('[data-map-root]').count(),await map.locator('[data-map-child]').count());await map.locator('[data-map-connectors]').waitFor()
 const connectorEvidence=await map.locator('[data-map-connectors]').evaluate(svg=>{
   const root=svg.parentElement.querySelector('[data-map-root]'),cards=[...svg.parentElement.querySelectorAll('[data-map-child]')]
   const rb=root.getBoundingClientRect(), matrix=svg.getScreenCTM(),trunk=svg.querySelector('[data-map-trunk]')
   const point=(path,len)=>path.getPointAtLength(len).matrixTransform(matrix)
   const start=point(trunk,0),spine=point(trunk,trunk.getTotalLength())
   const close=(x,y)=>Math.abs(x-y)<3
   let connected=close(start.x,rb.left+rb.width/2)&&close(start.y,rb.bottom)
   let intersects=false
   const boxes=[rb,...cards.map(card=>card.getBoundingClientRect())]
   const paths=[trunk,...svg.querySelectorAll('[data-map-connector]')]
   for(const path of paths)for(let i=2;i<path.getTotalLength()-2;i+=4){const p=point(path,i);if(boxes.some(r=>p.x>r.left+3&&p.x<r.right-3&&p.y>r.top+3&&p.y<r.bottom-3))intersects=true}
   for(const card of cards){const path=[...svg.querySelectorAll('[data-map-connector]')].find(p=>p.dataset.mapConnector===card.dataset.mapChild);if(!path){connected=false;continue}const a=point(path,0),end=point(path,path.getTotalLength()),r=card.getBoundingClientRect();if(!close(a.x,spine.x)||!((close(end.x,r.left+r.width/2)&&close(end.y,r.top))||(close(end.x,r.left)&&close(end.y,r.top+r.height/2))))connected=false}
   return {count:cards.length,connected,intersects,columns:getComputedStyle(svg.parentElement.querySelector('[data-map-children]')).gridTemplateColumns.trim().split(/\s+/).length}
 })
 assert(connectorEvidence.count>0&&connectorEvidence.connected&&!connectorEvidence.intersects,JSON.stringify(connectorEvidence))
 assert.equal(connectorEvidence.columns,width===1440?2:1);console.log('connector geometry',width,connectorEvidence);await snap(page,'graph-'+width)
 const advanced=map.getByText('Advanced',{exact:true});await advanced.click();await snap(page,'graph-menu-'+width);await advanced.click()
 await map.getByRole('button',{name:'Back to site'}).click()
 await page.getByRole('button',{name:'Publish site'}).click()
 const publish=page.getByRole('dialog',{name:'Publish site'});await publish.waitFor();assert((await geom(publish)).width<=width+1);await snap(page,'publish-'+width)
 await publish.getByRole('button',{name:'Close publish dialog'}).click()
 assert(await contained(page));assert.deepEqual(errors,[])
 records.push({width,flow:'editor, project/account, capabilities, inspector, graph, publish',status:'pass'})
 await browser.close();activeBrowser=null
 }
 console.log(JSON.stringify(records,null,2))
}finally{if(activeBrowser)await activeBrowser.close();await new Promise(r=>server.close(r))}
