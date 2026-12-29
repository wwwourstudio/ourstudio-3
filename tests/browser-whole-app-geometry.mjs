import assert from 'node:assert/strict'
import express from 'express'
import {mkdir} from 'node:fs/promises'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen
let server,resolve
const ready=new Promise(r=>resolve=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolve()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const fixture={id:'audit-fixture',name:'Northline exceptionally long synthetic studio project without wrapping',updatedAt:'fixture',versions:[{site:structuredClone(original),label:'Original'}],current:0,messages:[]}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
const screenshots=process.env.SCREENSHOT_DIR||'/tmp/os-five-pass/geometry'
await mkdir(screenshots,{recursive:true})
try{
 for(const [width,height] of [[1440,900],[1440,560],[844,390],[568,320],[390,844],[320,568]]){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<1024})
  await ctx.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
  await ctx.addInitScript(p=>{if(window===top&&!localStorage.getItem('ourstudio.guest.projects.v2'))localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]))},fixture)
  const page=await ctx.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const settle=async()=>{await page.locator('[data-portal-phase]').waitFor({state:'detached'});await page.getByRole('status',{name:'Loading OurStudio'}).waitFor({state:'hidden'})}
  const contained=async loc=>{const r=await loc.boundingBox();assert(r&&r.x>=-1&&r.y>=-1&&r.x+r.width<=width+1&&r.y+r.height<=height+1,JSON.stringify({width,height,r}));return r}
  const noOverflow=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  const triggerStyle=async (loc)=>loc.evaluate(el=>{const s=getComputedStyle(el),svg=el.querySelector('svg'),r=svg.getBoundingClientRect();return {width:r.width,height:r.height,stroke:svg.getAttribute('stroke-width'),border:s.borderTopWidth,background:s.backgroundColor,target:el.getBoundingClientRect().width}})
  const accountTrigger=page.locator('button.os-account-trigger[aria-label="Sign in"]')
  await page.goto(base)
  const input=page.getByRole('textbox',{name:'What would you like to build?'})
  await input.waitFor();await settle();await contained(input);await noOverflow()
  await input.focus();await contained(input);await noOverflow()
  const homeIcon=await triggerStyle(accountTrigger);assert.deepEqual(homeIcon,{width:16,height:16,stroke:'1.65',border:'0px',background:'rgba(0, 0, 0, 0)',target:44});await page.keyboard.press('Tab');await accountTrigger.focus();await page.waitForFunction(()=>{const e=document.querySelector('button.os-account-trigger[aria-label="Sign in"]');return e===document.activeElement&&e.matches(':focus-visible')&&getComputedStyle(e).outlineStyle==='none'&&getComputedStyle(e).backgroundColor==='rgb(116, 116, 116)'})
  await page.screenshot({path:screenshots+'/home-'+width+'x'+height+'.png'})
  await page.getByRole('button',{name:'Sign in',exact:true}).click()
  const account=page.getByRole('dialog',{name:'OurStudio account'})
  await account.waitFor();await contained(account);await contained(account.getByRole('button',{name:'Close account dialog'}))
  await page.keyboard.press('Escape');await account.waitFor({state:'hidden'})
  await page.goto(base+'/builder?project=audit-fixture')
  const frame=page.frameLocator('iframe[title$="website preview"]')
  await frame.getByRole('heading',{level:1}).waitFor();await settle()
  const header=await contained(page.locator('header').first()),preview=await contained(page.getByRole('region',{name:'Live website preview'})),iframe=await contained(page.locator('iframe[title$="website preview"]'))
  if(width===1440&&height===900){
    const chat=await contained(page.getByRole('complementary',{name:'Studio chat'}))
    const near=(value,expected)=>assert(Math.abs(value-expected)<=1,JSON.stringify({value,expected}))
    near(header.height,69);near(chat.width,403.19);near(chat.height,831);near(preview.width,1036.8);near(preview.height,831);near(iframe.width,994.8);near(iframe.height,707)
  }
  const builderIcon=await triggerStyle(accountTrigger),globe=await triggerStyle(page.getByRole('button',{name:'Publish site'}));assert.deepEqual(builderIcon,homeIcon);assert.equal(builderIcon.width,globe.width);assert.equal(builderIcon.height,globe.height);assert.equal(builderIcon.stroke,globe.stroke)
  await noOverflow();await page.screenshot({path:screenshots+'/editor-'+width+'x'+height+'.png'})
  const choose=page.getByRole('button',{name:fixture.name+' site switcher'});const choiceBounds=await contained(choose),accountBounds=await contained(accountTrigger),publishBounds=await contained(page.getByRole('button',{name:'Publish site'}));assert(choiceBounds.x+choiceBounds.width<=accountBounds.x+1);assert(accountBounds.x+accountBounds.width<=publishBounds.x+1);assert.equal(await choose.getAttribute('title'),fixture.name)
  await choose.click();const menu=page.getByRole('region',{name:'Sites'})
  await menu.waitFor();await contained(menu);await page.keyboard.press('Escape');await menu.waitFor({state:'hidden'})
  if(width<1024&&await page.getByRole('button',{name:'Open chat'}).isVisible()){await contained(page.getByRole('button',{name:'Open chat'}));await page.getByRole('button',{name:'Open chat'}).click();await contained(page.getByRole('button',{name:'Collapse chat'}))}
  const composer=page.getByRole('textbox',{name:'Describe a website change'})
  await composer.waitFor();const composerBounds=await contained(composer);await noOverflow()
  await page.screenshot({path:screenshots+'/chat-'+width+'x'+height+'.png'})
  await page.getByRole('button',{name:'Publish site'}).click()
  const publish=page.getByRole('dialog',{name:'Publish site'})
  await publish.waitFor();await contained(publish)
  await contained(publish.getByRole('button',{name:'Close publish dialog'}))
  await contained(publish.getByRole('button',{name:'Sign in to publish link'}))
  await page.screenshot({path:screenshots+'/publish-'+width+'x'+height+'.png'})
  await publish.getByRole('button',{name:'Close publish dialog'}).click()
  await noOverflow();assert.deepEqual(errors,[])
  console.log('PASS geometry',width,height,{header,preview,iframe,composerBounds})
  await ctx.close()
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
