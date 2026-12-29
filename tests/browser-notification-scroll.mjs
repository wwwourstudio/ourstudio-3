import assert from 'node:assert/strict'
import express from 'express'
import { original } from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen
let server,resolve
const ready=new Promise(r=>resolve=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolve()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const fixture={id:'notice-fixture',name:'Northline',updatedAt:'fixture',versions:[{site:structuredClone(original),label:'Original'}],current:0,messages:Array.from({length:32},(_,i)=>({prompt:'Saved request '+i,reply:'A saved local conversation reply with a few lines of text. '.repeat(4)}))}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
const widths=process.env.SHORT_ONLY?[[1440,350]]:[[1440,900],[1440,560],[1440,350],[844,390],[568,320],[390,844],[320,568]]
try{
 for(const [width,height] of widths){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:width===1440&&height===900?'no-preference':'reduce',hasTouch:width<1024})
  await ctx.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
  await ctx.addInitScript(p=>{if(window===top&&!localStorage.getItem('ourstudio.guest.projects.v2'))localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([p]))},fixture)
  const page=await ctx.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(base+'/builder?project=notice-fixture')
  const frame=page.frameLocator('iframe[title$="website preview"]')
  await frame.getByRole('heading',{level:1}).waitFor()
  await page.locator('[data-studio-route-scene="settled"]').waitFor()
  const pinned=async stage=>{
   const m=await page.evaluate(()=>({y:scrollY,x:scrollX,h:document.documentElement.scrollHeight,bodyH:document.body.scrollHeight,viewH:innerHeight,root:document.querySelector('[data-studio-route-view="builder"]').getBoundingClientRect().toJSON(),header:document.querySelector('header').getBoundingClientRect().toJSON()}))
   assert(m.h<=m.viewH+1&&m.bodyH<=m.viewH+1&&m.y===0&&m.x===0&&Math.abs(m.root.y)<1&&Math.abs(m.root.height-m.viewH)<1&&Math.abs(m.header.y)<1,JSON.stringify({stage,width,height,m}))
  }
  await pinned('initial')
  const edit=page.getByRole('button',{name:'Edit',exact:true})
  await edit.click()
  const notice=page.locator('.os-studio-notice')
  await notice.waitFor();assert.match(await notice.innerText(),/Edit mode on/i)
  await pinned('notice')
  const noticePosition=await notice.boundingBox()
  assert(noticePosition&&noticePosition.y>=0&&noticePosition.y+noticePosition.height<=height+1)
  await notice.getByRole('button',{name:'Dismiss notification'}).focus()
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight))
  await pinned('document scroll while notification focused')
  const iframe=page.locator('iframe[title$="website preview"]')
  const previewDoc=await (await iframe.elementHandle()).contentFrame()
  await frame.getByRole('heading',{level:1}).waitFor()
  const previewBounds=await iframe.boundingBox()
  await page.mouse.move(previewBounds.x+previewBounds.width/2,previewBounds.y+previewBounds.height/2)
  await page.mouse.wheel(0,500)
  await page.waitForTimeout(300)
  const previewScroll=await previewDoc.evaluate(()=>({y:scrollY,h:document.documentElement.scrollHeight,v:innerHeight}))
  assert(previewScroll.h>previewScroll.v&&previewScroll.y>0,JSON.stringify(previewScroll))
  assert(await notice.isVisible())
  await pinned('preview scroll with notification')
  const chatToggle=page.getByRole('button',{name:'Open chat'})
  if(await chatToggle.isVisible())await chatToggle.click()
  const chatDock=page.getByRole('log',{name:'Conversation'}).locator('..')
  const chatScroll=await chatDock.evaluate(el=>{el.scrollTop=0;const initial=el.scrollTop;el.scrollTop=el.scrollHeight;return {initial,end:el.scrollTop,height:el.clientHeight,scrollHeight:el.scrollHeight}})
  assert(chatScroll.end>chatScroll.initial&&chatScroll.scrollHeight>chatScroll.height,JSON.stringify(chatScroll))
  assert(await notice.isVisible())
  await pinned('conversation scroll with notification')
  const composer=page.getByRole('textbox',{name:'Describe a website change'})
  await composer.focus()
  await pinned('composer focused')
  if(width===1440&&height===900){
   await page.setViewportSize({width,height:350});await page.waitForTimeout(50);await pinned('resize while focused');
   await page.setViewportSize({width,height});await page.waitForTimeout(50);await pinned('resize restored');
  }
  await notice.getByRole('button',{name:'Dismiss notification'}).click()
  await pinned('notice dismissed')
  const publish=page.getByRole('button',{name:'Publish site'})
  await publish.click()
  const modal=page.getByRole('dialog',{name:'Publish site'})
  await modal.waitFor();await modal.getByRole('button',{name:'Close publish dialog'}).click()
  await pinned('publish drawer dismissed')
  assert.deepEqual(errors,[])
  console.log('PASS notification and independent scroll',width,height,previewScroll,chatScroll)
  await ctx.close()
 }
} finally {await browser.close();await new Promise(r=>server.close(r))}
