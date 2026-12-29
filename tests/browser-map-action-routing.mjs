import assert from 'node:assert/strict'
import express from 'express'
import {original} from '../src/builderData.ts'
import {buildDependencyMap} from '../src/dependencyMap.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,resolve;const ready=new Promise(r=>resolve=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolve()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const origin='http://127.0.0.1:'+server.address().port
const site={...structuredClone(original),textOverrides:{brand:''},mediaOverrides:{'hero-img':{kind:'image',src:''}},styles:{'header-cta':{color:'invalid'}}}
const p={id:'map-routing',name:'Map routing fixture',updatedAt:'fixture',versions:[{site,label:'Initial'}],current:0,messages:[]}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
 for(const width of [1440,390,320]){
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:width===1440?'no-preference':'reduce'})
  await ctx.addInitScript(p=>{if(window!==window.top||localStorage.getItem('ourstudio.guest.projects.v2'))return;localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]));localStorage.setItem('ourstudio.guest.activeProject.v2',p.id)},p)
  const page=await ctx.newPage(),posts=[],errors=[];page.on('pageerror',e=>errors.push(e.message));await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(r.request().method()==='POST')posts.push(u.pathname);return r.continue()})
  await page.goto(origin+'/builder?project='+p.id);await page.locator('iframe[title$="website preview"]').waitFor();await page.locator('[data-portal-phase]').waitFor({state:'detached'})
  const chat=page.getByRole('complementary',{name:'Studio chat'}),composer=chat.getByRole('textbox',{name:/^Describe a (website change|change to )/})
  const map=page.locator('[data-dependency-map=true]'),diagnostics=page.getByRole('log',{name:'Diagnostics messages'})
  const openMap=async (message,severity='error')=>{
    if(width<1024&&await page.getByRole('button',{name:'Collapse chat'}).isVisible())await page.getByRole('button',{name:'Collapse chat'}).click()
    await page.getByRole('button',{name:severity==='warning'?/\d+ warnings/:/\d+ errors/}).click()
    const row=diagnostics.getByText(message,{exact:true}).locator('xpath=../..');await row.waitFor();await row.getByRole('button',{name:'Show map'}).click();await map.waitFor()
  }
  const graph=buildDependencyMap(site)
  const brand=graph.nodeMap['leaf-brand-kit']
  assert(brand.issues.length)
  await openMap(brand.issues[0].message,brand.issues[0].severity)
  const aside=map.getByRole('complementary',{name:'Dependency details'})
  await aside.waitFor()
  const active=map.locator('[data-map-active-path="leaf-brand-kit"]');await active.waitFor()
  assert.equal(await active.getAttribute('stroke'),brand.status==='error'?'#f87171':'#fbbf24')
  assert.equal(await active.evaluate(e=>getComputedStyle(e).animationName),width===1440?'os-map-flow':'none')
  await aside.getByRole('button',{name:'Review Brand Kit',exact:true}).click()
  await chat.getByRole('region',{name:'Brand Kit workflow'}).waitFor()
  assert.equal(await composer.inputValue(),'')
  await chat.getByRole('region',{name:'Brand Kit workflow'}).getByRole('button',{name:'Close review'}).click()
  const media=Object.values(graph.nodeMap).find(n=>n.elementId==='hero-img'&&n.issues.length)
  await openMap(media.issues[0].message)
  await aside.getByRole('button',{name:'Review media',exact:true}).click()
  const inspector=page.locator('#studio-element-inspector:not([inert])');await inspector.waitFor()
  await inspector.getByRole('tab',{name:'Library',exact:true}).waitFor()
  const style=Object.values(graph.nodeMap).find(n=>n.elementId==='header-cta'&&n.issues.length)
  if(await page.getByRole('button',{name:'Hide element tools'}).isVisible())await page.getByRole('button',{name:'Hide element tools'}).click()
  await openMap(style.issues[0].message)
  await aside.getByRole('button',{name:'Review style',exact:true}).click()
  await inspector.waitFor();assert.equal(await inspector.getByRole('tab',{name:/^style$/i}).getAttribute('aria-selected'),'true')
  assert.equal(await composer.inputValue(),'')
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[])
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  await ctx.close();console.log('PASS exact Brand/Media/Style routes, actual selected path, no synthetic prompt or provider request',width)
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
