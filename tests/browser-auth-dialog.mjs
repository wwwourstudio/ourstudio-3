const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const packaged = process.env.CHROMIUM_MODULE ? (await import(process.env.CHROMIUM_MODULE)).default : null
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve,extname } from 'node:path'
import { original } from '../src/builderData.ts'

// Hold all services local. No provider login or customer data is used.
const server=createServer(async(req,res)=>{
  const p=new URL(req.url,'http://localhost').pathname
  const file=p==='/'||p==='/builder' ? 'dist/index.html' : 'dist'+p
  try {
    const b=await readFile(resolve(file))
    res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'})[extname(file)]||'application/octet-stream')
    res.end(b)
  } catch {res.statusCode=404;res.end('Not found')}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port
let browser
try {
  browser=await chromium.launch({headless:true,...(packaged ? {executablePath:await packaged.executablePath(),args:packaged.args} : process.env.CHROMIUM_EXECUTABLE ? {executablePath:process.env.CHROMIUM_EXECUTABLE} : {})})
  const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  const attempts=[]; const errors=[]
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url())
    if(url.origin!==base){attempts.push(url.hostname);return route.abort()}
    if(url.pathname.startsWith('/api/'))return route.fulfill({status:503,body:'{"error":"Test: external integrations disabled"}'})
    return route.continue()
  })
  await context.addInitScript(site => {
    if (window !== window.top) return
    localStorage.setItem('ourstudio.guest.projects.v2', JSON.stringify([{id:'fixture-northline',name:'Northline',updatedAt:'fixture',versions:[{site,label:'Original website'}],current:0,messages:[]}]))
    localStorage.setItem('ourstudio.guest.activeProject.v2','fixture-northline')
  }, original)
  const page=await context.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(base+'/')
  await page.getByRole('textbox',{name:'What would you like to build?'}).waitFor()
  await page.getByRole('textbox',{name:'What would you like to build?'}).focus();await page.getByRole('button',{name:'Choose site'}).click();await page.getByRole('button',{name:'Continue editing'}).click()
  await page.waitForURL('**/builder?project=fixture-northline')
  const opener=page.getByRole('button',{name:'Sign in',exact:true})
  const dialog=page.getByRole('dialog',{name:'OurStudio account'})
  const close=dialog.getByRole('button',{name:'Close account dialog'})
  const email=dialog.locator('#auth-email')
  const password=dialog.locator('#auth-password')
  await opener.waitFor()
  const checkInside=async()=>assert(await dialog.evaluate(el=>el.contains(document.activeElement)))
  const cycle=async(key,count)=>{for(let i=0;i<count;i++){await page.keyboard.press(key);await checkInside()}}
  await opener.click()
  await dialog.waitFor()
  assert.equal(await page.locator('#root').evaluate(el=>el.inert),true)
  assert.equal(await dialog.evaluate(el=>el.parentElement===document.body),true)
  assert.equal(await email.evaluate(el=>document.activeElement===el),true)
  await cycle('Tab',25)
  await cycle('Shift+Tab',25)
  // Prove the actual underlying editor cannot receive programmatic focus.
  await page.evaluate(()=>document.querySelector('#root button[aria-label="Publish site"]').focus())
  await checkInside()
  await email.fill('fixture@example.test')
  await password.fill('synthetic-password')
  await page.keyboard.press('Escape')
  await dialog.waitFor({state:'hidden'})
  assert.equal(await page.locator('#root').evaluate(el=>el.inert),false)
  assert.equal(await opener.evaluate(el=>document.activeElement===el),true)
  await opener.click()
  await dialog.waitFor()
  assert.equal(await password.inputValue(),'')
  await dialog.getByRole('button',{name:'Create account',exact:true}).click()
  await dialog.locator('#auth-name').waitFor()
  await cycle('Tab',15)
  await cycle('Shift+Tab',15)
  await dialog.getByRole('button',{name:'Back to sign in'}).click()
  await email.waitFor()
  await cycle('Tab',8)
  await close.click()
  await dialog.waitFor({state:'hidden'})
  assert.equal(await opener.evaluate(el=>document.activeElement===el),true)
  // Small phone viewports: modal focus remains inside and focused controls scroll into view.
  for(const width of [390,320]){
    await page.setViewportSize({width,height:568})
    await opener.click()
    await dialog.waitFor()
    assert.equal(await page.locator('#root').evaluate(el=>el.inert),true)
    assert.equal(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth),true)
    await cycle('Tab',20)
    const visible=await dialog.evaluate(el=>{
      const r=document.activeElement.getBoundingClientRect()
      return el.contains(document.activeElement) && r.bottom>0 && r.top<window.innerHeight
    })
    assert(visible)
    await cycle('Shift+Tab',20)
    await page.keyboard.press('Escape')
    await dialog.waitFor({state:'hidden'})
    assert.equal(await page.locator('#root').evaluate(el=>el.inert),false)
    assert.equal(await opener.evaluate(el=>document.activeElement===el),true)
  }
  assert.deepEqual(errors,[])
  console.log('PASS desktop + 390px/320px mobile account dialog keyboard containment, inert editor, initial/return focus, signup navigation, close/reopen password reset, no page errors. All external requests blocked.')
} finally {if(browser) await browser.close();server.close()}
