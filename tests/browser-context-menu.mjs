const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {original} from '../src/builderData.ts'
const server=createServer(async(req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname
 const file=p==='/'||p==='/builder'?'dist/index.html':'dist'+p
 try{const b=await readFile(resolve(file));res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml'})[extname(file)]||'application/octet-stream');res.end(b)}
 catch{res.statusCode=404;res.end()}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const calls=[],errors=[]
 await ctx.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==base)return route.abort();if(u.pathname.startsWith('/api/')){calls.push([u.pathname,route.request().method()]);return route.fulfill({status:503,contentType:'application/json',body:'{}'})}return route.continue()})
 await ctx.addInitScript(site=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'context-test',name:'Context test',updatedAt:'fixture',versions:[{site,label:'Original'}],current:0,messages:[]} ]));localStorage.setItem('ourstudio.guest.activeProject.v2','context-test')},original)
 const page=await ctx.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message))
 await page.goto(base+'/builder?project=context-test');await page.locator('[data-portal-phase]').waitFor({state:'detached'})
 const frame=page.frameLocator('iframe[title$="website preview"]')
 const subtitle=frame.locator('[data-el=hero-subtitle]')
 await subtitle.waitFor()
 await subtitle.click({button:'right'})
 const menu=page.getByRole('menu',{name:/Actions for Hero subtitle/})
 await menu.waitFor()
 const ai=menu.getByRole('menuitem',{name:/A\/B AI Builder/})
 assert(await ai.isDisabled())
 assert.equal(await menu.getByRole('menuitem',{name:/AI generate|AI edit|AI remix|AI style pair/}).count(),0)
 assert(await menu.getByRole('menuitem',{name:'Delete',exact:true}).isDisabled())
 await page.waitForFunction(()=>document.querySelector('[role=menu]')?.contains(document.activeElement))
 await page.keyboard.press('ArrowDown')
 assert.equal(await menu.evaluate(el=>el.contains(document.activeElement)),true,JSON.stringify(await page.evaluate(()=>({active:document.activeElement?.outerHTML.slice(0,200),portal:document.querySelector('[data-portal-phase]')?.outerHTML.slice(0,150)}))))
 await page.keyboard.press('Escape');await menu.waitFor({state:'hidden'})
 await subtitle.click({button:'right'});await menu.waitFor()
 await menu.getByRole('menuitem',{name:'Hide',exact:true}).click()
 await subtitle.waitFor({state:'hidden'})
 assert.equal(await subtitle.count(),1,'hidden DOM node preserved')
 const hidden=page.getByLabel('Hidden elements (1)')
 await hidden.waitFor()
 await page.reload();await page.locator('[data-portal-phase]').waitFor({state:'detached'});await hidden.waitFor();await subtitle.waitFor({state:'hidden'})
 for(const width of [390,320]){
  await page.setViewportSize({width,height:844})
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  await hidden.click()
  const show=page.getByRole('button',{name:'Show Hero subtitle',exact:true})
  await show.waitFor()
  const box=await show.boundingBox();assert(box.x>=0&&box.x+box.width<=width+1)
  await hidden.click()
 }
 await hidden.click();await page.getByRole('button',{name:'Show Hero subtitle',exact:true}).click()
 await subtitle.waitFor({state:'visible'})
 // Mobile/touch workflow: select through existing editor and open the actions chip, no right click needed.
 const edit=page.getByRole('button',{name:'Edit',exact:true});if(await edit.isVisible())await edit.click()
 await subtitle.click()
 const chip=page.getByRole('button',{name:'Actions for Hero subtitle',exact:true})
 await chip.waitFor();await chip.click();await menu.waitFor()
 const rect=await menu.boundingBox()
 assert(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=320&&rect.y+rect.height<=844,'compact mobile bounds: '+JSON.stringify(rect))
 await page.keyboard.press('Escape');await menu.waitFor({state:'hidden'})
 assert.equal(await chip.evaluate(el=>document.activeElement===el),true)
 // Use actual page-owned card. Right click the card root; remove an exact item after confirmation.
 await page.setViewportSize({width:1440,height:900})
 const cardId='card-'+original.journeys[0].id
 const card=frame.locator(`[data-el="${cardId}"]`)
 await card.scrollIntoViewIfNeeded()
 await card.dispatchEvent('contextmenu',{bubbles:true,clientX:100,clientY:100})
 const cardMenu=page.getByRole('menu',{name:/Actions for/})
 await cardMenu.waitFor()
 const del=cardMenu.getByRole('menuitem',{name:'Delete',exact:true})
 assert(!await del.isDisabled())
 await del.click();await cardMenu.getByRole('menuitem',{name:'Cancel',exact:true}).click()
 assert.equal(await card.count(),1)
 await del.click();await cardMenu.getByRole('menuitem',{name:'Confirm delete'}).click()
 await card.waitFor({state:'detached'})
 const undo=page.getByRole('status').filter({hasText:'Deleted'}).getByRole('button',{name:'Undo'})
 await undo.waitFor();await undo.click();await card.waitFor()
 assert(calls.every(call=>call[0]==='/api/ai/status'&&call[1]==='GET'))
 assert.equal(errors.length,0,JSON.stringify(errors))
 console.log('PASS actual context menu: only unavailable A/B AI Builder; hide retains DOM, reload, mobile show, 320/390 bounds, touch/keyboard menu and focus, confirmed exact card deletion/undo; no AI payload.')
 await ctx.close()
}finally{await browser.close();server.close()}
