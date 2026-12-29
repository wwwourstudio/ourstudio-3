import assert from 'node:assert/strict'
import express from 'express'
import {mkdir} from 'node:fs/promises'
import {original} from '../src/builderData.ts'
import {buildDependencyMap} from '../src/dependencyMap.ts'
import {draftRepairQuestion} from '../src/repairQuestion.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,resolve
const ready=new Promise(r=>resolve=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolve()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const site={...structuredClone(original),branding:{wordmarkOnly:true},textOverrides:{brand:''}}
const first={id:'brand-one',name:'Owner fixture',updatedAt:'fixture',versions:[{site,label:'Original'}],current:0,messages:[]}
const legacyBinding=draftRepairQuestion(site,'brand-two',0,'leaf-brand-kit')
const second={id:'brand-two',name:'Other fixture',updatedAt:'fixture',versions:[{site:{...structuredClone(site),title:'Other project'},label:'Original'}],current:0,messages:[{prompt:legacyBinding.prompt,reply:'Old generic form',repairQuestion:legacyBinding,clarifyingQuestions:[{question:'What should be used for Brand Kit?',options:[]}]}]}
const validSite={...structuredClone(site),textOverrides:{brand:'Existing approved name','footer-brand':'Existing approved name'}}
const existingLegacy=draftRepairQuestion(site,'brand-existing',0,'leaf-brand-kit')
const existing={id:'brand-existing',name:'Existing valid fixture',updatedAt:'fixture',versions:[{site:validSite,label:'Original'}],current:0,messages:[{prompt:existingLegacy.prompt,reply:'Legacy question',repairQuestion:existingLegacy,clarifyingQuestions:[{question:'What should be used for Brand Kit?',options:[]}]}]}
const uploadFixture={id:'brand-upload',name:'Local logo fixture',updatedAt:'fixture',versions:[{site:structuredClone(site),label:'Original'}],current:0,messages:[]}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
const screens=process.env.SCREENSHOT_DIR||'/tmp/os-brand-kit-guided';await mkdir(screens,{recursive:true})
try{
 for(const width of [1440,390,320]){
  const ctx=await browser.newContext({viewport:{width,height:width===1440?900:844},reducedMotion:'reduce'}),page=await ctx.newPage(),posts=[],errors=[]
  await ctx.addInitScript(p=>{if(window===top&&!localStorage.getItem('ourstudio.guest.projects.v2')){localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify(p));localStorage.setItem('ourstudio.guest.activeProject.v2',p[0].id)}},[first,second,existing,uploadFixture])
  page.on('pageerror',e=>errors.push(e.message));await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(r.request().method()==='POST')posts.push(u.pathname);return r.continue()})
  await page.goto(base+'/builder?project=brand-one');await page.locator('iframe[title$="website preview"]').waitFor();await page.locator('[data-portal-phase]').waitFor({state:'detached'})
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')))
  await page.getByRole('button',{name:/\d+ errors/}).click()
  const row=page.getByRole('log',{name:'Diagnostics messages'}).getByText('Confirm a wordmark or upload a logo.',{exact:true}).locator('xpath=../..')
  await row.waitFor();await row.getByRole('button',{name:'Show map'}).click()
  const map=page.getByRole('region',{name:'Compiler dependency map'})
  await map.waitFor();await map.getByRole('complementary',{name:'Dependency details'}).getByRole('button',{name:'Review Brand Kit',exact:true}).click()
  const chat=page.getByRole('complementary',{name:'Studio chat'}),card=chat.getByRole('region',{name:'Brand Kit workflow'})
  await card.waitFor();assert.equal(await chat.getByRole('textbox',{name:'Your answer'}).count(),0)
  assert(await card.getByRole('button',{name:'Use existing kit'}).isDisabled())
  await card.getByRole('button',{name:'Create brand kit'}).click()
  const next=card.getByRole('button',{name:'Continue',exact:true})
  assert(await next.isDisabled());assert.equal((await saved())[0].versions.length,1)
  await card.getByRole('button',{name:width===390?'Obsidian':'Editorial Pine',exact:true}).click();await next.click()
  await card.getByRole('combobox',{name:'Brand font pairing'}).selectOption('manrope');await next.click()
  await card.getByRole('button',{name:'Soft · solid',exact:true}).click();await next.click()
  await card.getByRole('button',{name:'Text wordmark',exact:true}).click()
  await card.getByRole('textbox',{name:'Brand wordmark'}).fill('unknown')
  const review=card.getByRole('button',{name:'Review kit',exact:true})
  assert(await review.isDisabled());assert.equal((await saved())[0].versions.length,1)
  await card.getByRole('textbox',{name:'Brand wordmark'}).fill('Owner confirmed mark');await review.click()
  const approval=card.getByRole('button',{name:'Approve & save brand kit'});await approval.waitFor();assert(await approval.isEnabled())
  await approval.scrollIntoViewIfNeeded();await page.screenshot({path:screens+'/review-'+width+'.png'})
  await approval.click()
  await page.waitForFunction(()=>{const a=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id==='brand-one');return a.versions.length===2&&a.messages.some(m=>m.brandKitWorkflow?.status==='approved')})
  let projects=await saved(),p=projects.find(p=>p.id==='brand-one'),other=projects.find(p=>p.id==='brand-two')
  assert.equal(p.versions[p.current].site.textOverrides.brand,'Owner confirmed mark')
  assert.equal(buildDependencyMap(p.versions[p.current].site).nodeMap['leaf-brand-kit'].issues.length,0)
  assert.equal(other.versions.length,1);assert.equal(other.versions[0].site.textOverrides.brand,'')
  await page.reload();await page.locator('[data-portal-phase]').waitFor({state:'detached'})
  assert.equal((await saved()).find(p=>p.id==='brand-one').versions.length,2)
  // A pre-existing generic Brand Kit question must become guided, never acknowledge free text.
  await page.goto(base+'/builder?project=brand-two');await page.locator('iframe[title$="website preview"]').waitFor();await page.locator('[data-portal-phase]').waitFor({state:'detached'})
  if(width<1024&&await page.getByRole('button',{name:'Open chat'}).isVisible())await page.getByRole('button',{name:'Open chat'}).click()
  const legacy=page.getByRole('button',{name:'Review current Brand Kit',exact:true});await legacy.waitFor();await legacy.click()
  const legacyCard=page.getByRole('region',{name:'Brand Kit workflow'});await legacyCard.waitFor()
  assert.equal(await page.getByRole('textbox',{name:'Your answer'}).count(),0)
  await legacyCard.getByRole('button',{name:'Close review'}).click();await legacyCard.waitFor({state:'hidden'})
  other=(await saved()).find(p=>p.id==='brand-two');assert.equal(other.versions.length,1);assert(buildDependencyMap(other.versions[0].site).nodeMap['leaf-brand-kit'].issues.length>0)
  if(width===1440){
   await page.goto(base+'/builder?project=brand-existing');await page.locator('iframe[title$="website preview"]').waitFor();await page.locator('[data-portal-phase]').waitFor({state:'detached'})
   await page.getByRole('button',{name:'Review current Brand Kit',exact:true}).click()
   const existingCard=page.getByRole('region',{name:'Brand Kit workflow'});await existingCard.waitFor()
   await existingCard.getByRole('button',{name:'Use existing kit',exact:true}).click()
   await existingCard.getByRole('button',{name:'Confirm existing kit'}).click()
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id==='brand-existing').messages.some(m=>m.brandKitWorkflow?.status==='approved'))
   assert.equal((await saved()).find(p=>p.id==='brand-existing').versions.length,1)
  }
  if(width===320){
   await page.goto(base+'/builder?project=brand-upload');await page.locator('iframe[title$="website preview"]').waitFor();await page.locator('[data-portal-phase]').waitFor({state:'detached'})
   if(await page.getByRole('button',{name:'Open chat'}).isVisible())await page.getByRole('button',{name:'Open chat'}).click()
   await page.getByRole('region',{name:'Brand Kit',exact:true}).getByRole('button',{name:'Edit Brand Kit'}).click()
   const up=page.getByRole('region',{name:'Brand Kit workflow'});await up.getByRole('button',{name:'Create brand kit'}).click()
   await up.getByRole('button',{name:'Keep colors'}).click();await up.getByRole('button',{name:'Continue',exact:true}).click()
   await up.getByRole('combobox',{name:'Brand font pairing'}).selectOption('keep');await up.getByRole('button',{name:'Continue',exact:true}).click()
   await up.getByRole('button',{name:'Keep style'}).click();await up.getByRole('button',{name:'Continue',exact:true}).click()
   const file=up.getByLabel('Upload brand mark'),review=up.getByRole('button',{name:'Review kit'})
   await file.setInputFiles({name:'invalid.png',mimeType:'image/png',buffer:Buffer.from('not a raster')})
   await up.getByRole('alert').waitFor();assert(await review.isDisabled())
   const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=8;c.height=8;const cx=c.getContext('2d');cx.fillStyle='#102030';cx.fillRect(0,0,8,8);return c.toDataURL('image/png').split(',')[1]})
   await file.setInputFiles({name:'owner.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
   await up.getByText('owner.png · staged locally',{exact:true}).waitFor()
   await review.click();await up.getByRole('button',{name:'Approve & save brand kit'}).click()
   await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(x=>x.id==='brand-upload');return p.versions.length===2&&p.messages.some(m=>m.brandKitWorkflow?.status==='approved')})
   const uploaded=(await saved()).find(p=>p.id==='brand-upload');assert.equal(uploaded.versions[uploaded.current].site.logo.kind,'upload');assert.equal(uploaded.versions[uploaded.current].site.logo.fileName,'owner.png')
   assert.equal(buildDependencyMap(uploaded.versions[uploaded.current].site).nodeMap['leaf-brand-kit'].issues.length,0)
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[])
  console.log('PASS Brand Kit scoped guided review and exact saved wordmark, invalid blocked, legacy redirected, independent project unchanged',width)
  await ctx.close()
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
