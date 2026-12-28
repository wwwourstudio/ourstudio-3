const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const packaged = process.env.CHROMIUM_MODULE ? (await import(process.env.CHROMIUM_MODULE)).default : null
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve,extname } from 'node:path'
const server=createServer(async(req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname
 const file=p==='/'||p==='/builder' ? 'dist/index.html' : 'dist'+p
 try{const b=await readFile(resolve(file)); res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'})[extname(file)]||'application/octet-stream');res.end(b)}
 catch{res.statusCode=404;res.end('Not found')}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,...(packaged ? {executablePath:await packaged.executablePath(),args:packaged.args} : process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {})})
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const page=await context.newPage()
 const calls=[]; const errors=[]; const outbound=[]
 page.on('pageerror',e=>errors.push(e.message))
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url())
  if(url.origin!==base){outbound.push(url.hostname);return route.abort()}
  if(url.pathname==='/api/ai/plan'){
    const body=route.request().postDataJSON(); calls.push(body)
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({stage:'clarify',reply:'What is the name of your bakery?',questions:[{question:'Business name?',options:['Enter custom','You decide']}]})})
  }
  if(url.pathname.startsWith('/api/')) return route.fulfill({status:503,body:JSON.stringify({error:'Mock unavailable'})})
  return route.continue()
 })
 await page.goto(base+'/')
 const input=page.getByRole('textbox',{name:'What would you like to build?'})
 await input.waitFor({timeout:15000})
 assert.equal(await page.locator('header').count(),0)
 assert.equal(await page.locator('aside').count(),0)
 assert.equal(await page.locator('canvas').count(),1)
 assert.equal(await page.getByRole('button',{name:'Send prompt'}).isDisabled(),true)
 await input.fill('   ')
 assert.equal(await page.getByRole('button',{name:'Send prompt'}).isDisabled(),true)
 await input.fill('A neighborhood bakery website')
 await input.press('Enter')
 await page.waitForURL('**/builder?project=*')
 await page.getByText('What is the name of your bakery?',{exact:true}).waitFor({timeout:15000})
 assert.equal(calls.length,1)
 assert.equal(calls[0].prompt,'A neighborhood bakery website')
 assert.equal(calls[0].intent,'new-site')
 assert.equal(calls[0].phase,'auto')
 assert.equal(calls[0].site.buildPhase,'awaiting-clarification')
 assert.equal(calls[0].site.title,'')
 assert.equal(calls[0].site.journeys.length,0)
 assert.equal(calls[0].site.pricing.length,0)
 assert(!JSON.stringify(calls[0]).toLowerCase().includes('northline'))
 assert.equal(await page.locator('iframe').count(),0)
 const builderUrl=page.url()
 assert.equal(await page.getByText('Your website will appear here',{exact:true}).isVisible(),true)
 await page.goBack()
 await input.waitFor()
 assert.equal(await page.locator('header').count(),0)
 await page.goForward()
 await page.getByText('What is the name of your bakery?',{exact:true}).waitFor()
 assert.equal(page.url(),builderUrl)
 assert.equal(calls.length,1)
 await page.reload()
 await page.getByText('What is the name of your bakery?',{exact:true}).waitFor()
 assert.equal(calls.length,1)
 assert.equal(await page.locator('iframe').count(),0)
 assert.equal(await page.getByText('A neighborhood bakery website',{exact:true}).isVisible(),true)
 await page.getByRole('button',{name:'OurStudio home'}).click()
 await input.waitFor()
 await page.getByRole('textbox',{name:'What would you like to build?'}).focus();await page.getByRole('button',{name:'Choose site'}).click();await page.getByRole('button',{name:/^Open .* in editor$/}).click()
 await page.getByText('What is the name of your bakery?',{exact:true}).waitFor()
 assert.equal(calls.length,1)
 await page.setViewportSize({width:390,height:844})
 await page.getByRole('button',{name:'OurStudio home'}).click()
 await input.waitFor()
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
 assert.equal(await input.isVisible(),true)
 assert.equal(errors.length,0,JSON.stringify(errors))
 console.log('PASS homepage, trimmed empty input, one planner request, blank site payload, no sample facts, no fake preview, back, forward, refresh, resume, mobile, zero page exceptions. Outbound blocked:',new Set(outbound).size)
}finally{if(browser)await browser.close();server.close()}
