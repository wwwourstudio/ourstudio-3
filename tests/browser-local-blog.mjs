import assert from 'node:assert/strict'
import express from 'express'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production';delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
const listen=express.application.listen;let server,resolveReady
const ready=new Promise(r=>resolveReady=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();resolveReady()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const page=await context.newPage(),calls=[],errors=[],outbound=[]
 page.on('pageerror',e=>errors.push(e.message))
 await context.route('**/*',async route=>{const req=route.request(),url=new URL(req.url());if(url.origin!==base){outbound.push(url.hostname);return route.abort()}if(url.pathname.startsWith('/api/'))calls.push({path:url.pathname,method:req.method(),body:req.postData()});return route.continue()})
 const home=page.getByRole('textbox',{name:'What would you like to build?'})
 const chat=page.getByRole('complementary',{name:'Studio chat'})
 await page.goto(base)
 await home.fill('Build a blog called Field Notes')
 await home.press('Enter')
 const frame=page.frameLocator('iframe[title$="website preview"]')
 await frame.getByRole('heading',{name:'Field Notes'}).waitFor()
 assert.equal(await frame.locator('form, img').count(),0)
 await chat.getByText('Blog posts · 0').click()
 await chat.getByLabel('Article title').fill('First essay')
 await chat.getByLabel('Article body').fill('A walk by the sea.')
 await chat.getByRole('button',{name:'Save to draft'}).click()
 await frame.getByText('First essay',{exact:true}).waitFor()
 await page.reload()
 await frame.getByRole('button',{name:/Read article/}).click()
 assert.equal(await frame.locator('[data-blog-drawer-body]').textContent(),'A walk by the sea.')
 await frame.getByRole('button',{name:'Close',exact:true}).click()
 await frame.getByRole('searchbox').fill('no matches')
 assert.equal(await frame.locator('.os-blog-card:visible').count(),0)
 assert.equal(calls.filter(c=>c.method==='POST').length,0)
 assert.deepEqual(errors,[])
 console.log('PASS blog prompt, editable draft, reload, reader, search, no generation POST')
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r))}
