import assert from 'node:assert/strict'
import express from 'express'
import { mkdir, writeFile } from 'node:fs/promises'
import { original } from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen;let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const packaged=process.env.CHROMIUM_MODULE?(await import(process.env.CHROMIUM_MODULE)).default:null
let browser
const screens=process.env.SCREENSHOT_DIR
const snap=async(page,name)=>{if(screens){await mkdir(screens,{recursive:true});await page.screenshot({path:screens+'/'+name+'.png'})}}
try {
 browser=await chromium.launch({headless:true,...(packaged?{executablePath:await packaged.executablePath(),args:[...packaged.args,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})})
 const scenario=async({seed=true,noWebGL=false,noCanvas2D=false,reducedMotion='no-preference',width=1280,holdAsset=false,holdBundle=false,delayPlan=false,loseContext=false}={})=>{
   const context=await browser.newContext({viewport:{width,height:width<500?844:720},reducedMotion})
   await context.addInitScript(({seed,site,noWebGL,noCanvas2D,loseContext})=>{
      if(window!==window.top)return
      if(seed&&!localStorage.getItem('ourstudio.guest.projects.v2')){
        localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'portal-demo',name:'Northline',updatedAt:'fixture',versions:[{site,label:'Original'}],current:0,messages:[]}]))
        localStorage.setItem('ourstudio.guest.activeProject.v2','portal-demo')
      }
      if(noWebGL||noCanvas2D){const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return (noWebGL&&['webgl','webgl2','experimental-webgl'].includes(type))||(noCanvas2D&&type==='2d'&&this.dataset.waveField==='route-once')?null:original.call(this,type,...args)}}
      const observed=[];window.portalPhases=observed;window.portalEvidence=[];window.loadingEvidence=[];let contextRemoved=false
      const record=()=>{
        const node=document.querySelector('[data-portal-phase]'),phase=node?.getAttribute('data-portal-phase')
        if(phase&&observed.at(-1)!==phase)observed.push(phase)
        const renderer=node?.getAttribute('data-portal-renderer'),root=document.querySelector('.os-route-target'),canvas=node?.querySelector('canvas'),href=node?.querySelector('feImage')?.getAttribute('href')
        if(phase==='loading')window.loadingEvidence.push({inert:root?.inert===true,label:node?.textContent||'',canvases:node?.querySelectorAll('canvas').length||0,visibleLabels:node?.querySelectorAll('p:not(.sr-only),ol,[data-portal-stage]').length||0})
        if(renderer==='canvas2d'||renderer==='fallback')window.portalEvidence.push({renderer,departure:node?.querySelectorAll('.os-portal-mark-departure path').length||0,filter:root?.style.filter||'',href:href?.startsWith('data:image/png')||false,pixels:(canvas?.width||0)*(canvas?.height||0)})
        if(loseContext&&renderer==='canvas2d'&&!contextRemoved&&canvas){contextRemoved=true;window.lostFixture=Boolean(canvas.getContext('2d'));canvas.dispatchEvent(new Event('contextlost'))}
      }
      new MutationObserver(record).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['data-portal-phase','data-portal-renderer','style','href','width','height','inert']})
   },{seed,site:original,noWebGL,noCanvas2D,loseContext})
   const page=await context.newPage(),errors=[],outbound=[],calls=[]
   page.setDefaultTimeout(12000)
   page.on('pageerror',e=>errors.push(e.message))
   let finishAsset,seenAsset,seenBundle,finishBundle
   const assetSeen=new Promise(r=>seenAsset=r),assetGate=new Promise(r=>finishAsset=r)
   const bundleSeen=new Promise(r=>seenBundle=r),bundleGate=new Promise(r=>finishBundle=r)
   let delayed=false,bundleDelayed=false
   await context.route('**/*',async route=>{
     const req=route.request(),url=new URL(req.url())
     if(url.origin!==base){outbound.push(url.hostname);return route.abort()}
     if(holdAsset&&!delayed&&url.pathname.endsWith('/alpine-hero.webp')){delayed=true;seenAsset();await assetGate}
     if(holdBundle&&!bundleDelayed&&url.pathname.match(/\/assets\/App-.*\.js$/)){bundleDelayed=true;seenBundle();await bundleGate}
     if(url.pathname.startsWith('/api/')){calls.push({path:url.pathname,method:req.method(),body:req.postData(),...(url.pathname==='/api/ai/plan'&&req.method()==='POST'?await page.evaluate(()=>({route:location.pathname,scene:document.querySelector('.os-route-target')?.dataset.studioRouteScene,loader:!!document.querySelector('[data-portal-phase]')})): {})});if(delayPlan&&url.pathname==='/api/ai/plan')await new Promise(r=>setTimeout(r,250))}
     return route.continue()
   })
   return {context,page,errors,outbound,calls,assetSeen,finishAsset,bundleSeen,finishBundle}
 }
 const open=async(page)=>{
   await page.waitForFunction(()=>document.querySelector('.os-route-target')?.inert===false);await page.getByRole('textbox',{name:'What would you like to build?'}).click();await page.getByRole('button',{name:'Choose site'}).click();await page.getByRole('button',{name:/^Open .* in editor$/}).click()
   await page.waitForURL('**/builder?project=*')
 }
 const loading=(page)=>page.locator('[data-portal-phase="loading"]')
 const reveal=(page)=>page.locator('[data-portal-phase="reveal"]')
 const finish=async(page)=>{await page.locator('[data-portal-phase]').waitFor({state:'detached',timeout:8000});await page.waitForFunction(()=>document.querySelector('.os-route-target')?.dataset.studioRouteScene==='settled');assert.equal(await page.locator('.os-route-target').evaluate(e=>({inert:e.inert,filter:e.style.filter})).then(x=>!x.inert&&!x.filter),true)}
 if(!process.env.PORTAL_CASE||process.env.PORTAL_CASE==='webgl'){
   const {context,page,errors,bundleSeen,finishBundle,assetSeen,finishAsset}=await scenario({holdBundle:true,holdAsset:true})
   await page.goto(base,{waitUntil:'domcontentloaded'});await bundleSeen
   const startup=page.getByRole('status',{name:'Loading OurStudio'});await startup.waitFor()
   assert.equal(await startup.locator('svg').count(),1);assert.equal(await startup.locator('canvas').count(),0)
   await snap(page,'portal-logo-loader');finishBundle()
   await page.getByRole('textbox',{name:'What would you like to build?'}).waitFor()
   let captureClient,frames=[]
   if(screens){captureClient=await context.newCDPSession(page);captureClient.on('Page.screencastFrame',async event=>{frames.push(event.data);await captureClient.send('Page.screencastFrameAck',{sessionId:event.sessionId})});await captureClient.send('Page.startScreencast',{format:'jpeg',quality:85,maxWidth:1000,maxHeight:720,everyNthFrame:1})}
   await open(page);await assetSeen
   // Observe the actual cover in the page, rather than racing its 1.65s
   // bounded shell fallback with several driver roundtrips on slow CPUs.
   await page.waitForFunction(()=>window.loadingEvidence.some(x=>x.inert&&x.label.includes('Opening saved project')&&x.canvases===0&&x.visibleLabels===0))
   finishAsset()
   await page.waitForFunction(()=>window.portalEvidence.some(x=>x.renderer==='canvas2d'))
   await snap(page,'portal-ripple-webgl')
   await page.waitForFunction(()=>window.portalEvidence.some(x=>x.renderer==='canvas2d'&&x.departure===4&&!x.filter&&!x.href&&x.pixels>100))
   await finish(page)
   if(captureClient){await captureClient.send('Page.stopScreencast');await captureClient.detach();for(let i=0;i<frames.length;i++)await writeFile(screens+'/portal-cast-'+String(i).padStart(3,'0')+'.jpg',Buffer.from(frames[i],'base64'))}
   await page.waitForFunction(()=>document.activeElement===document.querySelector('.os-route-target'))
   await page.frameLocator('iframe[title$="website preview"]').getByRole('heading',{level:1}).waitFor()
   const beforeBack=await page.evaluate(()=>window.portalPhases.filter(x=>x==='reveal').length)
   await page.evaluate(()=>history.back());await page.getByRole('textbox',{name:'What would you like to build?'}).waitFor();await page.waitForFunction(n=>window.portalPhases.filter(x=>x==='reveal').length>n,beforeBack);await finish(page)
   const beforeForward=await page.evaluate(()=>window.portalPhases.filter(x=>x==='reveal').length)
   await page.evaluate(()=>history.forward());await page.waitForURL('**/builder?project=*');await page.waitForFunction(n=>window.portalPhases.filter(x=>x==='reveal').length>n,beforeForward);await finish(page)
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.portalPhases.includes('reveal'));await finish(page)
   await page.getByRole('button',{name:'Edit',exact:true}).click();assert.equal(await page.locator('[data-portal-phase]').count(),0)
   assert.deepEqual(errors,[])
   await snap(page,'portal-builder-settled')
   await context.close()
   console.log('PASS hard SVG-only startup, slow actual preview asset waits, real shared Canvas2D particle field, cached index reopen/back/forward/hard builder reload, restored focus/click and no edit restart')
 }
 if(!process.env.PORTAL_CASE||process.env.PORTAL_CASE==='no-webgl'){
   const {context,page,errors}=await scenario({noWebGL:true,width:390})
   await page.goto(base);await open(page)
   await page.waitForFunction(()=>window.portalEvidence.some(x=>x.renderer==='canvas2d'))
   await finish(page);assert.deepEqual(errors,[]);await context.close()
   console.log('PASS no WebGL still renders the actual shared Canvas2D wave')
 }
 if(!process.env.PORTAL_CASE||process.env.PORTAL_CASE==='fallback'){
   const {context,page,errors}=await scenario({noWebGL:true,noCanvas2D:true,width:390})
   await page.goto(base);await page.getByRole('textbox',{name:'What would you like to build?'}).waitFor();await open(page)
   await page.locator('[data-portal-phase=reveal][data-portal-renderer=fallback]').waitFor()
   assert.equal(await page.locator('.os-route-target').evaluate(e=>e.style.filter), '')
   await snap(page,'portal-fallback-mobile');await finish(page);assert.deepEqual(errors,[]);await context.close()
   console.log('PASS mobile Canvas2D unavailable matching CSS grid fallback')
 }
 if(!process.env.PORTAL_CASE||process.env.PORTAL_CASE==='lost'){
   const {context,page,errors}=await scenario({loseContext:true,width:390})
   await page.goto(base);await page.getByRole('textbox',{name:'What would you like to build?'}).waitFor();await open(page)
   try{await page.waitForFunction(()=>window.lostFixture&&window.portalEvidence.some(x=>x.renderer==='fallback'&&!x.filter))}catch(e){console.log('context loss evidence',await page.evaluate(()=>({lost:window.lostFixture,phases:window.portalPhases,evidence:window.portalEvidence.slice(0,6),last:window.portalEvidence.slice(-3)})));throw e}
   await finish(page);assert.deepEqual(errors,[]);await context.close()
   console.log('PASS synthetic Canvas2D contextloss event switches actual route to fallback')
 }
 if(!process.env.PORTAL_CASE||process.env.PORTAL_CASE==='reduced'){
   const {context,page,errors}=await scenario({reducedMotion:'reduce',width:390})
   await page.goto(base);await page.getByRole('textbox',{name:'What would you like to build?'}).waitFor();await open(page);await finish(page)
   assert.equal(await page.evaluate(()=>window.portalPhases.includes('reveal')),false)
   assert.deepEqual(errors,[]);await context.close()
   console.log('PASS reduced motion static cover only; no shader or warp')
 }
 if(!process.env.PORTAL_CASE||process.env.PORTAL_CASE==='lens'){
   const {context,page,errors,bundleSeen,finishBundle}=await scenario({holdBundle:true})
   await page.goto(base,{waitUntil:'domcontentloaded'});await bundleSeen
   const loader=page.getByRole('status',{name:'Loading OurStudio'})
   await loader.waitFor()
   assert(await loader.locator('svg').evaluate(e=>e.getBoundingClientRect().width)>=88)
   const strokes=loader.locator('.os-page-mark-stroke')
   assert.equal(await strokes.count(),4)
   const paths=await strokes.evaluateAll(items=>items.map(e=>e.getAttribute('d')));assert.deepEqual(paths,['M24.7 10.9a9.8 9.8 0 0 0-15.5 11.4','M11.3 25.1a9.8 9.8 0 0 0 15.5-11.4','M9.2 22.3l6.2-6.5H20','M26.8 13.7l-6.2 6.5H16'])
   const elapsed=Number(await loader.locator('[data-loader-mark]').getAttribute('data-mark-elapsed'));assert(Math.abs(parseFloat(await strokes.last().evaluate(e=>getComputedStyle(e).animationDelay))*1000-(730-elapsed))<2)
   assert.equal(await strokes.last().evaluate(e=>getComputedStyle(e).animationDuration),'0.85s')
   await page.mouse.move(120,180)
   await loader.locator('[data-loader-lens="webgl"]').waitFor()
   assert.equal(await loader.locator('[data-loader-lens="webgl"]').evaluate(e=>e.getContext('webgl')?.getContextAttributes()?.premultipliedAlpha),false)
   await page.mouse.move(720,450)
   await snap(page,'portal-subdued-mouse')
   await page.evaluate(()=>window.dispatchEvent(new PointerEvent('pointercancel',{pointerType:'mouse'})))
   await loader.locator('[data-loader-lens]').waitFor({state:'detached'})
   await page.evaluate(()=>window.dispatchEvent(new PointerEvent('pointermove',{pointerType:'touch',clientX:120,clientY:120})))
   assert.equal(await loader.locator('[data-loader-lens]').count(),0)
   await page.emulateMedia({reducedMotion:'reduce'});await page.mouse.move(600,250)
   assert.equal(await loader.locator('[data-loader-lens]').count(),0)
   assert.equal(await strokes.first().evaluate(e=>parseFloat(getComputedStyle(e).strokeDashoffset)),0)
   await snap(page,'portal-subdued-reduced')
   finishBundle();await page.getByRole('textbox',{name:'What would you like to build?'}).waitFor()
   assert.deepEqual(errors,[]);await context.close()
   console.log('PASS larger sequential SVG, actual procedural mouse lens, touch bypass, cancellation and reduced-motion static mark')
 }
 if(!process.env.PORTAL_CASE||process.env.PORTAL_CASE==='approved'){
   const {context,page,errors,calls}=await scenario({seed:false,delayPlan:true})
   await page.goto(base)
   const input=page.getByRole('textbox',{name:'What would you like to build?'})
   await input.fill('I want to build a website for a doctor');await input.press('Enter')
   await page.waitForURL("**/builder?project=*");assert.equal(calls.filter(c=>c.path==='/api/ai/plan'&&c.method==='POST').length,0);await page.waitForFunction(()=>window.loadingEvidence.some(x=>x.inert&&x.visibleLabels===0));await finish(page)
   const chat=page.getByRole('complementary',{name:'Studio chat'})
   await chat.getByText('Doctor or clinic website: What is the exact public business or practice name?',{exact:true}).last().waitFor()
   assert.equal(await page.getByText('Dependency graph built · Success!',{exact:true}).count(),0)
   const custom=async(value)=>{const text=chat.getByPlaceholder('Write your own answer…').last();if(!await text.isVisible())await chat.getByRole('button',{name:'Other',exact:true}).last().click();await text.fill(value);await text.press('Enter')}
   await custom('Synthetic Port Clinic');await custom('Synthetic public services');await custom('public@example.invalid')
   await chat.getByRole('button',{name:/Clean blue and white/}).last().click()
   await chat.getByRole('button',{name:'Generate Plan',exact:true}).last().click()
   const approve=chat.getByRole('button',{name:'Approve & Build',exact:true})
   await approve.waitFor();assert.equal(await page.getByText('Dependency graph built · Success!',{exact:true}).count(),0)
   const phaseCount=await page.evaluate(()=>window.portalPhases.length)
   await approve.click();await page.waitForURL('**/builder?project=*')
   await chat.getByText('Dependency graph built · Success!',{exact:true}).waitFor()
   assert.equal(await page.locator('[data-portal-phase]').count(),0)
   assert.equal(await page.evaluate(()=>window.portalPhases.length),phaseCount)
   await snap(page,'portal-verified-build-success')
   await page.frameLocator('iframe[title$="website preview"]').getByRole('heading',{name:'Synthetic Port Clinic',level:1}).waitFor()
   const plans=calls.filter(c=>c.path==='/api/ai/plan'&&c.method==='POST');assert.equal(plans.length,2);assert(plans.every(c=>c.route==='/builder'&&c.scene==='settled'&&!c.loader),JSON.stringify(plans))
   assert(!JSON.stringify(calls).includes('public@example.invalid'));assert.deepEqual(errors,[])
   await context.close()
   console.log('PASS direct builder entry followed by actual approved draft receipt: no premature success, no second portal, editable draft')
 }
 if(!process.env.PORTAL_CASE||process.env.PORTAL_CASE==='handoff-reload'){
   const {context,page,calls,errors}=await scenario({seed:false,reducedMotion:'no-preference'})
   await page.goto(base);const input=page.getByRole('textbox',{name:'What would you like to build?'})
   await input.fill('Build a website for a doctor');await input.press('Enter');await page.waitForURL('**/builder?project=*')
   assert.equal(calls.filter(c=>c.path==='/api/ai/plan'&&c.method==='POST').length,0)
   const projectId=new URL(page.url()).searchParams.get('project');await page.waitForFunction(id=>JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')||'[]').some(p=>p.id===id&&p.initialPrompt==='Build a website for a doctor'),projectId)
   await page.reload({waitUntil:'domcontentloaded'});await finish(page)
   assert.equal(calls.filter(c=>c.path==='/api/ai/plan'&&c.method==='POST').length,0)
   const resume=page.getByRole('textbox',{name:'Describe a website change'});assert.equal(await resume.inputValue(),'Build a website for a doctor');await resume.press('Enter')
   await page.getByRole('complementary',{name:'Studio chat'}).getByText('Doctor or clinic website: What is the exact public business or practice name?',{exact:true}).last().waitFor()
   const submitted=calls.filter(c=>c.path==='/api/ai/plan'&&c.method==='POST');assert.equal(submitted.length,1);assert(submitted.every(c=>c.route==='/builder'&&c.scene==='settled'&&!c.loader));assert.deepEqual(errors,[])
   await context.close();console.log('PASS interrupted homepage handoff preserves exact brief on reload; no pre-route or duplicate planning POST, explicit safe resume')
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
