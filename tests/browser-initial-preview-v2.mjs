import assert from 'node:assert/strict'
import express from 'express'
import {paletteFromAccent} from '../src/brandPalette.ts'
import {contrastRatio} from '../src/branding.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,done
const ready=new Promise(r=>done=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();done()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 for(const [width,height,prompt,title,section] of [
  [1440,900,'Build a photography website','[Add your headline]','Gallery'],
  [390,844,'Build a rental website named "Studio One" with booking','Studio One','Rentals'],
  [320,568,'Create a dark website for an architecture business','[Add your headline]',null],
  [390,844,'Build a blue and green website for a doctor','[Add your headline]',null]
 ]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'})
  const page=await context.newPage(),posts=[],errors=[],outbound=[]
  page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==base){outbound.push(u.hostname);return r.abort()}if(r.request().method()==='POST')posts.push(u.pathname);return r.continue()})
  await page.goto(base)
  await page.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor({timeout:30000})
  const home=page.getByRole('textbox',{name:'What would you like to build?'})
  await home.fill(prompt);await page.getByRole('button',{name:'Send prompt',exact:true}).waitFor();assert.equal(await home.inputValue(),prompt);await home.press('Enter')
  const frame=page.frameLocator('iframe[title$="website preview"]')
  await frame.getByRole('heading',{level:1,name:title,exact:true}).waitFor({timeout:20000})
  assert.equal(await frame.locator('img').count(),0);assert.equal(await frame.locator('form').count(),0)
  assert.equal(await frame.getByText('Local preview · not published',{exact:true}).count(),1)
  if(section){assert.equal(await frame.getByRole('heading',{name:section,exact:true}).count(),1);assert.equal(await frame.locator('.os-preview-slot').count(),3)}
  else assert.equal(await frame.locator('.os-preview-slot').count(),0)
  assert(await frame.locator('body').evaluate(e=>e.scrollWidth<=e.ownerDocument.defaultView.innerWidth+1))
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  await page.waitForFunction(()=>{const raw=localStorage.getItem('ourstudio.guest.projects.v2');if(!raw)return false;const pr=JSON.parse(raw).find(p=>p.id===localStorage.getItem('ourstudio.guest.activeProject.v2'));return pr?.versions[pr.current].site.sourceKind==='axiom.local-preview.v2'})
  if(prompt.includes('blue and green')){
   const hx=s=>'#'+s.match(/\d+/g).slice(0,3).map(n=>Number(n).toString(16).padStart(2,'0')).join('')
   const primary=paletteFromAccent('#2563eb'), secondary=paletteFromAccent('#16a34a')
   const header=await frame.locator('[data-el=header]').evaluate(e=>({fg:getComputedStyle(e).color,bg:getComputedStyle(e).backgroundColor}))
   const hero=await frame.locator('[data-el=section-hero]').evaluate(e=>({fg:getComputedStyle(e).color,bg:getComputedStyle(e).backgroundColor}))
   const btn=await frame.locator('[data-el=hero-cta]').evaluate(e=>({fg:getComputedStyle(e).color,bg:getComputedStyle(e).backgroundColor}))
   assert.equal(hx(header.bg),primary.headerBg);assert.equal(hx(hero.bg),secondary.heroBg);assert.equal(hx(btn.bg),primary.accent)
   for(const pair of [header,hero,btn])assert(contrastRatio(hx(pair.fg),hx(pair.bg))>=4.5)
   console.log('Verified rendered requested roles',header.bg,hero.bg,btn.bg)
  }
  await page.reload()
  await frame.getByRole('heading',{level:1,name:title,exact:true}).waitFor({timeout:15000})
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[])
  console.log('PASS exact local preview and reload',width,height,'external origins intercepted/blocked',new Set(outbound).size)
  await context.close()
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
