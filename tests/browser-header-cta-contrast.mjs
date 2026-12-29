import assert from 'node:assert/strict'
import express from 'express'
import {documentFor} from '../src/builderData.ts'
import {composeInitialPreview} from '../src/initialPreviewGraph.ts'
import {contrastRatio} from '../src/branding.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen;let server,done
const ready=new Promise(r=>done=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();done()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const rgbHex=v=>'#'+v.match(/\d+/g).slice(0,3).map(n=>(+n).toString(16).padStart(2,'0')).join('')
const ctaCheck=async(el,description)=>{
 const colors=await el.evaluate(e=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const c=canvas.getContext('2d');const ancestors=[];for(let node=e;node;node=node.parentElement)ancestors.unshift(node)
  c.fillStyle='#fff';c.fillRect(0,0,1,1)
  for(const node of ancestors){c.fillStyle=getComputedStyle(node).backgroundColor;c.fillRect(0,0,1,1)}
  const rgb=()=>{const d=c.getImageData(0,0,1,1).data;return 'rgb('+[...d].slice(0,3).join(', ')+')'}
  const bg=rgb();c.fillStyle=getComputedStyle(e).color;c.fillRect(0,0,1,1);return [rgb(),bg]
 })
 const ratio=contrastRatio(rgbHex(colors[0]),rgbHex(colors[1]))
 assert(ratio>=4.5,description+': '+colors.join(' / ')+' ratio '+ratio)
 console.log(description,colors.join(' / '),ratio.toFixed(2))
 return ratio
}
let browser
try {
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
 for(const [width,height,prompt] of [
 [1440,900,'Build a photography website named "Lumen Studio"'],
 [390,844,'Create a dark website for an architecture business'],
 [320,568,'Build a blue and green website for a doctor'],
 ]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'})
  const page=await context.newPage(),posts=[],errors=[];page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(r.request().method()==='POST')posts.push(u.pathname);return r.continue()})
  await page.goto(base);await page.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor();const home=page.getByRole('textbox',{name:'What would you like to build?'});await home.fill(prompt);await home.press('Enter')
  const frame=page.frameLocator('iframe[title$="website preview"]'),cta=frame.locator('[data-el="header-cta"]')
  await cta.waitFor();await page.locator('[data-portal-phase]').waitFor({state:'detached'})
  await ctaCheck(cta,prompt+' normal '+width);await cta.hover();await page.waitForTimeout(220);await ctaCheck(cta,prompt+' hover '+width)
  if(process.env.SCREENSHOT_DIR)await page.screenshot({path:process.env.SCREENSHOT_DIR+'/cta-fixed-'+width+'.png'})
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);await context.close()
 }
 const context=await browser.newContext({viewport:{width:1024,height:800},reducedMotion:'reduce'})
 const page=await context.newPage()
 await context.route('**/*',r=>r.abort())
 for(const [theme,bg,fg,accent] of [['light','#ffffff','#09090b','#1c1c1c'],['dark','#111111','#ffffff','#ffffff'],['explicit','#164e63','#f8fafc','#eab308']]){
  for(const mode of ['solid','outline','contrast']){
   const site=composeInitialPreview('Build a photography website',true).site
   site.styles.header={...site.styles.header,backgroundColor:bg,color:fg};site.accent=accent;site.branding={...site.branding,buttonStyle:mode}
   await page.setContent(documentFor(site,[],{editMode:true}));const cta=page.locator('[data-el=header-cta]')
   await ctaCheck(cta,theme+' '+mode+' normal');await cta.hover();await page.waitForTimeout(220);await ctaCheck(cta,theme+' '+mode+' hover');await page.mouse.move(900,700)
  }
 }
 await context.close()
}finally{await browser?.close();await new Promise(r=>server.close(r))}
