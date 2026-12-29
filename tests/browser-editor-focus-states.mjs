import assert from 'node:assert/strict'
import express from 'express'
import {mkdir,writeFile} from 'node:fs/promises'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen;let server,readyDone;const ready=new Promise(r=>readyDone=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();readyDone()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
const site=structuredClone(original)
const screens=process.env.SCREENSHOT_DIR; if(screens)await mkdir(screens,{recursive:true})
const all=[]
const style=loc=>loc.evaluate(e=>{const c=getComputedStyle(e);return {active:e===document.activeElement,keyboard:e.matches(':focus-visible'),outline:c.outlineStyle,outlineWidth:c.outlineWidth,background:c.backgroundColor,color:c.color,decoration:c.textDecorationLine,shadow:c.boxShadow,border:[c.borderTopWidth,c.borderTopColor],caret:c.caretColor}})
try{for(const [width,height] of [[1440,900],[390,844],[320,568]]){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'})
 const errors=[],posts=[],page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message))
 await context.route('**/*',r=>{const q=r.request();if(new URL(q.url()).origin!==base)return r.abort();if(q.method()==='POST')posts.push(new URL(q.url()).pathname);return r.continue()})
 await context.addInitScript(site=>{if(window!==top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'focus-tester',name:'Focus fixture',versions:[{site,label:'Fixture'}],current:0,updatedAt:'fixture',messages:[]} ]));localStorage.setItem('ourstudio.guest.activeProject.v2','focus-tester')},site)
 const records=[]
 const check=async(loc,label)=>{
   await loc.waitFor();await loc.scrollIntoViewIfNeeded();await page.mouse.move(0,0)
   const before=await style(loc);if(!await page.evaluate(()=>document.activeElement?.matches(':focus-visible')))await page.keyboard.press('Tab');await loc.focus();const iconOnly=await loc.evaluate(e=>e.tagName==='BUTTON'&&!e.textContent?.trim());if(iconOnly)await page.waitForFunction(()=>getComputedStyle(document.activeElement).backgroundColor==='rgb(116, 116, 116)');else await loc.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const after=await style(loc)
   assert(after.active&&after.keyboard,label+': '+JSON.stringify(after));assert.equal(after.outline,'none',label) /* Chromium can report medium width for a non-rendering 'none' outline. */
   assert.equal(after.border[0],before.border[0],label+' border width unchanged');if(parseFloat(after.border[0])>0)assert.equal(after.border[1],before.border[1],label+' rendered border color unchanged')
   assert(!after.shadow.includes('0px 0px 0px 2px'),label+' no frame-shaped shadow')
   if(iconOnly)assert.equal(after.background,'rgb(116, 116, 116)',label+' icon-only keyboard fill is visibly applied');else assert(after.background!==before.background||after.decoration.includes('underline'),label+' actual keyboard focus indicator')
   if(screens&&['remaining-work-keyboard','publish-close','account-close','brand-kit-tab','map-root'].includes(label))await page.screenshot({path:screens+'/'+label+'-'+width+'.png'})
   records.push({label,before,after});console.log('focus passed',width,label)
 }
 const settle=()=>page.waitForFunction(()=>document.querySelector('.os-route-target')?.dataset.studioRouteScene==='settled')
 await page.goto(base);await settle()
 const chooser=page.getByRole('button',{name:'Choose site'});await check(chooser,'home-site-picker');await chooser.press('Enter')
 const open=page.getByRole('button',{name:'Open Focus fixture in editor'});await check(open,'home-open-arrow');await open.click();await page.waitForURL('**/builder?project=focus-tester');await settle()
 console.log('actual builder',await page.evaluate(()=>({route:location.href,frameTitles:[...document.querySelectorAll('iframe')].map(x=>x.title),content:document.querySelector('.os-route-target')?.innerText.slice(0,300)})));await page.getByRole('button',{name:'Publish site'}).waitFor()
 if(width<1024){const openChat=page.getByRole('button',{name:'Open chat',exact:true});if(await openChat.isVisible())await openChat.click()}
 const todoComposer=page.getByRole('textbox',{name:'Describe a website change'});await todoComposer.fill('To-do list');await todoComposer.press('Enter')
 const summary=page.getByRole('region',{name:'Project next steps'}).locator('summary')
 await check(summary,'remaining-work-keyboard');await summary.press('Enter');assert.equal(await summary.evaluate(e=>e.parentElement.open),true)
 await summary.evaluate(e=>e.blur());await summary.click();const pointer=await style(summary);assert.equal(pointer.keyboard,false);assert.equal(pointer.outline,'none');assert.equal(await summary.evaluate(e=>e.parentElement.open),false)
 if(screens)await page.screenshot({path:screens+'/remaining-work-pointer-'+width+'.png'})
 const brand=page.getByRole('button',{name:'Edit Brand Kit',exact:true}).last();await check(brand,'brand-kit-button');await brand.press('Enter')
 const logoTab=page.getByRole('tablist',{name:'Brand Kit sections'}).getByRole('tab',{name:'Logo',exact:true});await check(logoTab,'brand-kit-tab')
 const closeBrand=page.getByRole('button',{name:'Close Brand Kit'});await check(closeBrand,'brand-kit-close');await closeBrand.press('Enter')
 if(width<1024&&await page.getByRole('button',{name:'Collapse chat'}).isVisible())await page.getByRole('button',{name:'Collapse chat'}).click()
 const sign=page.getByRole('button',{name:'Sign in',exact:true}).first();await check(sign,'account-trigger');await sign.press('Enter')
 const account=page.getByRole('dialog',{name:'OurStudio account'});await account.waitFor();await check(account.getByRole('button',{name:'Close account dialog'}),'account-close')
 for(let i=0;i<10;i++){await page.keyboard.press('Tab');assert(await account.evaluate(e=>e.contains(document.activeElement)))}
 await page.keyboard.press('Escape');await account.waitFor({state:'hidden'});assert(await sign.evaluate(e=>e===document.activeElement))
 const responsive=page.getByRole('button',{name:'Responsive layout check'});await check(responsive,'responsive-check')
 if(await responsive.getAttribute('data-responsive-status')==='verified')assert.equal((await responsive.innerText()).trim(),'')
 await responsive.press('Enter');const map=page.locator('[data-dependency-map=true]');await map.waitFor()
 await check(map.locator('[data-map-root]'),'map-root');const back=map.getByRole('button',{name:'Back to site'});await check(back,'map-back');await back.press('Enter')
 const publishButton=page.getByRole('button',{name:'Publish site'});await check(publishButton,'publish-button');await publishButton.press('Enter')
 const publish=page.getByRole('dialog',{name:'Publish site'});await publish.waitFor();await check(publish.getByRole('button',{name:'Close publish dialog'}),'publish-close')
 for(let i=0;i<8;i++){await page.keyboard.press('Tab');assert(await publish.evaluate(e=>e.contains(document.activeElement)))}
 await page.keyboard.press('Escape');await publish.waitFor({state:'hidden'})
 assert.deepEqual(errors,[]);assert.deepEqual(posts,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
 all.push({width,height,records,pointer});console.log('PASS editor keyboard fill/underline, no focus frames, pointer details, account/publish traps, responsive map and Brand Kit',width,records.length);await context.close()
}}finally{await browser.close();await new Promise(r=>server.close(r))}
if(screens)await writeFile(screens+'/focus-receipt.json',JSON.stringify(all,null,2))
