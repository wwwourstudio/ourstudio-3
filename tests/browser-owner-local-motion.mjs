import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const free=createServer();await new Promise(r=>free.listen(0,'127.0.0.1',r));const port=free.address().port;await new Promise(r=>free.close(r))
const base='http://127.0.0.1:'+port
const server=spawn(process.execPath,['--import','tsx','server.ts','--owner-local-companion'],{env:{...process.env,PORT:String(port),NODE_ENV:'production'},stdio:['ignore','pipe','pipe']})
let logs='',code='';server.stdout.on('data',c=>{logs+=String(c);code=/pairing code \(private terminal\): ([a-f0-9]{64})/.exec(logs)?.[1]??code});server.stderr.on('data',c=>{logs+=String(c)})
const deadline=Date.now()+20000
while(Date.now()<deadline){try{if((await fetch(base+'/api/owner-local-dojo/status')).ok&&code)break}catch{}await new Promise(r=>setTimeout(r,100))}
assert.equal(code.length,64,'local companion did not start')
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/usr/bin/chromium',args:['--no-sandbox']})
try{
 const width=Number(process.env.LOCAL_MOTION_WIDTH||1440),mobile=width<1024;
 const ctx=await browser.newContext({viewport:{width,height:width===320?568:mobile?844:900},reducedMotion:'no-preference'});const page=await ctx.newPage(),errors=[],posts=[]
 page.on('pageerror',e=>errors.push(e.message))
 await ctx.route('**/*',r=>{if(new URL(r.request().url()).origin!==base)return r.abort();if(r.request().method()==='POST')posts.push({path:new URL(r.request().url()).pathname,body:r.request().postDataJSON(),auth:r.request().headers()['authorization']});return r.continue()})
 await page.goto(base);await page.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor()
 const home=page.getByRole('textbox',{name:'What would you like to build?'})
 await home.fill('Build a photography website named "River Light" with scroll animation and peel-off effect');await home.press('Enter')
 const frame=page.frameLocator('iframe[title$="website preview"]')
 await frame.getByRole('heading',{level:1,name:'River Light',exact:true}).waitFor({timeout:20000})
 assert.equal(await frame.locator('.os-local-motion-decoration').count(),0)
 const before=await page.evaluate(()=>{const id=localStorage.getItem('ourstudio.guest.activeProject.v2');const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id===id);return {id,version:p.current,site:JSON.stringify(p.versions[p.current].site)}})
 const button=page.getByRole('button',{name:'Verify local hero motion'})
 if(mobile)await page.getByRole('button',{name:'Open chat',exact:true}).click()
 await button.waitFor({timeout:15000});await button.click();await page.getByLabel('Local pairing code').fill('0'.repeat(64));await page.getByRole('button',{name:'Pair and verify'}).click();await page.getByText('Local pairing or current revision could not be verified.',{exact:true}).waitFor()
 assert.equal(await frame.locator('.os-local-motion-decoration').count(),0)
 await page.getByLabel('Local pairing code').fill(code);await page.getByRole('button',{name:'Pair and verify'}).click()
 if(!mobile)await page.getByText('Verified local motion recipe. Preview only; not published.',{exact:true}).waitFor({timeout:15000})
 const d=frame.locator('.os-local-motion-decoration');await d.waitFor()
 assert.equal(await d.getAttribute('aria-hidden'),'true')
 // Mobile dock/preview transitions can remount srcdoc once. Reacquire
 // the actual rendered decoration and require a complete two-position sample.
 let measured=false
 for(let attempt=0;attempt<2&&!measured;attempt++){
   try{
    await d.waitFor();await d.evaluate(e=>e.ownerDocument.defaultView.scrollTo(0,0))
    await d.evaluate(e=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(null)))))
    const initial=await d.evaluate(e=>({opacity:getComputedStyle(e).opacity,transform:getComputedStyle(e).transform}))
    await d.evaluate(e=>e.ownerDocument.defaultView.scrollTo(0,e.ownerDocument.body.scrollHeight))
    await d.evaluate(e=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(null)))))
    const later=await d.evaluate(e=>({opacity:getComputedStyle(e).opacity,transform:getComputedStyle(e).transform}))
    assert.notDeepEqual(initial,later,'actual motion failed to respond to scroll');measured=true
   }catch(e){if(attempt||!String(e).includes('Execution context was destroyed'))throw e}
 }
 assert.equal(measured,true)
 assert.equal(await frame.getByRole('heading',{level:1,name:'River Light',exact:true}).count(),1)
 assert.equal((await page.evaluate(()=>{const id=localStorage.getItem('ourstudio.guest.activeProject.v2');const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id===id);return JSON.stringify(p.versions[p.current].site)})),before.site)
 // The physical recipe is not falsely claimed: only exact origin, typed scope, receipt computation.
 const legitimate=posts.filter(x=>x.path==='/api/owner-local-dojo/motion').at(-1);assert.equal(legitimate.path,'/api/owner-local-dojo/motion');assert.deepEqual(Object.keys(legitimate.body).sort(),['capability','projectId','siteDigest','version']);assert.equal(legitimate.body.projectId,before.id);assert.equal(legitimate.body.siteDigest,createHash('sha256').update(before.site).digest('hex'))
 const stale=await page.evaluate(async({token,body})=>{const r=await fetch('/api/owner-local-dojo/motion',{method:'POST',headers:{Authorization:token,'Content-Type':'application/json'},body:JSON.stringify({...body,siteDigest:'1'.repeat(64)})});return r.status},{token:legitimate.auth,body:legitimate.body})
 assert.equal(stale,409)
 const foreign=await fetch(base+'/api/owner-local-dojo/motion',{method:'POST',headers:{Authorization:legitimate.auth,'Content-Type':'application/json',Origin:'https://foreign.invalid','Sec-Fetch-Site':'cross-site'},body:JSON.stringify(legitimate.body)});assert.equal(foreign.status,403)
 if(mobile)await page.getByRole('button',{name:'Open chat',exact:true}).click()
 await page.getByRole('button',{name:'Verify local hero peel'}).click();await page.getByRole('button',{name:'Verify with paired session'}).click()
 const peel=frame.locator('.os-local-peel-card');await peel.waitFor();assert.equal(await frame.locator('.os-local-motion-decoration').count(),0)
 const surface=peel.getByRole('button',{name:'Peel decorative layer'});await surface.scrollIntoViewIfNeeded();const box=await surface.boundingBox()
 await page.mouse.move(box.x+box.width*.05,box.y+box.height*.1);await page.mouse.down();await page.mouse.move(box.x+box.width*.2,box.y+box.height*.15,{steps:4});await page.mouse.up();assert.equal(await peel.getAttribute('data-removed'),'false')
 await page.mouse.move(box.x+box.width*.05,box.y+box.height*.1);await page.mouse.down();await page.mouse.move(box.x+box.width*.95,box.y+box.height*.9,{steps:8});await page.mouse.up();assert.equal(await peel.getAttribute('data-removed'),'true')
 await peel.getByRole('button',{name:'Reset layer'}).click();assert.equal(await peel.getAttribute('data-removed'),'false');await surface.press('Enter');assert.equal(await peel.getAttribute('data-removed'),'true')
 assert.equal(await frame.getByRole('heading',{level:1,name:'River Light',exact:true}).count(),1)
 assert.equal(posts.filter(x=>x.path==='/api/owner-local-dojo/motion').at(-1).body.capability,'ourstudio-original-hero-peel-v1')
 await page.reload();await frame.getByRole('heading',{name:'River Light',exact:true,level:1}).waitFor({timeout:15000});assert.equal(await frame.locator('.os-local-motion-decoration').count(),0)
 if(mobile&&await page.getByRole('button',{name:'Open chat',exact:true}).isVisible())await page.getByRole('button',{name:'Open chat',exact:true}).click();await button.waitFor();await button.click();await page.getByRole('button',{name:'Verify with paired session'}).click();if(!mobile)await page.getByText('Verified saved local motion receipt.',{exact:true}).waitFor();await frame.locator('.os-local-motion-decoration').waitFor()
 if(mobile)await page.getByRole('button',{name:'Open chat',exact:true}).click()
 await page.getByRole('button',{name:'Build requested local graph'}).click();await page.getByRole('button',{name:'Verify with paired session'}).click()
 await frame.locator('.os-local-motion-decoration').waitFor();await frame.locator('.os-local-peel-card').waitFor()
 const planPost=posts.filter(x=>x.path==='/api/owner-local-dojo/plan').at(-1);assert.deepEqual(planPost.body.constraints.requested,['ourstudio-original-hero-motion-v1','ourstudio-original-hero-peel-v1'])
 assert.deepEqual(Object.keys(planPost.body).sort(),['constraints','projectId','siteDigest','version'])
 const duplicate=await fetch(base+'/api/owner-local-dojo/pair',{method:'POST',headers:{Authorization:'Bearer '+code,'Content-Type':'application/json',Origin:base,'Sec-Fetch-Site':'same-origin'},body:JSON.stringify({projectId:legitimate.body.projectId,siteDigest:legitimate.body.siteDigest,version:legitimate.body.version})});assert.equal(duplicate.status,403)
 assert.deepEqual(errors,[]);await ctx.close();console.log(width,'PASS actual homepage -> local builder -> canonical project-scoped runner -> exact independent receipt -> original scroll motion and independently verified peel pointer/keyboard/reset in actual website iframe; unchanged draft, reload replay and wrong token/origin/digest refused.')
}finally{await browser.close();server.kill('SIGTERM')}
