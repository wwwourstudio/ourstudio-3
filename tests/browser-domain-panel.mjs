import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import express from 'express'
import {original} from '../src/builderData.ts'
import {createServer as createViteServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
process.env.NODE_ENV='production'
const listen=express.application.listen
let server,done;const ready=new Promise(r=>done=r)
express.application.listen=function(_p,_h,cb){server=listen.call(this,0,'127.0.0.1',()=>{cb?.();done()});return server}
await import('../server.ts');await ready;express.application.listen=listen
const base='http://127.0.0.1:'+server.address().port
const vite=await createViteServer({server:{host:'127.0.0.1',port:0,hmr:false}});await vite.listen()
const fixture='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})})
const screens=process.env.SCREENSHOT_DIR||'/tmp/os-domain-panel';await mkdir(screens,{recursive:true})
try{
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:width===1440?900:568},reducedMotion:'reduce'})
  const calls=[],errors=[]
  await context.route('**/*',async route=>{const url=new URL(route.request().url());if(url.origin!==base&&url.origin!==fixture)return route.abort();if(url.pathname.startsWith('/api/'))calls.push({path:url.pathname,method:route.request().method()});return route.continue()})
  await context.addInitScript(s=>{if(window===window.top){localStorage.setItem('ourstudio.onboarding-tour.v1',JSON.stringify({dismissed:true,completed:false,lastChapter:0}));localStorage.setItem('ourstudio.guest.projects.v2',JSON.stringify([{id:'qa-draft',name:'Northline',versions:[{site:s,label:'QA fixture'}],current:0,messages:[]}]));localStorage.setItem('ourstudio.guest.activeProject.v2','qa-draft')}},original)
  const page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message))
  await page.goto(base+'/builder?project=qa-draft');await page.frameLocator('iframe[title$="website preview"]').getByRole('heading',{level:1}).waitFor()
  const switcher=page.getByRole('button',{name:'Northline site switcher'});await switcher.click()
  const siteMenu=page.getByRole('region',{name:'Sites'});await siteMenu.getByRole('button',{name:'Rename active site'}).waitFor()
  await page.screenshot({path:screens+'/site-menu-gear-'+width+'.png'})
  await siteMenu.getByRole('button',{name:'Site connections',exact:true}).click()
  const siteConnections=page.getByRole('dialog',{name:'Site connections'});await siteConnections.waitFor()
  assert(await siteConnections.locator('details').first().evaluate(e=>e.open))
  await siteConnections.getByText('Hosting',{exact:true}).waitFor();await siteConnections.getByText('GitHub',{exact:true}).waitFor();await siteConnections.getByText('Database',{exact:true}).waitFor()
  assert.equal(await page.getByRole('dialog',{name:'OurStudio account'}).count(),0)
  await page.screenshot({path:screens+'/site-connections-'+width+'.png'})
  await page.keyboard.press('Escape');await siteConnections.waitFor({state:'hidden'})
  assert(await switcher.evaluate(e=>document.activeElement===e))
  await page.getByRole('button',{name:'Publish site'}).click()
  const publish=page.getByRole('dialog',{name:'Publish site'});await publish.waitFor()
  const panel=publish.getByRole('group',{name:'Domain'});assert.equal(await panel.getByRole('textbox',{name:/Enter your domain/}).count(),1)
  assert.equal(await panel.getByRole('combobox').count(),0)
  const rect=await publish.boundingBox();assert(Math.abs(rect.x+rect.width-width)<=1);assert.equal(rect.y,0);assert.equal(rect.height,width===1440?900:568)
  await page.screenshot({path:screens+'/production-platform-'+width+'.png'})
  await panel.getByRole('textbox',{name:/Enter your domain/}).fill('example.com')
  assert(!await panel.getByRole('button',{name:'Connect',exact:true}).isDisabled())
  await panel.getByRole('button',{name:'Connect',exact:true}).click()
  assert(await panel.getByRole('link',{name:'Open your Firebase console'}).isVisible())
  assert(await panel.getByText(/Connect an existing domain manually/).isVisible())
  assert(await publish.getByRole('button',{name:'Sign in to publish link'}).isVisible())
  assert(await publish.evaluate(e=>e.scrollWidth<=e.clientWidth+1));assert(!calls.some(c=>c.method==='POST'||c.path.includes('domain')))
  await page.screenshot({path:screens+'/production-search-'+width+'.png'})
  assert(!await publish.getByRole('button',{name:'Download',exact:true}).isVisible());await publish.getByText('Connections & checks',{exact:true}).click()
  const download=page.waitForEvent('download');await publish.getByRole('button',{name:'Download',exact:true}).click();assert((await download).suggestedFilename().endsWith('.html'))
  for(let i=0;i<8;i++){await page.keyboard.press('Tab');assert(await publish.evaluate(e=>e.contains(document.activeElement)))}
  await page.keyboard.press('Escape');await publish.waitFor({state:'hidden'})
  assert(await page.getByRole('button',{name:'Publish site'}).evaluate(e=>document.activeElement===e))
  await page.getByRole('button',{name:'Publish site'}).click();await publish.getByRole('button',{name:'Sign in to publish link'}).click()
  const account=page.getByRole('dialog',{name:'OurStudio account'});await account.waitFor();assert.equal(await publish.count(),0);await page.keyboard.press('Escape');await account.waitFor({state:'hidden'})
  await page.goto(fixture+'/tests/domain-panel-fixture.html');const demo=page.getByRole('group',{name:'Domain'});await demo.waitFor()
  await demo.getByRole('textbox',{name:/Enter your domain/}).fill('example.com');await demo.getByRole('button',{name:'Search',exact:true}).click()
  assert(await demo.getByText('USD 11.00 (test estimate)',{exact:true}).isVisible());assert.equal(await demo.getByRole('button',{name:'Confirm registration'}).count(),0)
  await demo.getByRole('button',{name:'Review final price'}).click()
  assert(await demo.getByText('USD 12.00 (test)',{exact:true}).isVisible());assert(await demo.getByText('USD 15.00 (test)',{exact:true}).isVisible())
  assert(await demo.getByRole('button',{name:'Confirm registration'}).isDisabled());await demo.getByRole('checkbox',{name:/I approve/}).check()
  await demo.getByRole('textbox',{name:/Enter your domain/}).fill('example.org');assert.equal(await demo.getByRole('button',{name:'Confirm registration'}).count(),0)
  await demo.getByRole('textbox',{name:/Enter your domain/}).fill('example.com');await demo.getByRole('button',{name:'Search',exact:true}).click();await demo.getByRole('button',{name:'Review final price'}).click();assert(await demo.getByRole('button',{name:'Confirm registration'}).isDisabled());await demo.getByRole('checkbox',{name:/I approve/}).check()
  await page.screenshot({path:screens+'/fixture-quote-'+width+'.png'})
  await demo.getByRole('button',{name:'Confirm registration'}).click();assert.equal(await page.getByLabel('Synthetic registration count').innerText(),'1')
  for(const status of ['Waiting for ownership verification','Waiting for DNS to update','Securing your domain','Checking the live site','Domain and SSL verified']){
   await demo.getByRole('button',{name:'Check status'}).click();await demo.getByRole('status').getByText(new RegExp(status)).waitFor()
  }
  assert(await demo.getByRole('link',{name:'View verified domain'}).isVisible())
  await demo.getByRole('button',{name:'Use platform link'}).click()
  const searchDomain=async name=>{await demo.getByRole('textbox',{name:/Enter your domain/}).fill(name);await demo.getByRole('button',{name:'Search',exact:true}).click()}
  await searchDomain('example.org');assert(await demo.getByText(/Availability could not be verified/).isVisible());assert.equal(await demo.getByRole('button',{name:'Confirm registration'}).count(),0)
  await searchDomain('example.net');assert(await demo.getByText(/Is it yours/).isVisible());await demo.getByRole('button',{name:'No, find another'}).click();assert.equal(await page.getByLabel('Synthetic discovery count').innerText(),'0')
  await searchDomain('example.net');await demo.getByRole('button',{name:'Yes, I own it'}).click()
  assert.equal(await page.getByLabel('Synthetic discovery count').innerText(),'1');assert.equal(await page.getByLabel('Synthetic connection count').innerText(),'0')
  assert(await demo.getByText('Synthetic Registrar',{exact:true}).isVisible());assert(await demo.getByText('Synthetic DNS',{exact:true}).isVisible())
  await demo.getByRole('button',{name:'Transfer registration (optional)'}).click();assert(await demo.getByText(/Transfer checkout is not connected/).isVisible())
  await demo.getByRole('button',{name:'Show DNS instructions'}).click();assert.equal(await page.getByLabel('Synthetic connection count').innerText(),'1')
  assert.equal(await demo.getByRole('textbox',{name:/CNAME record value/}).inputValue(),'staging.example.net');await demo.getByRole('button',{name:'Copy CNAME record'}).click();await Promise.race([demo.getByText('Copied',{exact:true}).waitFor(),demo.getByText('Select the DNS value and copy it manually.',{exact:true}).waitFor()])
  await page.screenshot({path:screens+'/fixture-dns-'+width+'.png'})
  await demo.getByRole('button',{name:'Use platform link'}).click();await searchDomain('example.net');await demo.getByRole('button',{name:'Yes, I own it'}).click();await demo.getByRole('button',{name:'Sign in and approve connection'}).click();assert(await demo.getByText(/Waiting for ownership verification/).isVisible());assert.equal(await page.getByLabel('Synthetic connection count').innerText(),'2')
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[])
  console.log('PASS actual production unavailable and local fixture domain flows',width)
  await context.close()
 }
}finally{await browser.close();await vite.close();await new Promise(r=>server.close(r))}
