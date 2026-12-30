import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {mkdtempSync,rmSync,statSync,chmodSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=mkdtempSync(join(tmpdir(),'ourstudio-tutorial-browser-'))
const screenshot=process.env.SCREENSHOT_DIR
const {mkdir}=await import('node:fs/promises');if(screenshot)await mkdir(screenshot,{recursive:true})
async function start({companion=true,learning=true,unsafe=false}={}){
 const free=createServer();await new Promise(r=>free.listen(0,'127.0.0.1',r));const port=free.address().port;await new Promise(r=>free.close(r))
 const base='http://127.0.0.1:'+port,flags=companion?['--owner-local-companion']:[],args=['--import','tsx','server.ts',...flags,...(learning?['--owner-local-learning-dir='+dir]:[])]
 const server=spawn(process.execPath,args,{env:{...process.env,PORT:String(port),NODE_ENV:'production'},stdio:['ignore','pipe','pipe']})
 let logs='',code='';server.stdout.on('data',c=>{logs+=String(c);code=/pairing code \(private terminal\): ([a-f0-9]{64})/.exec(logs)?.[1]??code});server.stderr.on('data',c=>logs+=String(c))
 const deadline=Date.now()+20000
 while(Date.now()<deadline){try{const r=await fetch(base+'/api/owner-local-dojo/tutorial/status');if(!companion||code)return {base,code,status:r.status,data:await r.json(),stop:()=>new Promise(r=>{server.once('exit',r);server.kill('SIGTERM')})}}catch{}await new Promise(r=>setTimeout(r,100))}
 server.kill();throw Error('server unavailable')
}
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
try{
 const hosted=await start({companion:false});assert.equal(hosted.status,404);await hosted.stop()
 const noDir=await start({learning:false});assert.equal(noDir.data.available,false);await noDir.stop()
 chmodSync(dir,0o755);const unsafe=await start();assert.equal(unsafe.data.available,false);await unsafe.stop();chmodSync(dir,0o700)
 let priorReceipt=null
 for(const width of [1440,390,320]){
  const {base,code,data,stop}=await start();assert.equal(data.available,true)
  const mobile=width<1024,ctx=await browser.newContext({viewport:{width,height:width===320?568:mobile?844:900},reducedMotion:'reduce'})
  const page=await ctx.newPage(),errors=[],posts=[],responses=[];let sessionToken=''
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',async r=>{if(r.url().endsWith('/tutorial/run')&&r.ok())responses.push(await r.json());if(r.url().endsWith('/pair')&&r.ok()){const x=await r.json();sessionToken=x.sessionToken??x.token??''}})
  await ctx.route('**/*',r=>{if(new URL(r.request().url()).origin!==base)return r.abort();if(r.request().method()==='POST'){const path=new URL(r.request().url()).pathname;posts.push({path,body:path.endsWith('/pair')?null:r.request().postDataJSON()})};return r.continue()})
  try{
   await page.goto(base);await page.locator('[data-studio-route-scene=settled][data-studio-route-view=home]').waitFor()
   const home=page.getByRole('textbox',{name:'What would you like to build?'})
   await home.fill('Build a photography website named "River Light"');await home.press('Enter')
   const frame=page.frameLocator('iframe[title$="website preview"]');await frame.getByRole('heading',{level:1,name:'River Light',exact:true}).waitFor({timeout:20000})
   if(mobile)await page.getByRole('button',{name:'Open chat',exact:true}).click()
   const snapshot=()=>page.evaluate(()=>{const id=localStorage.getItem('ourstudio.guest.activeProject.v2');const p=JSON.parse(localStorage.getItem('ourstudio.guest.projects.v2')).find(p=>p.id===id);return JSON.stringify(p.versions)})
   const before=await snapshot()
   await page.getByRole('button',{name:'Verify local learning procedure'}).click()
   await page.getByLabel('Learning pairing code').fill('0'.repeat(64));await page.getByRole('button',{name:'Pair and verify learning'}).click()
   await page.getByText('Local pairing or current revision could not be verified.',{exact:true}).waitFor()
   await page.getByLabel('Learning pairing code').fill(code);await page.getByRole('button',{name:'Pair and verify learning'}).click()
   const status=page.getByText(priorReceipt?'Reverified saved learning receipt. 26 stage checks, 2 fixed jobs.':'Verified and saved local learning receipt. 26 stage checks, 2 fixed jobs.',{exact:true})
   await status.waitFor({timeout:20000})
   await page.getByText('26 stage receipts',{exact:true}).click()
   assert.equal(await page.locator('details[open] li').count(),26)
   assert.equal(await snapshot(),before);assert.equal(await frame.locator('.os-local-motion-decoration').count(),0)
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
   const tutorialPosts=posts.filter(x=>x.path==='/api/owner-local-dojo/tutorial/run');assert.equal(tutorialPosts.length,1);assert.equal(Object.keys(tutorialPosts[0].body).sort().join(','),'graph,projectId,siteDigest,version');assert.equal(posts.filter(x=>x.path==='/api/owner-local-dojo/pair').length,2);assert.match(sessionToken,/^[a-f0-9]{64}$/)
   await page.waitForFunction(()=>document.querySelector('details[open]')!==null)
   if(screenshot)await page.screenshot({path:join(screenshot,'tutorial-'+width+'.png')})
   assert.deepEqual(errors,[])
   const body=tutorialPosts[0].body;const consumed=await page.evaluate(async({code,body})=>{const {graph,...scope}=body;const r=await fetch('/api/owner-local-dojo/pair',{method:'POST',headers:{Authorization:'Bearer '+code,'Content-Type':'application/json'},body:JSON.stringify(scope)});return r.status},{code,body});assert.equal(consumed,403);const bad=await page.evaluate(async({token,body})=>{const r=await fetch('/api/owner-local-dojo/tutorial/run',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({...body,graph:'0'.repeat(64)})});return r.status},{token:sessionToken,body})
   assert.equal(bad,409)
   const stale=await page.evaluate(async({token,body})=>{const r=await fetch('/api/owner-local-dojo/tutorial/run',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({...body,version:body.version+1})});return r.status},{token:sessionToken,body});assert.equal(stale,409)
   const foreign=await fetch(base+'/api/owner-local-dojo/tutorial/run',{method:'POST',headers:{Authorization:'Bearer '+sessionToken,'Content-Type':'application/json',Origin:'https://foreign.invalid','Sec-Fetch-Site':'cross-site'},body:JSON.stringify(body)})
   assert.equal(foreign.status,403)
   assert.equal(responses.length,1)
   if(priorReceipt)assert.equal(responses[0].receipt.receiptHash,priorReceipt)
   priorReceipt=responses[0].receipt.receiptHash
   const db=new DatabaseSync(join(dir,'tutorial-learning.sqlite'));assert.equal(db.prepare('SELECT count(*) AS n FROM instances').get().n,1);assert.equal(db.prepare('SELECT count(*) AS n FROM requests').get().n,1);db.close()
   assert.equal(statSync(join(dir,'tutorial-learning.sqlite')).mode&0o077,0)
   console.log(width,'PASS actual local builder, pairing denial/approval, 26 stages, no draft changes, same durable receipt across host restart, wrong graph/origin denied.')
  }finally{await ctx.close();await stop()}
 }
}finally{await browser.close();rmSync(dir,{recursive:true,force:true})}
