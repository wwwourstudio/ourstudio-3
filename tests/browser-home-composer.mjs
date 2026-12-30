import assert from 'node:assert/strict'
import express from 'express'
import { mkdir } from 'node:fs/promises'
import { original } from '../src/builderData.ts'
import { attachModuleToSite,createDefaultModule } from '../src/modules.ts'
const { chromium }=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen
let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const fixture=(id,name,type,history)=>({id,name,updatedAt:'fixture',versions:[{site:attachModuleToSite({...structuredClone(original),title:name},createDefaultModule(type)),label:'Original'}],current:0,messages:[{prompt:history,reply:'Saved '+history}]})
const projects=[fixture('site-a','Alpha shop','store','Alpha previous action'),fixture('site-b','Beta booking','booking','Beta previous action')]
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:width===1440?900:844},reducedMotion:width===1440?'no-preference':'reduce'})
  await context.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify(p));localStorage.setItem('ourstudio.guest.activeProject.v2',p[0].id);localStorage.setItem('ourstudio.projects.v1',JSON.stringify([{id:'forbidden-old',name:'Old mixed account'}]))},projects)
  const page=await context.newPage(),errors=[],calls=[]
  page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',async route=>{const req=route.request(),u=new URL(req.url());if(u.origin!==base)return route.abort();if(u.pathname.startsWith('/api/')){calls.push({path:u.pathname,method:req.method(),body:req.postData()});if(u.pathname==='/api/ai/status')await new Promise(r=>setTimeout(r,1600))}return route.continue()})
  if(width===1440)await page.clock.install()
  await page.goto(base)
  const home=page.getByRole('textbox',{name:'What would you like to build?'})
  const chooser=page.getByRole('button',{name:'Choose site'}),attach=page.getByLabel('Attach image or video')
  const plus=page.getByRole('button',{name:'Add attachment',exact:true})
  const menu=page.getByRole('region',{name:'Attachment options'})
  const stamp=page.locator('[data-attachment-confirmed=true]')
  const attachFile=async file=>{await plus.click();await menu.waitFor();const [fc]=await Promise.all([page.waitForEvent('filechooser'),menu.getByRole('button',{name:'Add files',exact:true}).click()]);await fc.setFiles(file)}
  const logoStyle=async loc=>loc.evaluate(e=>{const c=getComputedStyle(e);return {family:c.fontFamily,weight:c.fontWeight,tracking:parseFloat(c.letterSpacing)/parseFloat(c.fontSize)}})
  const choose=async name=>{await home.focus();await chooser.click();await page.getByRole('region',{name:'Projects',exact:true}).getByRole('button',{name:new RegExp('^'+name)}).click()}
  const action=async name=>{await home.focus();await chooser.click();await page.getByRole('region',{name:'Projects',exact:true}).getByRole('button',{name,exact:true}).click()}
  const snap=async label=>{if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.SCREENSHOT_DIR+'/'+label+'-'+width+'.png'})}}
  const chat=page.getByRole('complementary',{name:'Studio chat'})
  const record=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')))
  const goHome=async()=>{await page.getByRole('button',{name:'OurStudio home'}).click();await home.waitFor();await page.waitForFunction(()=>document.querySelector('.os-route-target')?.dataset.studioRouteScene==='settled')}
  await home.waitFor();await page.waitForFunction(()=>document.querySelector('.os-route-target')?.dataset.studioRouteScene==='settled')
  assert(await chooser.isVisible());assert.equal(await attach.count(),0);assert(await page.getByRole('button',{name:'AI enhance prompt'}).isVisible());assert(await page.getByRole('button',{name:'AI enhance prompt'}).isDisabled());assert(await page.getByRole('button',{name:'Send prompt'}).isVisible());assert(await page.getByRole('button',{name:'Send prompt'}).isDisabled())
  assert.equal(await page.locator('[aria-label="Suggested next actions"]').count(),0)
  const placeholder=page.locator('[data-home-placeholder=true]')
  assert(await placeholder.isVisible());await page.waitForFunction(()=>document.querySelector('[data-home-placeholder=true]')?.textContent==='Build a business website')
  assert.equal(await placeholder.getAttribute('aria-hidden'),'true')
  const animation=await placeholder.locator('tspan').first().evaluate(e=>getComputedStyle(e).animationName)
  assert.equal(animation,width===1440?'os-home-letter-in':'none')
  if(width!==1440)assert.equal(await placeholder.getAttribute('data-typing-phase'),'static')
  assert.equal(await home.inputValue(),'')
  const indexLogo=await logoStyle(page.getByText('OurStudio',{exact:true}).first());const idleBounds=await home.locator('xpath=ancestor::form').boundingBox();assert(idleBounds.height<=58);await snap('index-idle')
  await page.getByRole('button',{name:'Sign in',exact:true}).click()
  await page.getByRole('dialog').waitFor();await page.keyboard.press('Escape');await page.getByRole('dialog').waitFor({state:'hidden'})

  await home.focus();await page.waitForFunction(()=>document.querySelector('.os-home-composer').getBoundingClientRect().height>100);assert.equal(await placeholder.count(),0);assert(await chooser.isVisible());assert(await plus.isVisible());assert(await page.getByRole('button',{name:'Send prompt'}).isDisabled())
  const selectorBounds=await chooser.boundingBox(),formBounds=await home.locator('xpath=ancestor::form').boundingBox();assert(selectorBounds.x>=formBounds.x&&selectorBounds.x-formBounds.x<12);assert(selectorBounds.y>=formBounds.y+formBounds.height);assert(formBounds.y<idleBounds.y&&formBounds.height>idleBounds.height);await snap('index-focused')
  await plus.focus();await plus.press('Enter');await menu.waitFor()
  assert.equal(await menu.getByRole('button',{name:'Connect GitHub'}).count(),0);assert(await menu.getByRole('button',{name:'Sign in with GitHub'}).isVisible());assert.equal(await menu.getByText(/Repository access is not configured/).count(),0);assert(await menu.getByRole('button',{name:'Add files'}).evaluate(e=>e===document.activeElement))
  await snap('index-plus-menu');await menu.getByRole('button',{name:'Sign in with GitHub'}).focus();await page.keyboard.press('Enter')
  const githubDialog=page.getByRole('dialog',{name:'OurStudio account'});await githubDialog.waitFor()
  assert(await githubDialog.getByRole('button',{name:/GitHub/}).isVisible());await page.keyboard.press('Escape');await githubDialog.waitFor({state:'hidden'});await menu.waitFor({state:'hidden'})
  assert.equal(await stamp.count(),0)
  await chooser.click();assert.equal(await page.getByRole('region',{name:'Projects'}).getByText('Old mixed account').count(),0);await page.keyboard.press('Escape')
  await page.locator('main').click({position:{x:2,y:2}});await placeholder.waitFor();assert(await chooser.isVisible());assert.equal(await attach.count(),0)
  // External OS-style drag onto the page edge, not the composer or attach input.
  const drop=async ({name,type,content,multiple=false})=>page.evaluate(({name,type,content,multiple})=>{
    const target=document.querySelector('main');const dt=new DataTransfer()
    dt.items.add(new File([new Uint8Array(content)],name,{type}));if(multiple)dt.items.add(new File(['two'],'two.png',{type:'image/png'}))
    const opts={dataTransfer:dt,bubbles:true,cancelable:true,clientX:2,clientY:2}
    const acceptedOver=!target.dispatchEvent(new DragEvent('dragover',opts))
    const acceptedDrop=!target.dispatchEvent(new DragEvent('drop',opts))
    return {acceptedOver,acceptedDrop}
  },{name,type,content,multiple})
  const beforeDrop=await record()
  const direct=await drop({name:'whole-page.png',type:'image/png',content:[137,80,78,71,13,10,26,10]})
  assert.deepEqual(direct,{acceptedOver:true,acceptedDrop:true})
  assert(await page.getByText('whole-page.png',{exact:true}).isVisible())
  assert(await home.evaluate(e=>e===document.activeElement))
  assert(await page.getByRole('button',{name:'Send prompt'}).isDisabled())
  assert.equal(new URL(page.url()).pathname,'/')
  assert.equal(calls.filter(c=>c.method==='POST').length,0)
  assert.deepEqual((await record()).map(p=>[p.id,p.versions,p.messages]),beforeDrop.map(p=>[p.id,p.versions,p.messages]))
  await page.getByRole('button',{name:'Remove whole-page.png'}).click()
  await drop({name:'invalid.svg',type:'image/svg+xml',content:[60,62]})
  assert(await page.getByRole('alert').getByText(/Choose a PNG/).isVisible())
  await drop({name:'one.png',type:'image/png',content:[1],multiple:true})
  assert(await page.getByRole('alert').getByText(/Choose one image/).isVisible())
  const textNative=await page.evaluate(()=>{
    const d=new DataTransfer();d.setData('text/plain','ordinary text')
    return document.querySelector('main').dispatchEvent(new DragEvent('dragover',{dataTransfer:d,bubbles:true,cancelable:true}))&&document.querySelector('main').dispatchEvent(new DragEvent('drop',{dataTransfer:d,bubbles:true,cancelable:true}))
  });assert.equal(textNative,true)
  await choose('Alpha shop')
  assert.equal(await chooser.getAttribute('aria-description'),'Current site: Alpha shop');assert.equal(await chooser.textContent(),'')
  assert.equal(await home.inputValue(),'');assert.equal(await page.getByText('Alpha previous action',{exact:true}).count(),0)
  assert((await page.locator('[aria-label="Suggested next actions"] button').count())>=4);assert.equal(await page.locator('[aria-label="Suggested next actions"] button').last().textContent(),'Capabilities');const pills=await page.locator('[aria-label="Suggested next actions"]').boundingBox(),textBox=await home.boundingBox();assert(pills.y+pills.height<=textBox.y+1)
  assert.equal(await home.getAttribute('placeholder'),'Review store preview');await snap('index-selected')
  await page.getByRole('button',{name:'Review store preview'}).click();assert.match(await home.inputValue(),/store preview/)
  await attachFile({name:'bad.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg/>')})
  assert(await page.getByRole('alert').getByText(/Choose a PNG/).isVisible());assert.equal(await stamp.count(),0)
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jB2sAAAAASUVORK5CYII=','base64')
  await attachFile({name:'local.png',mimeType:'image/png',buffer:png})
  assert(await page.getByText('local.png',{exact:true}).isVisible());await stamp.waitFor();await snap('index-staged');await stamp.waitFor({state:'hidden'});await choose('Beta booking');assert.equal(await page.getByText('local.png',{exact:true}).count(),0);assert.equal(await home.inputValue(),'')
  assert.equal(await page.getByRole('button',{name:'Review store preview'}).count(),0);assert(await page.getByRole('button',{name:'Review booking preview'}).isVisible());assert.equal(await home.getAttribute('placeholder'),'Review booking preview')
  await page.locator('main').click({position:{x:2,y:2}});await placeholder.waitFor();await page.waitForFunction(()=>document.querySelector('[data-home-placeholder=true]')?.textContent==='Review booking preview');assert.equal(await page.locator('[aria-label="Suggested next actions"]').count(),0);assert.equal(await home.inputValue(),'')
  await choose('Alpha shop');assert.match(await home.inputValue(),/store preview/)
  await chooser.click();assert.equal(await page.getByRole('button',{name:'Published links'}).count(),0);assert(await page.getByRole('button',{name:'Sign up / Sign in',exact:true}).isVisible())
  assert.equal(await page.getByText('Sign in in the editor to view your owned live links.').count(),0)
  await snap('index-menu');await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  // Explicit local question leaves the index; actual answer appears only in selected site's builder.
  await action('Recent changes')
  await page.waitForURL('**/builder?project=site-a')
  await chat.getByText(/Current saved revision: V1/).waitFor()
  const builderLogo=await logoStyle(page.getByRole('button',{name:'OurStudio home'}).getByText('OurStudio',{exact:true}))
  assert.equal(indexLogo.family,builderLogo.family);assert.equal(indexLogo.weight,builderLogo.weight);assert(Math.abs(indexLogo.tracking-builderLogo.tracking)<.002)
  // Same menu and acceptance check in real builder, no project mutation on attach.
  // Revised UX requires the builder attachment control to stay hidden until focus.
  assert.equal(await plus.count(),0);await chat.locator("[data-builder-composer] textarea").focus();await plus.waitFor();
  await plus.click();await menu.waitFor();assert(await menu.getByRole('button',{name:'Sign in with GitHub'}).isVisible());await snap('builder-plus-menu');await page.keyboard.press('Escape');await menu.waitFor({state:'hidden'})
  await attachFile({name:'builder-local.png',mimeType:'image/png',buffer:png});await stamp.waitFor();assert(await page.getByText('builder-local.png',{exact:true}).isVisible());assert.equal((await record()).find(p=>p.id==='site-a').versions.length,1)
  await page.getByRole('button',{name:'Remove builder-local.png',exact:true}).click();await stamp.waitFor({state:'hidden'})
  assert.match(await chat.innerText(),/Alpha previous action/);assert.equal(await chat.getByText('Beta previous action',{exact:true}).count(),0)
  assert.equal(calls.filter(c=>c.method==='POST').length,0)
  let saved=await record();assert.equal(saved.find(p=>p.id==='site-a').messages.at(-1).prompt,'Show recent changes');assert.deepEqual(saved.find(p=>p.id==='site-b').messages,projects[1].messages)
  await snap('builder-context-answer')
  await goHome();await home.focus();await choose('Beta booking');await home.fill('Add contact')
  await attachFile({name:'local.png',mimeType:'image/png',buffer:png});await home.press('Enter')
  await page.waitForURL('**/builder?project=site-b')
  await chat.getByText('Dojo can assemble the verified local capability recipe after you answer the required questions. No production adapter is connected.').waitFor()
  assert(await page.getByText('local.png',{exact:true}).isVisible())
  assert.equal(calls.filter(c=>c.method==='POST').length,0)
  saved=await record();assert.equal(saved.length,2);assert.equal(saved.find(p=>p.id==='site-b').messages.filter(m=>m.prompt==='Add contact').length,1)
  assert.equal(saved.find(p=>p.id==='site-b').versions.length,1)
  await goHome();await home.focus();await action('Create new')
  const createLogin=page.getByRole('dialog',{name:'OurStudio account'});await createLogin.waitFor();assert.equal((await record()).length,2);await page.keyboard.press('Escape');await createLogin.waitFor({state:'hidden'})
  assert.equal(new URL(page.url()).pathname,'/');assert.equal((await record()).length,2)
  await home.fill('I want to build a website for a doctor')
  // Keep both real keypresses inside the 480ms handoff even on slow CI.
  if(width===1440)await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+1000))
  await home.press('Enter')
  if(width===1440){
    const sending=page.locator('[data-home-composer-state="sending"]');await sending.waitFor()
    const animation=await sending.evaluate(e=>({name:getComputedStyle(e,'::after').animationName,iterations:getComputedStyle(e,'::after').animationIterationCount,image:getComputedStyle(e,'::after').backgroundImage}))
    assert.equal(animation.name,'os-home-holographic-send');assert.equal(animation.iterations,'1');assert.match(animation.image,/conic-gradient/)
    await home.press('Enter') // a second keypress cannot create another draft
    await page.clock.resume()
  }
  await page.waitForURL('**/builder?project=*')
  assert.equal(await home.count(),0)
  // Active work may appear under the route loader; if visible, its border is real pending.
  const working=chat.locator('[data-dependency-state="working"]')
  if(await working.isVisible()){
    const active=chat.locator('.os-thinking-composer')
    assert.equal(await active.count(),1)
    const ring=await active.evaluate(e=>({background:getComputedStyle(e,'::after').backgroundImage,animation:getComputedStyle(e,'::after').animationName}))
    assert.match(ring.background,/conic-gradient/);assert.equal(ring.animation,width===1440?'os-thinking-border':'none')
  }
  await chat.locator('[data-dependency-state="waiting"]').waitFor()
  assert.equal(await chat.locator('.os-thinking-composer').count(),0)
  assert.equal((await record()).length,3)
  assert.equal(calls.filter(c=>c.path==='/api/ai/plan'&&c.method==='POST').length,1)
  assert.equal(calls.filter(c=>c.method==='POST'&&c.body.includes('local.png')).length,0)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  assert.deepEqual(errors,[])
  await snap('builder-questionnaire')
  console.log('PASS focused-only index composer',width,'scope/pills, local attachments, exact once builder answer and initial planner, no index reply')
  await context.close()
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
