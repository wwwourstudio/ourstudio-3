import assert from 'node:assert/strict'
import express from 'express'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,resolveReady;const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const fixture=(id,name,platform)=>({id,name,updatedAt:'fixture',versions:[{site:{...structuredClone(original),footerSocialLinks:[{platform,url:''}]},label:'Initial'}],current:0,messages:[]})
const projects=[fixture('next-alpha','Alpha site','instagram'),fixture('next-beta','Beta site','youtube')]
let browser
try {
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'})
  await context.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify(p));localStorage.setItem('ourstudio.guest.activeProject.v2',p[0].id)},projects)
  const page=await context.newPage(),posts=[],errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000)
  await context.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(u.origin!==base)return r.abort();if(req.method()==='POST')posts.push(u.pathname);return r.continue()})
  const chat=page.getByRole('complementary',{name:'Studio chat'})
  const group=chat.getByRole('group',{name:'Suggested next actions'})
  const openChat=async()=>{if(width<1024){const open=page.getByRole('button',{name:'Open chat',exact:true});if(!await chat.isVisible()){await open.waitFor();await open.click()}}}
  const wait=async()=>{await page.locator('iframe[title$="website preview"]').waitFor();await page.locator('[data-portal-phase]').waitFor({state:'detached'});await openChat()}
  async function verify(platform,other){
   const wanted=group.locator('[data-next-action-key="node:leaf-footer-social-'+platform+'"]')
   await wanted.waitFor()
   assert.ok((await group.locator('[data-next-action-key]').count())<=4)
   assert.match(await wanted.innerText(),/Add .* URL/)
   assert.equal(await group.locator('[data-next-action-key]').first().getAttribute('data-next-action-key'),'node:leaf-footer-social-'+platform)
   assert.equal(await group.evaluate(el=>!!(el.compareDocumentPosition(document.querySelector('button[aria-label="Capabilities"]'))&Node.DOCUMENT_POSITION_FOLLOWING)),true)
   assert.equal(await group.locator('[data-next-action-key="node:leaf-footer-social-'+other+'"]').count(),0)
   assert.equal(await group.locator('[data-next-action-key="release"]').count(),0)
   assert.ok(await chat.getByRole('button',{name:'Brand Kit',exact:true}).last().isVisible())
   assert.ok(await chat.getByRole('button',{name:'Capabilities',exact:true}).isVisible())
   const composer=chat.getByRole('textbox',{name:'Describe a website change'})
   assert.equal(await chat.getByRole('region',{name:'Project next steps'}).count(),0)
   await composer.fill("What's left?");await composer.press('Enter');const todo=chat.getByRole('region',{name:'Project next steps'});await todo.getByText('To-do list',{exact:true}).waitFor();assert.equal(posts.length,0);await todo.getByRole('button',{name:'Close to-do list'}).click();await todo.waitFor({state:'detached'})
   await composer.fill('Unsent local draft');await group.waitFor({state:'hidden'});await composer.fill('');await wanted.waitFor()
   await wanted.focus();await wanted.press('Enter')
   await chat.getByText(/Dojo needs the exact required value/).last().waitFor()
   await chat.getByRole('textbox',{name:'Your answer'}).last().waitFor()
   assert.equal(await page.getByRole('region',{name:'Compiler dependency map'}).count(),0)
   // Same pending leaf is now a direct chat action, not a duplicate/new question.
   await wanted.click();assert.equal(await chat.getByText(/Dojo needs the exact required value/).count(),1)
   assert.equal(await page.getByRole('region',{name:'Compiler dependency map'}).count(),0)
   await chat.getByRole('button',{name:'Cancel scoped repair'}).last().click()
   const optional=group.locator('[data-next-action-key^="draft:"]').first()
   await optional.waitFor();assert.match(await optional.innerText(),/Draft:/)
   await optional.click();assert((await composer.inputValue()).length>10);assert.equal(posts.length,0)
   assert.equal(await page.getByRole('region',{name:'Compiler dependency map'}).count(),0)
   await composer.fill('')
   assert.equal(await page.getByRole('region',{name:'Compiler dependency map'}).count(),0)
   assert.equal(posts.length,0);assert.equal(errors.length,0)
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  }
  await page.goto(base+'/builder?project=next-alpha');await wait();await verify('instagram','youtube')
  await page.getByRole('button',{name:'Alpha site site switcher'}).click()
  await page.getByRole('region',{name:'Sites'}).getByRole('button',{name:/^Beta site/}).click()
  await page.waitForURL('**/builder?project=next-beta');await wait();await verify('youtube','instagram')
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')))
  assert.equal(stored.length,2);assert.equal(stored.find(p=>p.id==='next-alpha').versions[0].site.footerSocialLinks[0].url,'');assert.equal(stored.find(p=>p.id==='next-beta').versions[0].site.footerSocialLinks[0].url,'')
  await context.close();console.log('PASS exact leaf suggestions, keyboard navigation, composer typing, project switch, zero POSTs at '+width)
 }
}finally{await browser?.close();await new Promise(r=>server.close(r))}
