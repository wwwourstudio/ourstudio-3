import assert from 'node:assert/strict'
import express from 'express'
import { original } from '../src/builderData.ts'
const { chromium }=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,resolve;const ready=new Promise(r=>resolve=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolve()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const project={id:'enhance-fixture',name:'Prompt fixture',updatedAt:'fixture',versions:[{site:structuredClone(original),label:'Original'}],current:0,messages:[]}
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 for(const width of process.env.REDUCED_ONLY?[]:[1440,390,320]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'no-preference'})
  await ctx.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)},project)
  const page=await ctx.newPage(),posts=[],errors=[];let hold=false,release;const pending=new Promise(r=>release=r)
  page.on('pageerror',e=>errors.push(e.message))
  await ctx.route('**/*',async route=>{const req=route.request();if(new URL(req.url()).origin!==base)return route.abort();if(req.method()==='POST')posts.push(req.url());if(hold&&new URL(req.url()).pathname==='/api/ai/status')await pending;return route.continue().catch(()=>{})})
  await page.goto(base)
  const home=page.getByRole('textbox',{name:'What would you like to build?'})
  const enhance=scope=>scope.getByRole('button',{name:'AI enhance prompt'})
  async function check(scope,input,draft,assertEmpty=true){
    if(assertEmpty){await input.fill('');const isComposer=scope===page||await scope.getAttribute('aria-label')==='Studio chat';assert.equal(await enhance(scope).count(),isComposer?1:0);if(isComposer)assert(await enhance(scope).isDisabled())}
    await input.fill(draft)
    const icon=enhance(scope);assert(await icon.isVisible());assert(await icon.isDisabled());assert.equal(await icon.getAttribute('aria-disabled'),'true')
    const rect=await icon.boundingBox();assert(rect.width>=40&&rect.height>=40&&rect.x>=0&&rect.x+rect.width<=width+1);assert.equal(await icon.locator('svg').getAttribute('width'),'22')
    assert.equal(await icon.locator('.os-assist-glint').evaluate(el=>el.getAnimations().some(a=>a.playState==='running')),await icon.getAttribute('data-prompt-composer')!=='true')
    await icon.hover();assert.equal(await icon.locator('.os-assist-star').evaluate(el=>el.getAnimations().some(a=>a.playState==='running')),await icon.getAttribute('data-prompt-composer')!=='true')
    await input.hover();await page.waitForTimeout(550);assert.equal(await icon.locator('.os-assist-glint').evaluate(el=>el.getAnimations().length),0)
    await input.fill(draft+'!');assert.equal(await icon.locator('.os-assist-glint').evaluate(el=>el.getAnimations().some(a=>a.playState==='running')),await icon.getAttribute('data-prompt-composer')!=='true');await input.fill(draft)
    await icon.focus();await page.keyboard.press('Enter');assert.equal(await input.inputValue(),draft);assert.equal(posts.length,0)
    // Pointer activation is a no-op as well (native semantic disabled status).
    await icon.evaluate(el=>el.click());assert.equal(await input.inputValue(),draft);assert.equal(posts.length,0)
  }
  await home.waitFor();assert.equal(await enhance(page).count(),1);assert(await enhance(page).isDisabled())
  await check(page,home,'Preserve my exact homepage text')
  // Stage an ordinary local image via the actual shared attachment input.
  await page.getByLabel('Attach image or video',{exact:true}).setInputFiles({name:'local.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jB2sAAAAASUVORK5CYII=','base64')})
  await page.getByText('local.png',{exact:true}).waitFor()
  await check(page,home,'Preserve draft and local attachment',false)
  assert(await page.getByText('local.png',{exact:true}).isVisible())
  await page.getByRole('button',{name:'Choose site'}).click();await page.getByRole('button',{name:'Open Prompt fixture in editor'}).click();await page.getByRole('button',{name:'Open without sending'}).click()
  await page.waitForURL('**/builder?project=enhance-fixture');await page.locator('[data-portal-phase]').waitFor({state:'detached'})
  const chat=page.getByRole('complementary',{name:'Studio chat'});if(!await chat.isVisible())await page.getByRole('button',{name:'Open chat'}).click()
  const input=chat.getByRole('textbox',{name:'Describe a website change'})
  await input.fill('Make the headline blue');const builderEnhance=chat.getByRole('button',{name:'Enhance prompt locally'});await builderEnhance.click();assert.match(await input.inputValue(),/Make the headline blue\. Focus on (?:the hero headline on )?the homepage\./i);assert.doesNotMatch(await input.inputValue(),/Edit requirements:|hero-title|#0000ff/);assert.equal(posts.length,0);await input.fill('')
  hold=true;await input.fill('Redesign the whole existing website');await input.press('Enter');await chat.getByRole('button',{name:'Stop generation'}).waitFor()
  assert(await input.isDisabled());assert.equal(await chat.getByRole('button',{name:'Queue message'}).count(),0)
  assert(await chat.getByRole('button',{name:'AI enhance prompt'}).isDisabled())
  await chat.getByRole('button',{name:'Stop generation'}).click();hold=false;release();await input.waitFor()
  assert.equal(await input.isDisabled(),false)
  if(width<1024&&await page.getByRole('button',{name:'Collapse chat'}).isVisible())await page.getByRole('button',{name:'Collapse chat'}).click()
  await page.getByRole('button',{name:'Edit',exact:true}).last().click()
  const frame=page.frameLocator('iframe[title$="website preview"]')
  await frame.locator('[data-el="hero-img"]').click({position:{x:10,y:10}})
  const tools=page.getByRole('button',{name:'Show element tools'});await tools.waitFor();await tools.click()
  const inspector=page.locator('#studio-element-inspector');await inspector.waitFor()
  const content=inspector.getByRole('tab',{name:'Content',exact:true});if(await content.isVisible())await content.click()
  const modes=inspector.getByRole('tablist',{name:'Media studio modes'});await modes.waitFor()
  await modes.getByRole('tab',{name:'Generate'}).click()
  await check(inspector,inspector.getByRole('textbox',{name:'AI image prompt'}),'Preserve image generation prompt')
  await modes.getByRole('tab',{name:'Edit'}).click()
  await check(inspector,inspector.getByRole('textbox',{name:'AI image edit instruction'}),'Preserve image edit prompt')
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[])
  console.log('PASS prompt enhancement status (no transform or send)',width)
  await ctx.close()
 }
 const reduced=await browser.newContext({viewport:{width:390,height:900},reducedMotion:'reduce'});await reduced.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());const rp=await reduced.newPage();await rp.goto(base);const input=rp.getByRole('textbox',{name:'What would you like to build?'});await input.fill('Reduced motion prompt');const icon=rp.getByRole('button',{name:'AI enhance prompt'});await icon.hover();const motion=await icon.locator('svg').evaluate(e=>({reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,animations:e.getAnimations({subtree:true}).map(a=>({name:a.animationName,transition:a.transitionProperty,state:a.playState,target:a.effect?.target?.outerHTML}))}));assert(motion.reduce);assert.deepEqual(motion.animations,[]);assert(await icon.isDisabled());await reduced.close()
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
