import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {createServer as createViteServer} from 'vite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const vite=await createViteServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await vite.listen()
const base='http://127.0.0.1:'+vite.httpServer.address().port
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
const screens=process.env.SCREENSHOT_DIR||'/tmp/os-map-card-polish';await mkdir(screens,{recursive:true})
try{
 for(const [width,height] of [[1440,900],[390,844],[320,568],[844,390],[568,320]]){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[],posts=[]
  page.on('pageerror',e=>errors.push(e.message))
  await ctx.route('**/*',r=>{if(new URL(r.request().url()).origin!==base)return r.abort();if(r.request().method()==='POST')posts.push(r.request().url());return r.continue()})
  await page.goto(base+'/tests/dependency-map-card-fixture.html')
  const map=page.locator('[data-dependency-map]'),aside=map.getByRole('complementary',{name:'Dependency details'})
  const card=map.locator('[data-dep-card="leaf-account-session"]')
  await card.waitFor();await aside.waitFor()
  const trace=map.locator('[data-map-trace-disclosure]'),traceSummary=trace.locator(':scope > summary')
  assert.equal(await trace.evaluate(e=>e.open),false)
  await traceSummary.focus();await page.keyboard.press('Enter');assert.equal(await trace.evaluate(e=>e.open),true)
  await traceSummary.press('Enter');assert.equal(await trace.evaluate(e=>e.open),false)
  assert.match(await map.locator('.os-map-toolbar').innerText(),/\d+ warning/)
  if(height<=429){
    const main=await map.locator('.os-map-main').boundingBox(),panel=await aside.boundingBox()
    assert(panel.x>main.x&&Math.abs(panel.y-main.y)<=1&&panel.x+panel.width<=main.x+main.width+1,JSON.stringify({panel,main}))
  }
  assert.equal(await card.getAttribute('data-map-child'),'leaf-account-session')
  const disclosure=card.locator('[data-map-issue-disclosure]'),summary=disclosure.locator(':scope > summary')
  assert.equal(await disclosure.evaluate(e=>e.open),false);assert.match(await summary.innerText(),/1 warning/)
  const cardBounds=await card.boundingBox(),buttons=card.locator('[data-map-card-actions] button')
  assert.deepEqual(await buttons.allTextContents(),['Fix','Details'])
  const a=await buttons.nth(0).boundingBox(),b=await buttons.nth(1).boundingBox()
  assert(a&&b&&cardBounds&&Math.abs(a.y-b.y)<1&&a.x+a.width<=b.x+1&&a.y+a.height<=cardBounds.y+cardBounds.height+1&&b.x+b.width<=cardBounds.x+cardBounds.width+1,JSON.stringify({a,b,cardBounds}))
  assert.equal(await card.locator('button button,button summary').count(),0)
  const issue=aside.locator('[data-map-inspector-issues]'),issueSummary=issue.locator(':scope > summary')
  assert.equal(await issue.evaluate(e=>e.open),false);assert.match(await issueSummary.innerText(),/1 direct issue/)
  assert.match(await issueSummary.innerText(),/CLOUD_SYNC_ERROR/)
  await page.screenshot({path:screens+'/selected-'+width+'x'+height+'.png'})
  await issueSummary.focus();await page.keyboard.press('Enter');assert.equal(await issue.evaluate(e=>e.open),true)
  assert(await issue.getByText(/Cloud project sync could not be confirmed\. Review your account connection\./).isVisible());await issueSummary.press('Enter')
  await aside.getByRole('button',{name:'Close dependency details'}).click()
  await aside.waitFor({state:'hidden'})
  await summary.focus();await page.keyboard.press('Space');assert.equal(await disclosure.evaluate(e=>e.open),true)
  assert(await disclosure.getByText(/Cloud project sync could not be confirmed\. Review your account connection\./).isVisible())
  const expanded=await card.boundingBox();assert(expanded.height>cardBounds.height)
  await summary.press('Enter');assert.equal(await disclosure.evaluate(e=>e.open),false)
  const details=card.getByRole('button',{name:'Details',exact:true})
  await details.focus();await page.keyboard.press('Enter');await aside.waitFor()
  await aside.getByRole('button',{name:'Close dependency details'}).focus();await page.keyboard.press('Escape');await aside.waitFor({state:'hidden'})
  await page.waitForFunction(()=>document.activeElement?.textContent==='Details'&&document.activeElement?.closest('[data-dep-card="leaf-account-session"]'))
  // Graph connector endpoints remain on the entire visible card, not on detached actions.
  const connectors=map.locator('[data-map-connectors]');await connectors.waitFor()
  await page.waitForFunction(()=>{
    const svg=document.querySelector('[data-map-connectors]'),card=document.querySelector('[data-map-child="leaf-account-session"]'),path=svg?.querySelector('[data-map-connector="leaf-account-session"]')
    if(!svg||!card||!path)return false
    const end=path.getPointAtLength(path.getTotalLength()).matrixTransform(svg.getScreenCTM()),r=card.getBoundingClientRect(),near=(a,b)=>Math.abs(a-b)<3
    return near(end.x,r.left+r.width/2)&&near(end.y,r.top)||near(end.x,r.left)&&near(end.y,r.top+r.height/2)
  })
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  await card.scrollIntoViewIfNeeded();await page.screenshot({path:screens+'/folded-'+width+'x'+height+'.png'})
  assert.deepEqual(errors,[]);assert.deepEqual(posts,[])
  console.log('PASS map cards',width,height,{cardHeight:cardBounds.height,expandedHeight:expanded.height,horizontalActions:true})
  await ctx.close()
 }
}finally{await browser.close();await vite.close()}
