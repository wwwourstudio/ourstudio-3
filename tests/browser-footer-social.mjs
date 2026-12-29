import assert from 'node:assert/strict'
import express from 'express'
import {documentFor,original,assets} from '../src/builderData.ts'
import {buildDependencyMap} from '../src/dependencyMap.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,resolveReady;const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const fixture={id:'social-fixture',name:'Footer fixture',updatedAt:'fixture',versions:[{site:structuredClone(original),label:'Original'}],current:0,messages:[]}
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
 for(const width of [1440,390,320]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'})
  await ctx.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)},fixture)
  const page=await ctx.newPage(),errors=[],posts=[];page.on('pageerror',e=>errors.push(e.message));await ctx.route('**/*',r=>{const q=r.request();if(new URL(q.url()).origin!==base)return r.abort();if(q.method()==='POST')posts.push(q.url());return r.continue()})
  await page.goto(base+'/builder?project=social-fixture');await page.locator('[data-portal-phase]').waitFor({state:'detached'})
  const chat=page.getByRole('complementary',{name:'Studio chat'})
  const input=chat.getByRole('textbox',{name:'Describe a website change'})
  const frame=page.frameLocator('iframe[title$="website preview"]')
  await frame.locator('footer[data-el=footer]').waitFor({state:'attached'});assert.equal(await frame.getByRole('navigation',{name:'Social links'}).count(),0)
  if(width<1024&&!await chat.isVisible()){const open=page.getByRole('button',{name:'Open chat',exact:true});await open.waitFor();await open.click()}
  const prompt=async text=>{await input.fill(text);await input.press('Enter')}
  const record=()=>page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id==='social-fixture');return p.versions[p.current].site})
  await prompt('Add Instagram links to the footer')
  const card=chat.getByRole('form',{name:'Footer social links questionnaire'});await card.waitFor()
  const instagram=card.getByRole('textbox',{name:'Instagram URL'});assert(await instagram.isVisible())
  await page.waitForFunction(()=>{const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id==='social-fixture');return p.versions[p.current].site.footerSocialLinks?.[0]?.platform==='instagram'})
  let site=await record();assert.equal(buildDependencyMap(site).nodeMap['leaf-footer-social-instagram'].ownStatus,'error');assert.equal(await frame.getByRole('link',{name:'Instagram'}).count(),0)
  await instagram.fill('https://instagram.com/fixture')
  await card.getByRole('combobox',{name:'Add social platform'}).selectOption('youtube');await card.getByRole('button',{name:'Add link'}).click()
  await card.getByRole('textbox',{name:'YouTube URL'}).fill('https://example.test/invalid')
  await card.getByRole('button',{name:'Save links'}).click()
  await chat.getByText(/Provide 1 required URL/).waitFor()
  await frame.getByRole('link',{name:'Instagram'}).waitFor({state:'attached'})
  assert.equal(await frame.getByRole('link',{name:'YouTube'}).count(),0)
  site=await record();assert.equal(buildDependencyMap(site).nodeMap['leaf-footer-social-instagram'].ownStatus,'ok');assert.equal(buildDependencyMap(site).nodeMap['leaf-footer-social-youtube'].ownStatus,'error')
  await card.getByRole('textbox',{name:'YouTube URL'}).fill('https://youtube.com/@fixture')
  await card.getByRole('button',{name:'Save links'}).click();await card.waitFor({state:'hidden'})
  await frame.getByRole('link',{name:'YouTube'}).waitFor({state:'attached'})
  site=await record();assert.equal(buildDependencyMap(site).nodeMap['leaf-footer-social-youtube'].ownStatus,'ok')
  await page.reload();await frame.getByRole('link',{name:'YouTube'}).waitFor({state:'attached'})
  if(width<1024&&!await chat.isVisible()){const open=page.getByRole('button',{name:'Open chat',exact:true});await open.waitFor();await open.click()}
  await prompt('Edit footer social links');await card.waitFor();await card.getByRole('button',{name:'Remove Instagram'}).click();await card.getByRole('button',{name:'Save links'}).click();await card.waitFor({state:'hidden'})
  await frame.getByRole('link',{name:'Instagram'}).waitFor({state:'detached'});assert.equal(buildDependencyMap(await record()).nodeMap['leaf-footer-social-instagram'],undefined)
  // Same actual renderer on light/dark/unknown approved surface; no external link clicked.
  const direct=await ctx.newPage()
  for(const bg of ['#ffffff','#111512','rgba(0,0,0,.3)']){
   const render={...site,styles:{...site.styles,footer:{backgroundColor:bg}}};await direct.setContent(documentFor(render,assets.map(a=>base+'/'+a.replace(/^\//,'')),{exportMultiPage:true}))
   const link=direct.getByRole('link',{name:'YouTube'});const colors=await link.evaluate(e=>{const s=getComputedStyle(e);return [s.color,s.backgroundColor,e.querySelector('svg')!==null,e.closest('footer')!==null]})
   assert.equal(colors[0],bg==='#ffffff'?'rgb(0, 0, 0)':'rgb(255, 255, 255)');assert(colors[2]&&colors[3]);assert.equal(await direct.evaluate(()=>document.documentElement.scrollWidth),width)
  }
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[])
  console.log('PASS social questionnaire/URL gate/local persistence/removal/light-dark glyphs',width)
  await ctx.close()
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
