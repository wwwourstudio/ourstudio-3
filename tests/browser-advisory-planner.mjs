const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
import assert from 'node:assert/strict'
import express from 'express'
process.env.NODE_ENV='production'
delete process.env.OURSTUDIO_AXIOM_PLAN_ONLY
// Actual production entry; private test bind only, no fake planner or external API.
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
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
 const page=await context.newPage(),calls=[],errors=[],blocked=[]
 page.on('pageerror',e=>errors.push(e.message))
 await context.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url())
  if(url.origin!==base){blocked.push(url.hostname);return route.abort()}
  if(url.pathname.startsWith('/api/'))calls.push({path:url.pathname,method:req.method(),body:req.postData()})
  return route.continue()
 })
 const home=page.getByRole('textbox',{name:'What would you like to build?'})
 const question=(phrase)=>page.getByText(phrase,{exact:true}).last()
 const custom=async (value)=>{
   await page.getByRole('button',{name:'Other',exact:true}).last().click()
   const text=page.getByPlaceholder('Write your own answer…').last()
   await text.fill(value);await text.press('Enter')
 }
 await page.goto(base)
 await home.fill('I want to build a website for a doctor')
 await home.press('Enter');await page.waitForURL('**/builder?project=*')
 await question('Doctor or clinic website: What is the exact public business or practice name?').waitFor({timeout:15000})
 assert.equal(await page.locator('iframe').count(),0)
 await custom('Example Clinic Synthetic')
 await question('Doctor or clinic website: What services may the public website describe? No patient details.').waitFor()
 await custom('Synthetic general wellness services')
 await question('Doctor or clinic website: What public contact method should the site display? No private records.').waitFor()
 await page.getByRole('button',{name:'Skip',exact:true}).last().click()
 await question('Doctor or clinic website: What visual brand or style should the site use?').waitFor()
 await page.getByRole('button',{name:/You decide the creative direction/}).last().click()
 await page.getByRole('button',{name:'Generate Plan',exact:true}).last().click()
 // The skipped required leaf must be asked again; previously answered inputs remain carried, not guessed.
 await question('Doctor or clinic website: What public contact method should the site display? No private records.').waitFor({timeout:15000})
 await custom('Synthetic public contact page')
 await page.getByRole('button',{name:'Generate Plan',exact:true}).last().click()
 await page.getByText(/Advisory doctor\/clinic website plan is ready/).last().waitFor({timeout:15000})
 assert.equal(await page.getByRole('button',{name:'Approve & Build'}).count(),0)
 assert.equal(await page.locator('iframe').count(),0)
 assert.equal(await page.getByText('Your website will appear here',{exact:true}).isVisible(),true)
 const project=await page.evaluate(()=>{const all=JSON.parse(localStorage.getItem('ourstudio.projects.v1'));return all.find(p=>p.id===new URLSearchParams(location.search).get('project'))})
 assert.equal(project.versions.length,1);assert.equal(project.versions[0].site.title,'');assert.equal(project.versions[0].site.buildPhase,'awaiting-clarification')
 const posts=calls.filter(c=>c.path==='/api/ai/plan'&&c.method==='POST')
 assert.equal(posts.length,3);assert.equal(JSON.parse(posts[2].body).answers.length,4)
 for(const p of posts){assert(!p.body.includes('Example Clinic Synthetic'));assert(!p.body.includes('Synthetic general wellness services'));assert(!p.body.includes('Synthetic public contact page'));assert(!p.body.includes('I want to build'));assert(!p.body.includes('"site"'))}
 assert(calls.every(c=>['/api/ai/status','/api/ai/plan'].includes(c.path)))
 assert.equal(errors.length,0,JSON.stringify(errors))
 console.log('PASS actual doctor prompt → four questions → skipped required contact reasked → prior answers carried → advisory complete; no iframe or build, no raw prompt/answers/site transmitted, no page exceptions; external origins blocked:',new Set(blocked).size)
 // Another unfamiliar task gets explicit category question, not fabricated diagnosis.
 await page.getByRole('button',{name:'OurStudio home'}).click();await home.waitFor()
 await home.fill('I want a website with a mysterious new capability');await home.press('Enter')
 await question('What kind of website would you like to plan?').waitFor({timeout:15000})
 await page.getByRole('button',{name:/Doctor or clinic website/}).last().click()
 await page.getByRole('button',{name:'Generate Plan',exact:true}).last().click()
 await question('Doctor or clinic website: What is the exact public business or practice name?').waitFor({timeout:15000})
 assert.equal(await page.locator('iframe').count(),0)
 console.log('PASS unfamiliar prompt → explicit category choice → doctor questionnaire; no preview fabrication.')
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
