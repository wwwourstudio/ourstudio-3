import assert from 'node:assert/strict'
import express from 'express'
import {mkdir} from 'node:fs/promises'
import {original} from '../src/builderData.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen
let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const projects=Array.from({length:12},(_,i)=>({id:'local-'+i,name:'Project '+(i+1),updatedAt:'fixture',versions:[{site:{...structuredClone(original),title:'Project '+(i+1)},label:'Original'}],current:0,messages:[]}))
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
try{
  for(const [width,height] of [[1440,560],[390,568],[320,568]]){
    const context=await browser.newContext({viewport:{width,height},reducedMotion:'no-preference'})
    await context.addInitScript(p=>{if(window===top)localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify(p))},projects)
    await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
    const page=await context.newPage(),errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(base)
    const input=page.getByRole('textbox',{name:'What would you like to build?'})
    await input.waitFor();await input.focus()
    const trigger=page.getByRole('button',{name:'Choose site'})
    const menu=page.getByRole('region',{name:'Projects',exact:true})
    await trigger.click();await menu.waitFor()
    await page.waitForFunction(()=>{const el=document.querySelector('.os-home-project-menu');return el?.dataset.siteMenuOpen==='true'&&getComputedStyle(el).opacity==='1'})
    let m=await menu.evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight}})
    assert(m.x>=0&&m.y>=0&&m.right<=width&&m.bottom<=height,JSON.stringify(m))
    assert(m.width<=250&&m.height<=320&&m.scrollHeight>m.clientHeight,JSON.stringify(m))
    await menu.getByRole('button',{name:/^Project 12 Draft/}).click()
    assert.equal(await trigger.getAttribute('aria-description'),'Current site: Project 12');assert.equal(await trigger.getAttribute('title'),'Choose site · Project 12');assert.equal(await trigger.innerText(),'')
    await trigger.click();await menu.waitFor()
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.os-home-project-menu')).opacity==='1')
    m=await menu.evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight}})
    assert(m.y>=0&&m.bottom<=height&&m.right<=width&&m.scrollHeight>m.clientHeight,JSON.stringify(m))
    if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.SCREENSHOT_DIR+'/menu-'+width+'.png'})}
    await menu.getByRole('button',{name:/Needs verification/}).focus();await page.keyboard.press('Escape')
    await menu.waitFor({state:'hidden'});assert(await trigger.evaluate(e=>e===document.activeElement))
    assert.deepEqual(errors,[])
    console.log('PASS compact selected project menu',width,height,m)
    await context.close()
  }
}finally{await browser.close();await new Promise(r=>server.close(r))}
