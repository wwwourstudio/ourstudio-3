import assert from 'node:assert/strict'
import express from 'express'
import {createBlankProject,createDefaultProject} from '../src/projectStorage.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,resolve
const ready=new Promise(r=>resolve=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolve()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 for(const width of [1440,390,320]){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'})
 const page=await context.newPage(),posts=[],errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await context.route('**/*',async route=>{const req=route.request(),url=new URL(req.url());if(url.origin!==base)return route.abort();if(req.method()==='POST')posts.push({path:url.pathname,body:req.postData()});return route.continue()})
 await page.goto(base)
 const input=page.getByRole('textbox',{name:'What would you like to build?'})
 await input.fill('Build a doctor website')
 const enhance=page.getByRole('button',{name:'Enhance prompt locally'})
 await enhance.click()
 const dialog=page.getByRole('dialog',{name:'Review local website brief'})
 await dialog.waitFor()
 const edit=dialog.getByRole('textbox',{name:'Edit original request'})
 await edit.fill('Delete the store');assert(await dialog.getByRole('button',{name:'Use brief'}).isDisabled())
 await edit.fill('Create a travel blog called River Journal')
 assert(await dialog.getByText(/Declared title: River Journal/).isVisible())
 await dialog.getByRole('button',{name:'Cancel'}).click()
 assert.equal(await input.inputValue(),'Build a doctor website')
 assert.deepEqual(posts,[])
 await enhance.click()
 await edit.fill('Create a travel blog called River Journal')
 const rect=await dialog.boundingBox();assert(rect.x>=0&&rect.x+rect.width<=width+1)
 await dialog.getByRole('button',{name:'Use brief'}).click()
 assert.match(await input.inputValue(),/^Create a travel blog called River Journal\n\nLocal website brief/)
 assert.deepEqual(posts,[]);assert.equal(new URL(page.url()).pathname,'/')
 await input.press('Enter')
 const frame=page.frameLocator('iframe[title$="website preview"]')
 await frame.getByRole('heading',{name:'River Journal'}).waitFor({timeout:30000})
 assert.deepEqual(posts,[]);assert.deepEqual(errors,[])
 console.log('PASS exact editable review, no autosend, blog route and no POST',width)
 await context.close()
 }
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const blank=createBlankProject('Planning fixture'),sibling=createDefaultProject('Sibling fixture')
 await context.addInitScript(({blank,sibling})=>{if(window===window.top&&!localStorage.getItem('ourstudio.guest.projects.v2')){localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([blank,sibling]));localStorage.setItem('ourstudio.guest.activeProject.v2',blank.id)}},{blank,sibling})
 const page=await context.newPage(),posts=[]
 await context.route('**/*',async route=>{const req=route.request(),url=new URL(req.url());if(url.origin!==base)return route.abort();if(req.method()==='POST')posts.push({path:url.pathname,body:req.postData()});return route.continue()})
 await page.goto(base+'/builder?project='+blank.id)
 const chat=page.getByRole('complementary',{name:'Studio chat'})
 const input=chat.getByRole('textbox',{name:'Describe a website change'})
 await input.fill('Build a doctor website')
 await chat.getByRole('button',{name:'Enhance prompt locally'}).click()
 await page.getByRole('button',{name:'Use brief'}).click()
 assert.deepEqual(posts,[]);assert.match(await input.inputValue(),/^Build a doctor website/)
 const siblingBefore=await page.evaluate(id=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id===id),sibling.id)
 assert.deepEqual(siblingBefore,sibling)
 await input.press('Enter')
 await chat.getByText('Doctor or clinic website: What is the exact public business or practice name?',{exact:true}).last().waitFor({timeout:30000})
 const plan=posts.filter(x=>x.path==='/api/ai/plan')
 assert.equal(plan.length,1);assert.equal(JSON.parse(plan[0].body).category,'clinic');assert(!plan[0].body.includes('Build a doctor website'))
 const siblingAfter=await page.evaluate(id=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id===id),sibling.id)
 assert.deepEqual(siblingAfter,siblingBefore)
 console.log('PASS builder initial graph, exactly one typed POST, unchanged sibling')
 await context.close()
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
