import assert from 'node:assert/strict'
import express from 'express'
import {paletteFromAccent} from '../src/brandPalette.ts'
import {contrastRatio} from '../src/branding.ts'
import {buildHomepageSiteFromVariant} from '../src/aiClient'
import {createBlankProject} from '../src/projectStorage'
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
  [1440,900,'Build a photography website','Photography','Gallery'],
  [390,844,'Build a rental website named "Studio One" with booking','Studio One','Rentals'],
  [320,568,'Create a dark website for an architecture business','Architecture',null],
  [390,844,'Build a blue and green website for a doctor','Healthcare',null]
 ]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'})
  const page=await context.newPage(),posts=[],errors=[],outbound=[]
  page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==base){outbound.push(u.hostname);return r.abort()}if(r.request().method()==='POST')posts.push(u.pathname);return r.continue()})
  await page.goto(base)
  await page.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor({timeout:30000})
  const home=page.getByRole('textbox',{name:'What would you like to build?'})
  await home.fill(prompt);await page.getByRole('button',{name:'Send prompt',exact:true}).waitFor();assert.equal(await home.inputValue(),prompt);await home.press('Enter')
  const choices=page.getByRole('radiogroup',{name:'Preview draft direction'});await choices.waitFor({timeout:30000});const skip=page.getByRole('button',{name:'Skip',exact:true});if(await skip.isVisible())await skip.click();await choices.getByRole('radio').first().click()
  const frame=page.frameLocator('iframe[title$="website preview"]')
  await frame.getByRole('heading',{level:1,name:title,exact:true}).waitFor({timeout:20000})
  assert.equal(await frame.locator('img').count(),0);assert.equal(await frame.locator('form').count(),0)
  assert.equal(await frame.getByText('Local preview · not published',{exact:true}).count(),1)
  if(section){await frame.locator('[data-el="hero-cta"]').click();await frame.getByRole('heading',{name:section,exact:true}).waitFor();assert.equal(await frame.locator('.os-preview-slot').count(),0);await frame.locator('[data-el=brand]').click();await frame.getByRole('heading',{level:1,name:title,exact:true}).waitFor()}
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
  if(prompt.includes('doctor')){
   const open=page.getByRole('button',{name:'Open chat',exact:true});if(await open.isVisible())await open.click()
   const group=page.getByRole('radiogroup',{name:'Preview draft direction'})
   await group.getByRole('radio',{name:/Artwork-first stacked/}).click()
   await frame.locator('[data-original-art="health"][data-art-composition="stacked"]').waitFor()
   assert.deepEqual(posts,[])
   if(await open.isVisible())await open.click()
   await page.getByRole('button',{name:'Use B',exact:true}).click()
   try{await page.getByText('What public name should appear in the header?',{exact:true}).last().waitFor({timeout:10000})}catch(e){console.log('MOBILE PAIR failure DOM',await page.locator('body').innerText());console.log('STATE',await page.evaluate(()=>{const ps=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'));const p=ps.find(x=>x.id===localStorage.getItem('ourstudio.guest.activeProject.v2'));return {id:p.id,current:p.current,versions:p.versions.length,message:p.messages.map(m=>({reply:m.reply,versionIndex:m.versionIndex,locked:m.abChoices?.locked,selected:m.abChoices?.selected,receipt:m.localPreviewExecution})),art:p.versions[p.current]?.site.previewArt}}));throw e}
   assert.equal(posts.filter(x=>x==='/api/ai/plan').length,0)
   console.log('PASS mobile explicit B choice comes before first question')
  }
  console.log('PASS exact local preview and reload',width,height,'external origins intercepted/blocked',new Set(outbound).size)
  await context.close()
 }
 const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
 const blank=createBlankProject()
 await ctx.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)},blank)
 const empty=await ctx.newPage()
 await empty.goto(base+'/builder?project='+blank.id);await empty.locator('[data-studio-route-scene=settled]').waitFor();const skipEmpty=empty.getByRole('button',{name:'Skip',exact:true});if(await skipEmpty.isVisible())await skipEmpty.click()
 const composer=empty.getByRole('textbox',{name:'Describe a website change'})
 await composer.fill('Build a doctor website');await composer.press('Enter')
 await empty.getByRole('radiogroup',{name:'Preview draft direction'}).waitFor({timeout:30000})
 const first=empty.getByText('Doctor or clinic website: What is the exact public business or practice name?',{exact:true}).last()
 assert.equal(await first.count(),0)
 await empty.getByRole('button',{name:'Use A',exact:true}).click();await first.waitFor({timeout:30000})
 await ctx.close();console.log('PASS actual empty builder composer same first-pair-before-questions workflow')
 const plan={originalPrompt:'Build a doctor website',archetype:'services',brandName:'Example Clinic',answers:[]}
 const old=await buildHomepageSiteFromVariant({title:'A',summary:'A',swatch:'#2563eb',heroTitle:'Example Clinic',heroSubtitle:'Owner supplied wording',heroKicker:'Welcome',heroCta:'Explore'},'Example Clinic','services',plan)
 for(const phase of ['awaiting-homepage-ab','compiled'])for(const width of [320,390,1440]){
   const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],posts=[];page.on('pageerror',e=>errors.push(e.message))
   await context.route('**/*',r=>{if(new URL(r.request().url()).origin!==base)return r.abort();if(r.request().method()==='POST')posts.push(r.request().url());return r.continue()})
   const site={...old,buildPhase:phase},project={...createBlankProject('Example Clinic'),id:'proj-old-ab-fixture',versions:[{site,label:'Historic'}],current:0,messages:[]}
   await context.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)},project)
   await page.goto(base+'/builder?project='+project.id);const frame=page.frameLocator('iframe[title$="website preview"]');await frame.getByRole('heading',{level:1,name:'Example Clinic'}).waitFor({timeout:30000})
   const visible=await frame.locator('body').innerText();assert(!/Mountain peaks|Northline|Add your headline|Add approved content/.test(visible));assert.equal(await frame.locator('img').count(),0);assert.equal(await frame.locator('.os-preview-slot').count(),0)
   assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);await context.close();console.log('PASS historic owner A/B or compiled preview without demo mountain/brackets',phase,width)
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
