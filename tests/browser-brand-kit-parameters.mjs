import assert from 'node:assert/strict'
import express from 'express'
import {mkdir} from 'node:fs/promises'
import {original} from '../src/builderData.ts'
import {buildDependencyMap} from '../src/dependencyMap.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,resolve
const ready=new Promise(r=>resolve=r);express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolve()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const fixture={id:'brand-parameters',name:'Local parameter fixture',updatedAt:'fixture',current:0,versions:[{site:structuredClone(original),label:'Original'}],messages:[]}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
const screens=process.env.SCREENSHOT_DIR||'/tmp/os-brand-parameter-editor';await mkdir(screens,{recursive:true})
try{
 for(const width of [1440,390,320]){
  const ctx=await browser.newContext({viewport:{width,height:width===1440?900:844},reducedMotion:'reduce'}),page=await ctx.newPage(),posts=[],errors=[]
  await ctx.addInitScript(p=>{if(window===top&&!localStorage.getItem('ourstudio.guest.projects.v2')){localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({completed:true,dismissed:true,lastChapter:0}));localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)}},fixture)
  page.on('pageerror',e=>errors.push(e.message));await ctx.route('**/*',r=>{if(new URL(r.request().url()).origin!==base)return r.abort();if(r.request().method()==='POST')posts.push(r.request().url());return r.continue()})
  await page.goto(base+'/builder?project='+fixture.id);await page.locator('iframe[title$="website preview"]').waitFor();await page.locator('[data-portal-phase]').waitFor({state:'detached'})
  if(width<1024&&await page.getByRole('button',{name:'Open chat'}).isVisible())await page.getByRole('button',{name:'Open chat'}).click()
  const summary=page.getByRole('region',{name:'Site DNA',exact:true}),dialog=page.getByRole('dialog',{name:'Site DNA',exact:true}),panel=dialog.getByLabel('Editable brand parameters'),save=panel.getByRole('button',{name:'Apply parameters'})
  assert.equal(await summary.locator('details').count(),0);await summary.getByRole('button',{name:'Edit Site DNA'}).click();await panel.waitFor();await dialog.screenshot({path:screens+'/modal-'+width+'.png'});const rect=await dialog.boundingBox();assert(rect.x>=0&&rect.x+rect.width<=width&&rect.y>=0&&rect.y+rect.height<=(width===1440?900:844));assert(Math.abs((rect.x+rect.width/2)-width/2)<=1)
  assert(await save.isDisabled());await panel.locator('details').first().scrollIntoViewIfNeeded();await page.screenshot({path:screens+'/colors-'+width+'.png'});const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0])
  await panel.getByRole('textbox',{name:'Canvas text hex',exact:true}).fill('#eeeeee')
  assert(await panel.getByText(/Declared text\/background contrast is below/).isVisible());assert(await save.isDisabled())
  assert.equal((await stored()).versions.length,1)
  await panel.getByRole('button',{name:'Reset',exact:true}).click()
  assert.equal(await panel.getByRole('textbox',{name:'Canvas text hex',exact:true}).inputValue(),'#1d221c')
  await panel.getByRole('textbox',{name:'Accent hex',exact:true}).fill('#7dd3fc')
  await panel.getByText('Typography',{exact:true}).click();assert.equal(await panel.locator('details[open]').count(),1);await panel.getByRole('combobox',{name:'Parameter font pairing'}).selectOption('space-dm')
  await panel.getByRole('spinbutton',{name:'Parameter heading scale'}).fill('1.15')
  await panel.getByText('Buttons & corners',{exact:true}).click();assert.equal(await panel.locator('details[open]').count(),1);await panel.getByRole('combobox',{name:'Button shape'}).selectOption('pill')
  assert(await save.isEnabled());assert.equal((await stored()).versions.length,1)
  await save.scrollIntoViewIfNeeded();await page.screenshot({path:screens+'/parameters-'+width+'.png'});await save.click()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0].versions.length===2)
  const project=await stored(),site=project.versions[project.current].site
  assert.equal(site.accent,'#7dd3fc');assert.equal(site.branding.displayFont,'space-dm');assert.equal(site.branding.displayScale,1.15);assert.equal(site.branding.buttonShape,'pill')
  assert.equal(site.logo,original.logo);assert.deepEqual(site.textOverrides,original.textOverrides);assert(buildDependencyMap(site).nodeMap['leaf-brand-kit'].issues.some(i=>i.code==='BRAND_KIT_INPUT'))
  await page.reload();await page.locator('iframe[title$="website preview"]').waitFor();await page.locator('[data-portal-phase]').waitFor({state:'detached'})
  assert.equal((await stored()).versions.length,2)
  if(width<1024&&await page.getByRole('button',{name:'Open chat'}).isVisible())await page.getByRole('button',{name:'Open chat'}).click()
  await page.getByRole('region',{name:'Site DNA',exact:true}).getByRole('button',{name:'Edit Site DNA'}).click()
  assert.equal(await page.getByRole('textbox',{name:'Accent hex',exact:true}).inputValue(),'#7dd3fc')
  await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>document.activeElement?.textContent?.trim()),'Edit Site DNA');
  if(width===1440){
   await page.getByRole('button',{name:/\d+ warnings/}).click()
   const row=page.getByRole('log',{name:'Diagnostics messages'}).getByText('Legacy renderer mark is not an owner-confirmed logo; replace or keep explicitly.',{exact:true}).locator('xpath=../..')
   await row.waitFor();await row.getByRole('button',{name:'Show map'}).click()
   const inspector=page.getByRole('region',{name:'Compiler dependency map'}).getByRole('complementary',{name:'Dependency details'})
   await inspector.getByRole('region',{name:'Site DNA',exact:true}).waitFor()
   assert.equal(await inspector.getByLabel('Editable brand parameters').count(),0);assert.equal(await inspector.getByRole('textbox',{name:'Accent hex',exact:true}).count(),0)
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[])
  console.log('PASS editable Brand Kit parameters, low contrast blocked, exact local save and logo warning retained',width)
  await ctx.close()
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
