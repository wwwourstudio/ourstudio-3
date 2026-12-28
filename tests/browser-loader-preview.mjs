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
 const calls=[]; const errors=[]; let withheld=false
 page.on('pageerror',e=>errors.push(e.message))
 const variant=(title,heroTitle,swatch)=>({title,summary:'Bakery layout',swatch,heroKicker:'Fresh bread',heroTitle,heroSubtitle:'Bread and pastries baked daily.',heroCta:'View menu',headerCta:'View menu',footerTagline:'Neighborhood bakery',bodyBg:'#121212',headerBg:'#121212',heroBg:'#121212'})
 await context.route('**/*',async route=>{
   const url=new URL(route.request().url())
   if(url.origin!==base) return route.abort()
   if(url.pathname.startsWith('/assets/App-')&&url.pathname.endsWith('.js')&&!withheld){
     withheld=true; await new Promise(resolve=>setTimeout(resolve,1200)); return route.continue()
   }
   if(url.pathname==='/api/ai/plan'){
      const body=route.request().postDataJSON(); calls.push(body)
      const response=body.phase==='auto'
      ? {stage:'plan-review',reply:'Ready for review',planReview:{title:'Bakery website plan',summary:'Build a bakery homepage.',scopeItems:[{label:'Home',detail:'Bakery homepage'}],plannedSteps:['Generate layout','Verify draft']}}
      : {stage:'homepage-ab',reply:'Bakery homepage drafted',brandName:'Juniper Bakery',archetype:'services',variantA:variant('Warm','Juniper Bakery','#eac8ac'),variantB:variant('Modern','Visit Juniper Bakery','#a4e0d2')}
      return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(response)})
   }
   if(url.pathname.startsWith('/api/'))return route.fulfill({status:503,body:'{"error":"Mock unavailable"}'})
   return route.continue()
 })
 await page.goto(base+'/',{waitUntil:'domcontentloaded'})
 await page.getByRole('status',{name:'Loading OurStudio'}).waitFor({timeout:5000})
 assert.equal(await page.getByRole('status',{name:'Loading OurStudio'}).locator('svg').count(),1)
 assert.equal(await page.getByRole('status',{name:'Loading OurStudio'}).locator('canvas').count(),1)
 const input=page.getByRole('textbox',{name:'What would you like to build?'})
 await input.waitFor()
 assert.equal(await page.getByRole('status',{name:'Loading OurStudio'}).count(),0)
 await input.fill('Build Juniper Bakery website; a neighborhood bakery with bread and pastries.')
 await input.press('Enter')
 await page.getByRole('button',{name:'Approve & Build'}).waitFor()
 assert.equal(calls.length,1)
 assert.equal(calls[0].phase,'auto')
 assert.equal(await page.locator('iframe').count(),0)
 await page.getByRole('button',{name:'Approve & Build'}).click()
 await page.getByText('Bakery homepage drafted',{exact:true}).waitFor({timeout:15000})
 assert.equal(calls.length,2)
 assert.equal(calls[1].phase,'build')
 assert(await page.locator('iframe').count()>0)
 await page.frameLocator('iframe[title$="website preview"]').getByRole('heading',{name:'Juniper Bakery',exact:true}).waitFor()
 assert.equal(await page.getByText('Your website will appear here',{exact:true}).count(),0)
 assert.equal(await page.getByRole('button',{name:'Edit',exact:true}).count(),1)
 assert.equal(errors.length,0,JSON.stringify(errors))
 console.log('PASS actual lazy SVG + particle loader, disappears when bundle ready; planner review before rendering, approve triggers exactly one build, compiled iframe visible, original Edit control preserved, zero page exceptions.')
}finally{if(browser)await browser.close();server.close()}
