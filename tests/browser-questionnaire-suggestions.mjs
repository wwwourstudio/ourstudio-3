import assert from 'node:assert/strict'
import express from 'express'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen;let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
let browser
try {
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'})
  const page=await context.newPage(),calls=[],errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',async route=>{const req=route.request(),url=new URL(req.url());if(url.origin!==base)return route.abort();if(url.pathname.startsWith('/api/'))calls.push({path:url.pathname,method:req.method(),body:req.postData()});return route.continue()})
  const home=page.getByRole('textbox',{name:'What would you like to build?'})
  const chat=page.getByRole('complementary',{name:'Studio chat'})
  const brief='Build a product catalog; Business name: Example Shop; Products: Shoes; Public email: shop@example.invalid'
  await page.goto(base);await home.fill(brief);await home.press('Enter')
  await chat.getByRole('button',{name:'Product catalog website',exact:true}).last().waitFor()
  const field=()=>chat.getByPlaceholder('Write your own answer…').last()
  assert.ok(await field().isVisible())
  await chat.getByRole('button',{name:'Product catalog website',exact:true}).last().click()
  await chat.getByRole('button',{name:'Generate Plan',exact:true}).last().click()
  const id=chat.getByRole('button',{name:'Example Shop From your brief'})
  await id.waitFor()
  assert.equal(await id.getAttribute('aria-pressed'),'false')
  assert.equal(await field().inputValue(),'')
  assert.equal(await id.evaluate(el=>!!(el.compareDocumentPosition(document.querySelector('textarea[aria-label="Your answer"], input[aria-label="Your answer"]'))&Node.DOCUMENT_POSITION_FOLLOWING)),true)
  await field().fill('unknown');await field().press('Enter')
  await chat.getByRole('alert').filter({hasText:'unknown answer'}).waitFor()
  assert.equal(await id.getAttribute('aria-pressed'),'false')
  await id.focus();await id.press('Enter')
  const offer=chat.getByRole('button',{name:'Shoes From your brief'})
  await offer.waitFor()
  await chat.getByRole('button',{name:'Back',exact:true}).last().click()
  await id.waitFor();assert.equal(await id.getAttribute('aria-pressed'),'true')
  await id.click();await offer.waitFor();await offer.click()
  await chat.getByRole('button',{name:'shop@example.invalid From your brief'}).click()
  await chat.getByRole('button',{name:/Minimal black and white/}).waitFor()
  await field().fill('unqualified palette');await field().press('Enter')
  await chat.getByRole('alert').filter({hasText:'supported options'}).waitFor()
  await chat.getByRole('button',{name:/Minimal black and white/}).click()
  await chat.getByRole('button',{name:'Generate Plan',exact:true}).last().click()
  await chat.locator('[data-dependency-state=plan-ready]').last().waitFor()
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  assert.equal(errors.length,0,JSON.stringify(errors))
  assert(!JSON.stringify(calls).includes('Example Shop'));assert(!JSON.stringify(calls).includes('shop@example.invalid'))
  assert(calls.every(c=>['/api/ai/status','/api/ai/plan'].includes(c.path)))
  await context.close()
  console.log('PASS typed grounded suggestions / custom last / keyboard / invalid-answer block / back / actual advisory planner / privacy at '+width)
 }
} finally {await browser?.close(); await new Promise(r=>server.close(r))}
