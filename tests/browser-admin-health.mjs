import assert from 'node:assert/strict'
import express from 'express'
import {createServer} from 'vite'
import {createAdminRouter} from '../src/server/adminRoutes.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const app=express()
let authorized=true
app.use('/api/admin',createAdminRouter({mode:'fixture',dedicatedAdminUid:'admin',async authenticate(token){return {uid:token,verified:true,platformAdmin:authorized&&token==='admin'}},async readPlatformEvidence(){return [{id:'compiler',status:'verified-local',receipt:'a'.repeat(64)},{id:'release',status:'unavailable'}]}}))
const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},appType:'spa',esbuild:{jsx:'automatic'}})
app.use(vite.middlewares)
const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox'],headless:true})
 const page=await browser.newPage(),errors=[],external=[],posts=[]
 page.on('request',req=>{if(req.method()==='POST')posts.push(req.url())})
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==base){external.push(u.hostname);return route.abort()}return route.continue()})
 await page.goto(base+'/tests/admin-fixture.html')
 await page.getByRole('button',{name:'Account menu'}).click();await page.getByRole('menu').waitFor({state:'attached'})
 await page.waitForTimeout(300);assert.equal(await page.getByRole('menuitem',{name:'Private Dojo'}).count(),0)
 await page.getByRole('button',{name:'Admin fixture'}).click();await page.getByRole('button',{name:'Account menu'}).click()
 const entry=page.getByRole('menuitem',{name:'Private Dojo'});await entry.waitFor();await entry.click()
 const dialog=page.getByRole('dialog',{name:'Private Dojo'});await dialog.waitFor()
 await dialog.getByRole('button',{name:'Compiler status'}).waitFor()
 for(const width of [320,390,1440]){await page.setViewportSize({width,height:800});const dims=await dialog.evaluate(e=>({scroll:e.scrollWidth,width:e.clientWidth,areas:e.querySelectorAll('main').length}));assert(dims.scroll<=dims.width+1);assert.equal(dims.areas,1);const input=dialog.getByRole('textbox',{name:'Ask Dojo'}),enhance=dialog.getByRole('button',{name:'AI enhance prompt'});await input.fill('');assert.equal(await enhance.count(),0);await input.fill('Read only platform question');assert(await enhance.isDisabled());const rect=await enhance.boundingBox();assert(rect.width>=40&&rect.height>=40&&rect.x+rect.width<=width+1);assert.equal(await enhance.locator('svg').getAttribute('width'),'22');assert(await enhance.locator('.os-assist-glint').evaluate(e=>e.getAnimations().some(a=>a.playState==='running')));await enhance.hover();assert(await enhance.locator('.os-assist-star').evaluate(e=>e.getAnimations().some(a=>a.playState==='running')));await enhance.focus();await page.keyboard.press('Enter');assert.equal(await input.inputValue(),'Read only platform question');assert.equal(posts.length,0);await input.fill('')}
 await dialog.getByRole('button',{name:'Compiler status'}).click()
 await dialog.getByText('Platform evidence (1)',{exact:true}).waitFor()
 await dialog.getByText('Platform evidence (1)',{exact:true}).click()
 await dialog.locator('li').filter({hasText:'Graph compiler · verified-local'}).waitFor()
 assert((await dialog.innerText()).includes('not live platform health'))
 authorized=false
 await dialog.getByRole('button',{name:'Release status'}).click();await dialog.getByRole('alert').waitFor()
 assert.equal(await dialog.locator('li').filter({hasText:'Graph compiler · verified-local'}).count(),0)
 await dialog.getByRole('button',{name:'Close private Dojo'}).click()
 assert.deepEqual(errors,[]);assert(external.every(host=>host==='fonts.googleapis.com'))
 console.log('PASS actual isolated admin chat component + real loopback authority: ordinary account menu denied, dedicated admin single pane 320/390/1440, evidence query, revocation clears old evidence, only blocked shared CSS font attempt, no external request continued or page errors')
}finally{if(browser)await browser.close();await vite.close();await new Promise(r=>server.close(r))}
