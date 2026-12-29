import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {createServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},configFile:false,plugins:[(await import('@vitejs/plugin-react')).default(),(await import('@tailwindcss/vite')).default()]})
await vite.listen();const origin='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']})
const out=[];const screens=process.env.SCREENSHOT_DIR;if(screens)await mkdir(screens,{recursive:true})
try{for(const [width,height] of [[1440,900],[390,720],[320,568],[844,390],[568,320]]){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await context.newPage(),errors=[],posts=[]
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>{if(new URL(r.request().url()).origin!==origin)return r.abort();if(r.request().method()==='POST')posts.push(r.request().url());return r.continue()})
 await page.goto(origin+'/tests/account-pages-fixture.html');const trigger=page.getByRole('button',{name:'Account menu'});await trigger.click();await page.getByRole('menuitem',{name:'Profile',exact:true}).click()
 const dialog=page.getByRole('dialog',{name:'OurStudio account'}),panel=dialog.locator('[data-managed-account-shell="true"]'),header=dialog.locator('[data-account-header]'),scroll=dialog.locator('[data-account-scroll-panel]')
 await panel.waitFor();await page.waitForFunction(()=>document.querySelector('[aria-label="OurStudio account"]')?.dataset.studioRouteScene==='settled')
 const tabs=dialog.getByRole('tablist',{name:'Account pages'}),rects=[]
 for(const label of ['Profile','My sites','Verify','Security']){
  await tabs.getByRole('tab',{name:label,exact:true}).click();await page.waitForTimeout(80)
  const p=await panel.boundingBox(),h=await header.boundingBox(),sc=await scroll.boundingBox(),metrics=await scroll.evaluate(e=>({clientHeight:e.clientHeight,scrollHeight:e.scrollHeight,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth}))
  assert(p&&h&&sc&&p.width<=width&&p.height<=height&&p.x>=0&&p.y>=0&&sc.height>0);assert(metrics.scrollWidth<=metrics.clientWidth+1)
  rects.push({label,p,h,sc,metrics});assert.equal(await dialog.getByRole('tabpanel').count(),1)
  if(screens)await page.screenshot({path:screens+'/managed-'+label.toLowerCase().replace(' ','-')+'-'+width+'x'+height+'.png'})
 }
 for(const k of ['width','height','x','y']){assert(rects.every(r=>Math.abs(r.p[k]-rects[0].p[k])<1),JSON.stringify(rects));assert(rects.every(r=>Math.abs(r.h[k]-rects[0].h[k])<1),JSON.stringify(rects))}
 const pwd=dialog.locator('#acct-new-password');assert.equal(await pwd.isVisible(),false);await dialog.getByText('Change password',{exact:true}).first().click();assert.equal(await pwd.isVisible(),true);assert.equal(await pwd.getAttribute('autocomplete'),'new-password');await pwd.fill('synthetic-secret-only');await dialog.getByRole('tab',{name:'Profile'}).click();assert.equal(await dialog.locator('#acct-display-name').isVisible(),false);await dialog.getByText('Edit display name',{exact:true}).click();assert.equal(await dialog.locator('#acct-display-name').inputValue(),'Fixture Owner');assert.equal(await dialog.locator('#acct-display-name').getAttribute('autocomplete'),'name');await dialog.locator('#acct-display-name').fill('Unsaved synthetic name');await tabs.getByRole('tab',{name:'Security'}).click();await dialog.getByText('Change password',{exact:true}).first().click();assert.equal(await pwd.inputValue(),'')
 await dialog.getByText(/does not delete cloud projects/).waitFor();await dialog.getByRole('button',{name:'Delete sign-in',exact:true}).click();await dialog.getByRole('button',{name:'Confirm sign-in deletion'}).waitFor();await dialog.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await dialog.getByRole('button',{name:'Confirm sign-in deletion'}).count(),0)
 const after=await panel.boundingBox();assert(Math.abs(after.height-rects[0].p.height)<1);await scroll.evaluate(e=>e.scrollTop=e.scrollHeight);const headerAfter=await header.boundingBox();assert(Math.abs(headerAfter.y-rects[0].h.y)<1)
 // Account switch fixture is synthetic; no SDK or real account is authenticated.
 await page.locator('[data-fixture-account-controls] button').filter({hasText:'Switch synthetic owner'}).evaluate(e=>e.click());await dialog.getByText('Fixture Other Owner',{exact:true}).first().waitFor();assert.equal(await dialog.getByText('Fixture Owner',{exact:true}).count(),0)
 await page.locator('[data-fixture-account-controls] button').filter({hasText:'Synthetic cloud error'}).evaluate(e=>e.click());await dialog.getByText('Sync error',{exact:true}).waitFor()
 await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert(await trigger.evaluate(e=>e===document.activeElement))
 await page.goto(origin+'/tests/account-pages-fixture.html?sites');const working=page.locator('details').filter({hasText:'Working project'});await working.waitFor();assert.equal(await page.getByRole('button',{name:/Working project/}).count(),1);await working.locator('summary').click();assert.equal(await page.getByRole('button',{name:/Working project/}).count(),0);await working.locator('summary').click();await page.getByRole('button',{name:'Error fixture'}).click();await page.getByText('Published releases could not be confirmed.').waitFor();await page.getByRole('button',{name:'Retry'}).click();await page.getByRole('link',{name:/Published example/}).waitFor();if(screens)await page.screenshot({path:screens+'/synthetic-sites-content-'+width+'x'+height+'.png'})
 await page.goto(origin+'/tests/account-pages-fixture.html?sites&many');const siteContent=page.locator('[data-synthetic-sites-content]');await siteContent.waitFor();assert.equal(await siteContent.locator('details').count(),2);assert.equal(await siteContent.locator('details').first().getByRole('button').count(),12);assert.equal(await siteContent.getByRole('link').count(),12);const siteMetrics=await siteContent.evaluate(e=>({scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight}));assert(siteMetrics.scrollWidth<=siteMetrics.clientWidth+1&&siteMetrics.scrollHeight>siteMetrics.clientHeight);await siteContent.getByRole('link').last().focus();assert(await siteContent.evaluate(e=>e.scrollTop>0));await siteContent.evaluate(e=>e.scrollTop=0);if(screens)await siteContent.screenshot({path:screens+'/synthetic-many-sites-content-'+width+'x'+height+'.png'})
 assert.deepEqual(errors,[]);assert.deepEqual(posts,[]);out.push({width,height,rects,disclosure:true,ownerSwitch:true,syntheticSiteList:siteMetrics,errors,posts});console.log('PASS unified account shell',width,height,rects[0].p,rects[3].metrics)
 await context.close()
}}finally{await browser.close();await vite.close()}
if(screens)await writeFile(screens+'/managed-account-receipt.json',JSON.stringify(out,null,2))
