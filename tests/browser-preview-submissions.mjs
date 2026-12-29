import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {documentFor,original,assets} from '../src/builderData.ts'
import {attachModuleToSite,createDefaultModule} from '../src/modules.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const types=['newsletter','blog','services','booking','store']
let site=structuredClone(original)
for(const type of types)site=attachModuleToSite(site,createDefaultModule(type))
const htmls=new Map(types.map(type=>{
 const mod=site.modules.find(m=>m.type===type),page=site.pages.find(p=>p.moduleId===mod.id)
 return ['/'+type,documentFor({...site,activePageId:page.id},assets.map(a=>'/'+a.replace(/^\//,'')),{editMode:false})]
}))
const server=createServer((req,res)=>{
 const html=htmls.get(new URL(req.url,'http://localhost').pathname)
 if(!html){res.statusCode=404;return res.end()}
 res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html)
})
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:width===1440?900:720},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],calls=[]
  page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',route=>{const req=route.request(),url=new URL(req.url());calls.push([req.method(),url.origin,url.pathname]);return url.origin===origin?route.continue():route.abort()})
  const verify=(start)=>{assert.deepEqual(calls.slice(start),[],'Submitting preview must not request any endpoint, asset or navigation');assert.equal(calls.filter(c=>c[0]!=='GET').length,0)}
  const bounds=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  const storage=()=>page.evaluate(()=>({local:JSON.stringify(localStorage),session:JSON.stringify(sessionStorage)}))
  for(const type of ['newsletter','blog']){
   await page.goto(origin+'/'+type);await page.waitForLoadState('networkidle')
   const form=page.locator('[data-mod-subscribe]'),email=form.getByRole('textbox',{name:'Email address'}),feedback=form.getByRole('status')
   assert((await feedback.innerText()).includes('use test details'));const initial=await feedback.innerText(),before=await storage(),start=calls.length
   await email.fill('not-an-email');await form.locator('button[type=submit]').click();assert.equal(await feedback.innerText(),initial);assert.equal(await email.inputValue(),'not-an-email')
   await email.fill('synthetic@example.invalid');await form.locator('button[type=submit]').click()
   await feedback.getByText('Preview only — no subscription was made and no email was sent.',{exact:true}).waitFor()
   assert.equal(await email.inputValue(),'');assert.equal(page.url(),origin+'/'+type);assert.deepEqual(await storage(),before);verify(start);await bounds()
  }
  await page.goto(origin+'/services');await page.waitForLoadState('networkidle')
  const intake=page.locator('[data-intake-form]'),status=intake.getByRole('status'),initial=await status.innerText(),before=await storage(),start=calls.length
  assert(initial.includes('use test details'));await intake.getByRole('button',{name:'Send inquiry'}).click();assert.equal(await status.innerText(),initial)
  await intake.getByRole('textbox',{name:'Full name'}).fill('Synthetic person');await intake.getByRole('textbox',{name:'Work email'}).fill('not-an-email');await intake.getByRole('textbox',{name:'Matter summary'}).fill('Local test only')
  await intake.getByRole('button',{name:'Send inquiry'}).click();assert.equal(await status.innerText(),initial)
  await intake.getByRole('textbox',{name:'Work email'}).fill('synthetic@example.invalid');await intake.getByRole('button',{name:'Send inquiry'}).click()
  await status.getByText('Preview only — no inquiry was submitted and no email was sent.',{exact:true}).waitFor();assert.equal(await intake.getByRole('textbox',{name:'Full name'}).inputValue(),'');assert.deepEqual(await storage(),before);assert.equal(page.url(),origin+'/services');verify(start);await bounds()
  // Existing checkout and reservation must remain preview-only.
  await page.goto(origin+'/booking');await page.waitForLoadState('networkidle');const book=page.locator('[data-book-form]'),bookStart=calls.length
  await book.locator('[data-book-date]').fill('2030-01-15');await book.locator('[data-book-name]').fill('Synthetic person');await book.locator('[data-book-email]').fill('synthetic@example.invalid');await book.getByRole('button',{name:'Preview reservation'}).click()
  await book.getByText(/Preview only — no reservation was made/).waitFor();verify(bookStart);await bounds()
  await page.goto(origin+'/store');await page.waitForLoadState('networkidle');const storeStart=calls.length
  await page.locator('[data-store-add]:not(:disabled)').first().click();await page.getByRole('button',{name:'Preview checkout'}).click();await page.getByText(/No order or payment was made/).waitFor();verify(storeStart)
  await bounds();assert.deepEqual(errors,[]);await context.close()
  console.log('PASS actual generated newsletter, blog dispatches, intake invalid/valid, booking and checkout honest preview only; no submission network or storage changes',width)
 }
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
