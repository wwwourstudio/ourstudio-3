import assert from 'node:assert/strict'
import express from 'express'
import {mkdir} from 'node:fs/promises'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,done;const ready=new Promise(r=>done=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();done()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
const screens=process.env.SCREENSHOT_DIR
if(screens)await mkdir(screens,{recursive:true})
const fixture={id:'sidebar-test',name:'Resize fixture',updatedAt:'fixture',versions:[{site:structuredClone(original),label:'Original'}],current:0,messages:[]}
const KEY='ourstudio.ui.studioChatWidth.v1'
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const page=await context.newPage(),errors=[],posts=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(30000)
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(r.request().method()==='POST')posts.push(u.pathname);return r.continue()})
 await context.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)},fixture)
 const dock=page.locator('#studio-chat-dock'),divider=page.getByRole('separator',{name:'Resize studio chat'}),preview=page.locator('.os-studio-preview'),root=page.locator('.os-studio-workspace')
 const settle=async()=>{await page.locator('iframe[title$="website preview"]').waitFor();await page.locator('[data-studio-route-scene=settled][data-studio-route-view=builder]').waitFor()}
 await page.goto(base+'/builder?project=sidebar-test');await settle();await divider.waitFor()
 const widthOf=async locator=>(await locator.boundingBox()).width
 const widthNear=async n=>{await page.waitForFunction(n=>Math.abs(document.querySelector('#studio-chat-dock').getBoundingClientRect().width-n)<1,n);assert(Math.abs(await widthOf(dock)-n)<1)}
 const checkBounds=async()=>{const b=await dock.boundingBox(),p=await preview.boundingBox(),workspace=await root.boundingBox();assert(Math.abs(b.width+p.width-workspace.width)<=1);assert(p.width>=479);assert(b.width>=299);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),await page.evaluate(()=>innerWidth));assert(Math.abs(Number(await divider.getAttribute('aria-valuenow'))-b.width)<=1)}
 const dragBy=async delta=>{const b=await divider.boundingBox(),x=b.x+b.width/2,y=b.y+b.height*.55;await page.mouse.move(x,y);assert.equal(await divider.evaluate(e=>getComputedStyle(e).cursor),'col-resize');assert.equal(await divider.evaluate(e=>getComputedStyle(e,'::after').opacity),'1');await page.mouse.down();await root.locator('xpath=self::*[@data-studio-sidebar-dragging]').waitFor();assert.equal(await page.locator('iframe[title$="website preview"]').evaluate(e=>getComputedStyle(e).pointerEvents),'none');await page.mouse.move(x+delta,y,{steps:8});await page.mouse.up();await page.waitForFunction(()=>!document.querySelector('[data-studio-sidebar-dragging]'));assert.notEqual(await page.locator('iframe[title$="website preview"]').evaluate(e=>getComputedStyle(e).pointerEvents),'none')}
 const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')))
 const initial=await stored()
 await widthNear(403.2);await checkBounds()
 const composer=page.getByRole('textbox',{name:'Describe a website change'});await composer.fill('Unsent text remains in the editor')
 await dragBy(180);await widthNear(583);assert.equal(await composer.inputValue(),'Unsent text remains in the editor');await checkBounds()
 if(screens)await page.screenshot({path:screens+'/sidebar-wider-1440.png'})
 await dragBy(1200);await widthNear(720);await checkBounds()
 await dragBy(-1000);await widthNear(300);await checkBounds()
 await divider.focus();await divider.press('ArrowRight');await widthNear(324);await divider.press('Shift+ArrowRight');await widthNear(372);await divider.press('ArrowLeft');await widthNear(348)
 await divider.press('End');await widthNear(720);await divider.press('Home');await widthNear(300);await divider.press('Enter');await widthNear(403.2);assert.equal(await page.evaluate(k=>localStorage.getItem(k),KEY),null)
 await dragBy(160);await widthNear(563);assert.equal(await page.evaluate(k=>localStorage.getItem(k),KEY),'563')
 // A cancelled drag restores the previous width and releases the preview.
 const box=await divider.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height*.55);await page.mouse.down();await page.mouse.move(box.x+box.width/2+50,box.y+box.height*.55,{steps:3});await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.mouse.up();await widthNear(563);assert.equal(await page.evaluate(k=>localStorage.getItem(k),KEY),'563');await checkBounds()
 await page.reload();await settle();await widthNear(563)
 await page.getByRole('button',{name:'Expand preview',exact:true}).click();await divider.waitFor({state:'hidden'});assert.equal(await dock.isVisible(),false);assert(Math.abs(await widthOf(preview)-1440)<=1)
 await page.getByRole('button',{name:'Exit expanded preview'}).click();await divider.waitFor();await widthNear(563)
 await page.setViewportSize({width:1024,height:768});await widthNear(544);await checkBounds();assert.equal(await divider.getAttribute('aria-valuemax'),'544')
 if(screens)await page.screenshot({path:screens+'/sidebar-bounded-1024.png'})
 await page.setViewportSize({width:1440,height:900});await widthNear(563);await divider.dblclick();await widthNear(403.2)
 // Restoring mobile/tablet never exposes the desktop handle, changes their
 // stacked chat geometry, or mutates the saved workspace projects.
 for(const [width,height] of [[768,900],[390,844],[320,568],[844,390]]){
  await page.setViewportSize({width,height});await divider.waitFor({state:'hidden'})
  const open=page.getByRole('button',{name:'Open chat',exact:true});if(await open.isVisible())await open.click()
  await dock.waitFor();assert.equal(await divider.isVisible(),false)
  const b=await dock.boundingBox(),p=await preview.boundingBox();assert(b.x>=-1&&p.x>=-1&&b.x+b.width<=width+1&&p.x+p.width<=width+1)
  if(height>=430){assert(Math.abs(b.width-width)<=1);assert(Math.abs(p.width-width)<=1)}
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  if(screens&&width===390)await page.screenshot({path:screens+'/sidebar-mobile-390.png'})
 }
 assert.deepEqual((await stored()).map(p=>({id:p.id,versions:p.versions})),initial.map(p=>({id:p.id,versions:p.versions})))
 assert.deepEqual(errors,[]);assert.deepEqual(posts,[])
 await context.close();console.log('PASS actual builder divider desktop drag/cancel/capture, limits, keyboard/reset, reload persistence, full preview, 1024 desktop and unchanged 768/390/320 + landscape mobile, unsent text and project versions preserved')
}finally{await browser.close();await new Promise(r=>server.close(r))}
