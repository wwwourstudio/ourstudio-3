import assert from 'node:assert/strict'
import express from 'express'
import {mkdir} from 'node:fs/promises'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,resolve;const ready=new Promise(r=>resolve=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolve()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
const screens=process.env.SCREENSHOT_DIR;if(screens)await mkdir(screens,{recursive:true})
const fixture=(id,name,platform)=>({id,name,updatedAt:'fixture',versions:[{site:{...structuredClone(original),footerSocialLinks:[{platform,url:''}]},label:'Initial'}],current:0,messages:[]})
const projects=[fixture('proj-draft-alpha','Alpha site','instagram'),fixture('proj-draft-beta','Beta site','youtube')]
try{
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:width===1440?'no-preference':'reduce'})
  await ctx.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify(p));localStorage.setItem('ourstudio.guest.activeProject.v2',p[0].id)},projects)
  const page=await ctx.newPage(),posts=[],errors=[],statuses=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(18000)
  let hold=false,release=()=>{},wait=new Promise(r=>release=r)
  await ctx.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url());if(u.origin!==base)return r.abort()
   if(req.method()==='POST'){posts.push(u.pathname);return r.fulfill({status:503,contentType:'application/json',body:'{}'})}
   if(u.pathname.includes('dojoGraphEdit.worker-')&&hold){await wait;return r.continue().catch(()=>{})}
   if(u.pathname==='/api/ai/status'&&hold){statuses.push(u.pathname);await wait;return r.fulfill({status:503,contentType:'application/json',body:'{}'}).catch(()=>{})}
   return r.continue()
  })
  const chat=page.getByRole('complementary',{name:'Studio chat'}),form=chat.locator('[data-builder-composer]')
  const input=form.locator('textarea'),pills=form.locator('[data-builder-pill-fold],.os-builder-pill-fold')
  const group=form.getByRole('group',{name:'Suggested next actions'})
  const settle=async()=>{await page.locator('iframe[title$="website preview"]').waitFor();await page.locator('[data-portal-phase]').waitFor({state:'detached'});if(width<1024&&!await chat.isVisible())await page.getByRole('button',{name:'Open chat',exact:true}).click();await form.waitFor()}
  const sparkle=async()=>{const e=form.locator('[data-prompt-enhance]'),s=form.getByRole('button',{name:'Send prompt'}),a=await e.boundingBox(),b=await s.boundingBox();assert.equal(a.width,40);assert.equal(a.height,40);assert(Math.abs(a.x+a.width-b.x)<=1&&Math.abs(a.y-b.y)<=1);assert.equal(await e.evaluate(x=>getComputedStyle(x).backgroundColor),'rgba(0, 0, 0, 0)');await e.hover();assert.equal(await e.evaluate(x=>getComputedStyle(x).backgroundColor),'rgba(0, 0, 0, 0)');assert.equal(await e.evaluate(x=>getComputedStyle(x,'::before').content),'none');const names=await e.locator('stop').evaluateAll(xs=>xs.map(x=>getComputedStyle(x).animationName));assert.deepEqual(names,Array(5).fill('none'));await page.mouse.move(0,0)}
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')))
  await page.goto(base+'/builder?project=proj-draft-alpha');await settle()
  const initial=await stored()
  await input.evaluate(e=>e.blur())
  await page.waitForFunction(()=>document.querySelector('[data-builder-composer]')?.dataset.composerExpanded==='false')
  assert.equal(await form.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(16, 16, 18)')
  assert.equal(await input.getAttribute('placeholder'),'');assert(await form.locator('[data-home-placeholder=true]').isVisible())
  assert.equal(await group.count(),0);await sparkle()
  if(screens)await page.screenshot({path:screens+'/collapsed-'+width+'.png'})
  await input.hover();const idleHover=await form.evaluate(e=>getComputedStyle(e,'::after').animationName);assert.equal(idleHover,width===1440?'os-home-metallic-open':'none');await page.mouse.move(0,0)
  await input.click();await group.waitFor()
  assert.equal(await input.getAttribute('placeholder'),'')
  assert.equal(await form.locator('[data-home-placeholder=true]').count(),0)
  assert.equal(await form.getAttribute('data-composer-expanded'),'true')
  assert.equal(await group.locator('[data-next-action-key]').count(),4)
  assert.equal(await group.locator('[data-next-action-key]').first().getAttribute('data-next-action-key'),'node:leaf-footer-social-instagram')
  assert.equal(await group.locator('[data-next-action-key="node:leaf-footer-social-youtube"]').count(),0)
  if(width===1440)assert.equal(await form.evaluate(e=>getComputedStyle(e,'::after').animationName),'os-home-metallic-open')
  else assert.equal(await form.evaluate(e=>getComputedStyle(e,'::after').animationName),'none')
  await group.locator('[data-next-action-key]').first().hover();assert.equal(await group.locator('[data-next-action-key]').first().evaluate(e=>getComputedStyle(e,'::after').animationName),width===1440?'os-home-metallic-open':'none')
  await sparkle();if(screens)await page.screenshot({path:screens+'/expanded-'+width+'.png'})
  await group.locator('[data-next-action-key]').first().click()
  assert.match(await input.inputValue(),/Instagram/i)
  await group.waitFor({state:'detached'})
  assert.equal(await page.getByRole('region',{name:'Compiler dependency map'}).count(),0)
  assert.deepEqual(await stored(),initial)
  assert.deepEqual(posts,[])
  await input.fill('');await group.waitFor()
  await form.getByRole('button',{name:'Add attachment'}).click()
  await page.getByRole('region',{name:'Attachment options'}).waitFor()
  await group.waitFor({state:'detached'})
  await page.keyboard.press('Escape');await page.getByRole('region',{name:'Attachment options'}).waitFor({state:'detached'})
  await input.click();await group.waitFor()
  await input.fill('Make the headline blue')
  hold=true
  await input.press('Enter')
  await form.getByRole('button',{name:'Stop generation'}).waitFor()
  assert.equal(await form.getAttribute('data-composer-locked'),'true')
  assert.equal(await input.isDisabled(),true)
  assert.equal(await form.getByRole('button',{name:'Add attachment'}).isDisabled(),true)
  assert.equal(await form.getByRole('button',{name:'AI enhance prompt'}).isDisabled(),true)
  assert.equal(await group.count(),0)
  assert.equal(await chat.getByRole('button',{name:/Queue message|Send next|Queue draft/}).count(),0)
  assert.equal(await form.getAttribute('aria-busy'),'true')
  if(width===1440)assert.equal(await form.evaluate(e=>getComputedStyle(e,'::after').animationName),'os-thinking-border')
  else assert.equal(await form.evaluate(e=>getComputedStyle(e,'::after').animationName),'none')
  if(screens)await page.screenshot({path:screens+'/locked-'+width+'.png'})
  // A second synthetic submit cannot bypass the disabled UI and must never enqueue.
  await form.evaluate(e=>e.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})))
  assert.equal(await form.getAttribute('data-composer-locked'),'true')
  await form.getByRole('button',{name:'Stop generation'}).click();hold=false;release()
  await page.waitForFunction(()=>document.querySelector('[data-builder-composer]')?.dataset.composerLocked==='false')
  assert.equal(await input.isDisabled(),false);assert.deepEqual(posts,[])
  // Media requests are an independently held status check: locked, no fake Stop.
  wait=new Promise(r=>release=r);hold=true
  await input.fill('Generate a new hero image');await input.press('Enter')
  await page.waitForFunction(()=>document.querySelector('[data-builder-composer]')?.dataset.composerLocked==='true')
  assert.equal(await input.isDisabled(),true)
  assert.equal(await form.getByRole('button',{name:'Stop generation'}).count(),0)
  assert.equal(await group.count(),0);assert.deepEqual(posts,[])
  hold=false;release();await page.waitForFunction(()=>document.querySelector('[data-builder-composer]')?.dataset.composerLocked==='false')
  await input.fill('Unsent draft');await input.evaluate(e=>e.blur());assert.equal(await input.inputValue(),'Unsent draft')
  await input.fill('');await input.evaluate(e=>e.blur())
  await page.waitForFunction(()=>document.querySelector('[data-builder-composer]')?.dataset.composerExpanded==='false')
  assert.deepEqual((await stored()).map(x=>x.versions),initial.map(x=>x.versions))
  // Exact selected-item draft cannot change style or trigger tools.
  if(width===1440){
   await page.getByRole('button',{name:'Edit',exact:true}).click()
   await page.frameLocator('iframe[title$="website preview"]').locator('[data-el="hero-title"]').click()
   const scoped=form.getByRole('textbox',{name:/Describe a change to/})
   await scoped.click()
   const selectedGroup=form.getByRole('group',{name:/Suggestions for/});await selectedGroup.waitFor()
   await selectedGroup.getByRole('button',{name:'Make text bold'}).click()
   assert.equal(await scoped.inputValue(),'Make it bold')
   assert.deepEqual((await stored()).map(x=>x.versions),initial.map(x=>x.versions))
   assert.equal(await page.getByRole('region',{name:'Compiler dependency map'}).count(),0)
  }
  assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  await ctx.close();console.log('PASS actual builder focus/collapse, prefill-only, dark surface, no queue, locked real in-flight status request/stop, untouched versions, scoped drafts, viewport',width,'held status GETs',statuses.length)
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
