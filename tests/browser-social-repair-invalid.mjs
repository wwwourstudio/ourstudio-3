import assert from 'node:assert/strict'
import express from 'express'
import {original} from '../src/builderData.ts'
import {buildDependencyMap} from '../src/dependencyMap.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,resolveReady;const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const site={...structuredClone(original),footerSocialLinks:[{platform:'instagram',url:''}]}
const fixture={id:'social-repair',name:'Social repair fixture',updatedAt:'fixture',versions:[{site,label:'Initial'}],current:0,messages:[]}
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
 for(const width of [1440,390,320]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});await ctx.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)},fixture)
  const page=await ctx.newPage(),posts=[],errors=[];page.on('pageerror',e=>errors.push(e.message));await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(r.request().method()==='POST')posts.push(u.pathname);return r.continue()})
  await page.goto(base+'/builder?project='+fixture.id);await page.locator('iframe[title$="website preview"]').waitFor();await page.locator('[data-portal-phase]').waitFor({state:'detached'})
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0])
  await page.getByRole('button',{name:/\d+ errors/}).click()
  const row=page.getByRole('log',{name:'Diagnostics messages'}).getByText('Provide a valid HTTPS Instagram profile URL or remove this requested link.',{exact:true}).locator('xpath=../..')
  await row.waitFor();await row.getByRole('button',{name:'Show map'}).click()
  const map=page.getByRole('region',{name:'Compiler dependency map'});await map.waitFor();await map.getByRole('button',{name:'Answer in chat'}).click()
  const chat=page.getByRole('complementary',{name:'Studio chat'}),composer=chat.getByRole('textbox',{name:'Describe a website change'})
  await composer.waitFor();assert((await composer.inputValue()).includes('leaf-footer-social-instagram'));await composer.press('Enter')
  const answer=chat.getByRole('textbox',{name:'Your answer'}),submit=chat.getByRole('button',{name:'Submit answer'});await answer.waitFor()
  await answer.fill('https://youtube.com/@wrongplatform');await chat.getByRole('button',{name:'Save',exact:true}).last().click();await submit.click()
  await answer.waitFor();assert.equal(await chat.getByRole('region',{name:'Submitted questionnaire'}).count(),0)
  let stored=await saved();assert.equal(stored.versions.length,1);assert.equal(buildDependencyMap(stored.versions[stored.current].site).nodeMap['leaf-footer-social-instagram'].ownStatus,'error')
  await answer.fill('https://instagram.com/fixture');await chat.getByRole('button',{name:'Save',exact:true}).last().click();await submit.click()
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2'))[0].versions.length===2)
  stored=await saved();assert.equal(buildDependencyMap(stored.versions[stored.current].site).nodeMap['leaf-footer-social-instagram'].ownStatus,'ok');assert.equal(stored.versions[stored.current].site.footerSocialLinks[0].url,'https://instagram.com/fixture')
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[])
  console.log('PASS invalid social scoped answer remains open and blocked; valid answer verifies exact leaf',width);await ctx.close()
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
