const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
import assert from 'node:assert/strict'
import express from 'express'
import {mkdir} from 'node:fs/promises'
process.env.NODE_ENV='production'
delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen
let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts')
await ready
express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 for(const width of [1440,390]){
 const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'})
 const page=await context.newPage(),calls=[],errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await context.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url())
  if(url.origin!==base)return route.abort()
  if(url.pathname.startsWith('/api/'))calls.push({path:url.pathname,method:req.method(),body:req.postData()})
  return route.continue()
 })
 const card=page.getByRole('button',{name:/Implementation plan/}).last()
 const dialog=page.getByRole('dialog',{name:'Implementation plan',exact:true})
 const questionnaire=page.getByRole('region',{name:'Submitted questionnaire'})
 const close=async()=>{await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert.equal(await card.evaluate(el=>document.activeElement===el),true)}
 await page.goto(base)
 const home=page.getByRole('textbox',{name:'What would you like to build?'})
 await home.fill('I want to build a website for a doctor');await home.press('Enter')
 await page.locator('[data-dependency-state=waiting]').waitFor()
 await card.click();await dialog.waitFor()
 await dialog.getByText('Required inputs still missing',{exact:true}).waitFor()
 assert.equal(await dialog.locator('[data-plan-section=questions] li').count(),4)
 assert.equal(await dialog.getByText('No choices accepted at this stage.',{exact:true}).count(),1)
 assert.equal(await dialog.evaluate(el=>el.getBoundingClientRect().width<=innerWidth),true)
 await close()
 const custom=async value=>{
  const text=page.getByPlaceholder('Write your own answer…').last()
  if(!await text.isVisible())await page.getByRole('button',{name:'Other',exact:true}).last().click()
  await text.fill(value);await text.press('Enter')
 }
 await custom('Example Clinic Synthetic');await custom('Synthetic services');await custom('Synthetic contact page')
 await page.getByRole('button',{name:/You decide the creative direction/}).last().click()
 await page.getByRole('button',{name:'Continue planning',exact:true}).click()
 await page.locator('[data-dependency-state=plan-ready]').waitFor()
 await questionnaire.getByText('Example Clinic Synthetic',{exact:true}).waitFor()
 assert.equal(await questionnaire.getByRole('button',{name:'Other',exact:true}).count(),0)
 await questionnaire.getByRole('button',{name:'Asked 4 questions'}).click()
 assert.equal(await questionnaire.getByText('Example Clinic Synthetic',{exact:true}).count(),0)
 await questionnaire.getByRole('button',{name:'Asked 4 questions'}).click()
 await questionnaire.getByText('Example Clinic Synthetic',{exact:true}).waitFor()
 await card.click();await dialog.waitFor()
 assert.equal(await dialog.locator('[data-plan-section=choices] dd').count(),4)
 await dialog.getByText('Example Clinic Synthetic',{exact:true}).waitFor()
 await dialog.getByText('No unanswered required fields in this advisory response.',{exact:true}).waitFor()
 if(process.env.SCREENSHOT_DIR){await mkdir(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.SCREENSHOT_DIR+'/implementation-plan-'+width+'.png'})}
 assert.equal(await dialog.getByRole('button',{name:/approve|proceed/i}).count(),0)
 const count=calls.length
 assert(!JSON.stringify(calls).includes('Example Clinic Synthetic'))
 await dialog.getByRole('button',{name:'Back to chat',exact:true}).click()
 await page.reload();await page.locator('[data-dependency-state=plan-ready]').waitFor()
 await card.click();await dialog.getByText('Example Clinic Synthetic',{exact:true}).waitFor();await close()
 assert.equal(calls.length,count)
 await page.getByRole('button',{name:'Open editor',exact:true}).click()
 await page.waitForURL('**/builder?project=*')
 if(width<1024){const dock=page.getByRole('button',{name:'Open chat',exact:true});if(await dock.isVisible())await dock.click()}
 await card.click();await dialog.waitFor()
 await dialog.getByText('Example Clinic Synthetic',{exact:true}).waitFor()
 await dialog.getByRole('button',{name:'Back to chat',exact:true}).click()
 assert.equal(calls.length,count);assert.equal(await page.locator('iframe').count(),0)
 assert.equal(errors.length,0,JSON.stringify(errors))
 console.log('PASS actual planner, pending/ready artifact card, real submitted questionnaire, Escape/focus, reload, no duplicate request or raw answer transmission, existing editor handoff:',width)
 await context.close()
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
