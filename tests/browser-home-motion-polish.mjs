import assert from 'node:assert/strict'
import express from 'express'
import {mkdir} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
let server,readyResolve
const ready=new Promise(resolve=>readyResolve=resolve)
const listen=express.application.listen
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();readyResolve()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
let browser
const screens=process.env.SCREENSHOT_DIR
if(screens)await mkdir(screens,{recursive:true})
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 for(const [width,height,reduced,sendBy] of [[1440,900,false,'click'],[390,844,false,'enter'],[320,568,true,'enter']]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:reduced?'reduce':'no-preference'})
  const posts=[],errors=[]
  await context.route('**/*',route=>{const request=route.request(),u=new URL(request.url());if(u.origin!==base)return route.abort();if(request.method()==='POST')posts.push(u.pathname);return route.continue()})
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message))
  await page.goto(base)
  const field=page.getByRole('textbox',{name:'What would you like to build?'})
  const composer=page.locator('.os-home-composer')
  const enhance=page.locator('[data-prompt-enhance]')
  const send=page.getByRole('button',{name:'Send prompt'})
  const chooser=page.getByRole('button',{name:'Choose site'})
  const snap=async name=>screens&&page.screenshot({path:screens+'/'+name+'-'+width+'.png'})
  const motion=()=>composer.evaluate(el=>{const rim=getComputedStyle(el,'::after');return{name:rim.animationName,count:rim.animationIterationCount,gradient:rim.backgroundImage,pointer:rim.pointerEvents,opacity:rim.opacity}})
  const sparkle=async()=>{const a=await enhance.boundingBox(),b=await send.boundingBox();assert.equal(a.width,40);assert.equal(a.height,40);assert(Math.abs(a.x+a.width-b.x)<=1);assert(Math.abs(a.y-b.y)<=1);assert.equal(await enhance.evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');assert.equal(await enhance.evaluate(e=>getComputedStyle(e,'::before').content),'none');await enhance.hover();assert.equal(await enhance.evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');const styles=await enhance.locator('stop').evaluateAll(stops=>stops.map(s=>({name:getComputedStyle(s).animationName,duration:getComputedStyle(s).animationDuration,iterations:getComputedStyle(s).animationIterationCount,opacity:getComputedStyle(s).stopOpacity})));assert.equal(styles.length,5);assert(styles.every(x=>reduced?x.name==='none'&&x.opacity==='0':x.name==='os-assist-sheen'&&x.duration==='7s'&&x.iterations==='infinite'));await page.mouse.move(0,0)}
  await field.waitFor()
  await page.waitForFunction(()=>document.querySelector('.os-route-target')?.dataset.studioRouteScene==='settled')
  assert(await enhance.isVisible()&&await enhance.isDisabled());assert(await send.isDisabled());await sparkle()
  const idle=await composer.boundingBox()
  assert(idle.height<=58);assert.equal(idle.width,width===1440?700:width-32)
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.os-home-composer'),'::after').animationName==='none');assert.equal((await motion()).name,'none')
  await page.waitForFunction(()=>document.querySelector('[data-home-placeholder=true]')?.textContent==='Build a business website')
  async function assertHomeSurfaces(){
   const colors=await page.evaluate(()=>[
    ...['.os-home-composer','.os-home-brandmark > svg','[aria-label="Choose site"]'].map(selector=>getComputedStyle(document.querySelector(selector)).backgroundColor),
    getComputedStyle(document.querySelector('.os-home-brandmark > svg > rect')).fill
   ])
   assert.deepEqual(colors,Array(4).fill('rgb(16, 16, 18)'))
  }
  await assertHomeSurfaces()
  assert.equal(await chooser.textContent(),'')
  assert.equal(await chooser.getAttribute('aria-description'),'New site')
  assert.equal(await chooser.getAttribute('title'),'Choose site · New site')
  const chooserStyle=await chooser.evaluate(el=>({width:el.offsetWidth,height:el.offsetHeight,color:getComputedStyle(el).backgroundColor,border:getComputedStyle(el).borderTopWidth}))
  assert.deepEqual(chooserStyle,{width:40,height:40,color:'rgb(16, 16, 18)',border:'0px'})
  await snap('idle')
  await field.hover();assert.equal((await motion()).name,reduced?'none':'os-home-metallic-open');assert.match((await motion()).gradient,/conic-gradient/);await page.mouse.move(0,0)
  await chooser.focus();await page.keyboard.press('Enter')
  const menu=page.getByRole('region',{name:'Projects',exact:true});await menu.waitFor()
  const styles=await menu.evaluate(el=>({background:getComputedStyle(el).backgroundColor,border:getComputedStyle(el).borderTopWidth}))
  assert.equal(styles.background,'rgb(16, 16, 18)');assert.equal(styles.border,'1px')
  await assertHomeSurfaces()
  await page.waitForFunction(()=>document.querySelector('[data-site-menu-open=true]')?.getAnimations().every(a=>a.playState!=='running'))
  await snap('site-menu')
  await page.keyboard.press('Escape');await menu.waitFor({state:'hidden'})
  assert.equal(await chooser.getAttribute('aria-expanded'),'false')
  assert.equal(await chooser.evaluate(el=>document.activeElement===el),true)
  await field.focus()
  const suggestions=page.locator('[aria-label="Suggested next actions"]')
  assert.deepEqual(await suggestions.getByRole('button').allTextContents(),['Business site','Online store','Photography site','App','Booking site','Editorial site'])
  const open=await motion();assert.equal(open.name,reduced?'none':'os-home-metallic-open');assert.equal(open.pointer,'none');assert.match(open.gradient,/conic-gradient/)
  assert.equal(await field.evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)')
  if(!reduced)assert.equal(open.count,'1')
  await page.waitForFunction(()=>[...document.querySelectorAll('.os-home-composer,.os-home-layout')].every(e=>!e.getAnimations().some(a=>a.constructor.name==='CSSTransition'&&a.playState==='running')))
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  await assertHomeSurfaces()
  await snap('open');await sparkle()
  await suggestions.getByRole('button',{name:'Booking site'}).hover();assert.equal(await suggestions.getByRole('button',{name:'Booking site'}).evaluate(e=>getComputedStyle(e,'::after').animationName),reduced?'none':'os-home-metallic-open')
  await suggestions.getByRole('button',{name:'Booking site'}).click()
  assert.equal(await field.inputValue(),'Build a website with appointment booking')
  assert.deepEqual(posts,[])
  assert.equal(await enhance.getAttribute('data-prompt-enhance'),'local-ready')
  await enhance.focus();await page.keyboard.press('Enter')
  await page.waitForFunction(()=>document.querySelector('#studio-first-prompt')?.value.includes('Build requirements: '))
  assert.match(await field.inputValue(),/^Build a website with appointment booking\n\nBuild requirements: /)
  assert.equal(await page.getByRole('dialog',{name:'Review local website brief'}).count(),0)
  assert(await field.evaluate(e=>e===document.activeElement))
  assert.deepEqual(posts,[])
  await field.fill('I want to build a website for a doctor')
  if(sendBy==='click')await send.click();else await field.press('Enter')
  if(!reduced){
   const transition=await motion();assert.equal(transition.name,'os-home-holographic-send');assert.equal(transition.count,'1');assert.match(transition.gradient,/conic-gradient/)
   // Capture the real active handoff stage. No changes to the timeline,
   // colors, model, route or animation; this is not an AI result screenshot.
   await snap('sending')
   if(await field.isVisible())await field.press('Enter').catch(()=>{})
  }
  await page.waitForURL('**/builder?project=*')
  const pending=page.locator('[data-dependency-state="waiting"]')
  await pending.waitFor({state:'attached',timeout:30000})
  if(!await pending.isVisible())await page.getByRole('button',{name:'Open chat',exact:true}).click()
  await pending.waitFor({timeout:15000})
  assert.equal(posts.filter(url=>url==='/api/ai/plan').length,1)
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).length),1)
  assert.deepEqual(errors,[])
  console.log('PASS',width,reduced?'reduced-motion immediate handoff':sendBy+' finite handoff',open)
  await context.close()
 }
} finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
