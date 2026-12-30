import assert from 'node:assert/strict'
import express from 'express'
import {readFile} from 'node:fs/promises'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,resolve
const ready=new Promise(r=>resolve=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolve()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const first={id:'logo-fixture',name:'Owner fixture',updatedAt:'fixture',versions:[{site:{...structuredClone(original),textOverrides:{...original.textOverrides,brand:'Owner Studio'}},label:'Original'}],current:0,messages:[]}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
try{
 for(const width of [1440,390]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',acceptDownloads:true}),page=await ctx.newPage(),posts=[],errors=[]
  await ctx.addInitScript(p=>{if(window===top&&!localStorage.getItem('ourstudio.guest.projects.v2')){localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({completed:true,dismissed:true,lastChapter:0}));localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)}},first)
  page.on('pageerror',e=>errors.push(e.message));await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(r.request().method()==='POST')posts.push(u.pathname);return r.continue()})
  await page.goto(base+'/builder?project=logo-fixture');await page.locator('iframe[title$="website preview"]').waitFor();await page.locator('[data-portal-phase]').waitFor({state:'detached'})
  if(width<1024&&await page.getByRole('button',{name:'Open chat'}).isVisible())await page.getByRole('button',{name:'Open chat'}).click()
  await page.getByRole('region',{name:'Site DNA',exact:true}).getByRole('button',{name:'Edit Site DNA'}).click()
  await page.getByRole('tab',{name:'Logo',exact:true}).click();await page.getByRole('textbox',{name:'Logo brand text'}).fill('Owner Studio')
  await page.getByLabel('Vector mark geometry').selectOption('diamond');await page.getByRole('button',{name:'Geometric',exact:true}).click()
  await page.getByRole('button',{name:'Generate SVG'}).click();await page.getByRole('button',{name:/Diamond Geometric 1/}).waitFor()
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0]);assert.equal((await saved()).versions.length,1)
  await page.getByRole('button',{name:'More variations'}).click();await page.getByRole('button',{name:/Diamond Geometric 3/}).click()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0].versions.length===2)
  const p=await saved();assert.equal(p.versions[p.current].site.logo.shapeSource,'local-geometry');assert.equal(p.versions[p.current].site.logo.name,'Diamond Geometric 3');assert.equal(p.versions[p.current].site.logo.text,'Owner Studio');assert(p.versions[p.current].site.logo.aiShapes.length>0)
  const event=page.waitForEvent('download');await page.getByRole('button',{name:'SVG',exact:true}).click();const download=await event;const svg=await readFile(await download.path(),'utf8');assert(svg.includes('Owner Studio'));assert(svg.includes('<polygon'));assert(!/@import|https:|<script/.test(svg));
  await page.reload();await page.locator('[data-portal-phase]').waitFor({state:'detached'});assert.equal((await saved()).versions.length,2)
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  console.log('PASS local vector generation, explicit apply, exported network-independent SVG, reload, no POST, no viewport overflow:',width)
  await ctx.close()
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
