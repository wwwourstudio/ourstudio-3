import assert from 'node:assert/strict'
import express from 'express'
import {mkdir} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
const screens=process.env.SCREENSHOT_DIR||'/tmp/os-account-icon-typing';await mkdir(screens,{recursive:true})
try{
 for(const width of [1440,390,320]){
  const height=width===1440?900:568
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:width===320?'reduce':'no-preference'})
  const posts=[],errors=[]
  await ctx.route('**/*',route=>{const req=route.request(),u=new URL(req.url());if(u.origin!==base)return route.abort();if(req.method()==='POST')posts.push(u.pathname);return route.continue()})
  const page=await ctx.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message))
  await page.goto(base);const input=page.getByRole('textbox',{name:'What would you like to build?'}),trigger=page.locator('button.os-account-trigger[aria-label="Sign in"]')
  await input.waitFor();await page.getByRole('status',{name:'Loading OurStudio'}).waitFor({state:'hidden'});await page.waitForFunction(()=>document.querySelector('.os-route-target')?.dataset.studioRouteScene==='settled')
  const composer=page.locator('.os-home-composer'),place=page.locator('[data-home-placeholder=true]')
  await place.waitFor()
  const idle=await composer.boundingBox(),originalBox=await trigger.boundingBox(),getShape=locator=>locator.locator('svg[data-account-glyph] path').evaluateAll(p=>p.map(e=>e.getAttribute('d')))
  const profileShape=await getShape(trigger)
  assert.equal(profileShape.length,2);assert.equal(await trigger.locator('[data-account-glyph]').getAttribute('data-account-glyph'),'profile')
  assert.equal(await page.locator('.os-user-arm,.os-user-hand').count(),0)
  assert.equal(await trigger.locator('path').first().evaluate(e=>getComputedStyle(e).animationName),'none')
  assert.equal(originalBox.width,44);assert.equal(originalBox.height,44)
  assert.equal(await place.getAttribute('aria-hidden'),'true')
  assert.equal(await input.inputValue(),'')
  if(width===320){
    assert.equal(await place.getAttribute('data-typing-phase'),'static')
    assert.equal(await place.textContent(),'Build a business website')
    assert.equal(await place.locator('tspan').first().evaluate(e=>getComputedStyle(e).animationName),'none')
  }else{
    await page.waitForFunction(()=>{const el=document.querySelector('[data-home-placeholder=true]');return el?.getAttribute('data-typing-phase')==='typing'&&el.querySelectorAll('tspan').length>=2&&el.querySelectorAll('tspan').length<12})
    const prefix=await place.textContent();assert('Build a business website'.startsWith(prefix))
    assert.equal(await place.locator('tspan').last().evaluate(e=>getComputedStyle(e).animationName),'os-home-letter-in')
    await page.waitForFunction(n=>{const el=document.querySelector('[data-home-placeholder=true]');return el?.getAttribute('data-phrase-index')==='0'&&el.querySelectorAll('tspan').length>n},prefix.length)
    await page.waitForFunction(()=>document.querySelector('[data-home-placeholder=true]')?.getAttribute('data-typing-phase')==='fading')
    await page.waitForFunction(()=>{const el=document.querySelector('[data-home-placeholder=true]');return el?.getAttribute('data-phrase-index')==='1'&&el.getAttribute('data-typing-phase')==='holding'})
    assert.equal(await place.textContent(),'Build an online store')
  }
  await page.screenshot({path:screens+'/idle-'+width+'.png'})
  await trigger.hover();if(width!==320)assert.equal(await trigger.locator('path').first().evaluate(e=>getComputedStyle(e).animationName),'os-account-reveal')
  await trigger.click();const dialog=page.getByRole('dialog',{name:'OurStudio account'}),close=dialog.getByRole('button',{name:'Close account dialog'})
  await close.waitFor();const closeBox=await close.boundingBox();assert.deepEqual(closeBox,originalBox)
  assert.deepEqual(await close.evaluate(e=>({w:getComputedStyle(e).borderWidth,round:getComputedStyle(e).borderRadius})),await trigger.evaluate(e=>({w:getComputedStyle(e).borderWidth,round:getComputedStyle(e).borderRadius})))
  assert.equal(await close.locator('[data-account-glyph]').getAttribute('data-account-glyph'),'close')
  assert.notDeepEqual(await getShape(close),profileShape)
  assert.equal(await page.locator('#root').evaluate(e=>e.inert),true)
  assert(await dialog.evaluate(e=>e.contains(document.activeElement)))
  if(width!==320)assert.equal(await close.locator('path').first().evaluate(e=>getComputedStyle(e).animationName),'os-account-close-head')
  else assert.equal(await close.locator('path').first().evaluate(e=>getComputedStyle(e).animationName),'none')
  await page.screenshot({path:screens+'/login-'+width+'.png'})
  await close.click();await dialog.waitFor({state:'hidden'});assert(await trigger.evaluate(e=>e===document.activeElement));assert.deepEqual(await getShape(trigger),profileShape)
  await trigger.press('Enter');await dialog.waitFor();await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert(await trigger.evaluate(e=>e===document.activeElement))
  await input.focus()
  assert.equal(await place.count(),0)
  const motion=await composer.evaluate(e=>({height:e.getBoundingClientRect().height,transition:getComputedStyle(e).transitionProperty,gradient:getComputedStyle(e,'::after').backgroundImage,pointer:getComputedStyle(e,'::after').pointerEvents}))
  assert.equal(motion.pointer,'none');assert.match(motion.gradient,/conic-gradient/)
  const colors=[...motion.gradient.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g)]
  assert(colors.length>0&&colors.every(m=>m[1]===m[2]&&m[2]===m[3]),motion.gradient)
  if(width!==320)assert(motion.transition.includes('height'));else assert.equal(motion.transition,'none')
  await page.waitForFunction(()=>document.querySelector('.os-home-composer').getBoundingClientRect().height>100)
  const expanded=await composer.boundingBox();assert(expanded.y<idle.y&&expanded.height>idle.height)
  assert.deepEqual(await page.getByRole('region',{name:'Suggested next actions'}).count(),0) // labelled div is not an extra landmark
  const pills=page.locator('[aria-label="Suggested next actions"]');assert.deepEqual(await pills.getByRole('button').allTextContents(),['Business site','Online store','Photography site','App','Booking site','Editorial site'])
  await page.screenshot({path:screens+'/expanded-'+width+'.png'})
  await input.fill('Local test');assert.equal(await page.locator('[data-pills-visible=false]').count(),1)
  await input.fill('');assert.equal(await page.locator('[data-pills-visible=true]').count(),1)
  await page.locator('main').click({position:{x:2,y:2}});await place.waitFor()
  // A rapid focus/collapse reversal must not lose text or create an extra prompt.
  await input.focus();await page.locator('main').click({position:{x:2,y:2}});await place.waitFor()
  await page.waitForFunction(h=>Math.abs(document.querySelector('.os-home-composer').getBoundingClientRect().height-h)<=1,idle.height)
  assert.equal(await input.inputValue(),'');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);console.log('PASS account glyph morph, actual typing and composer motion',width,{idle,expanded,motion})
  await ctx.close()
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
