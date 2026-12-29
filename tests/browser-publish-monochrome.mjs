import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {createHash} from 'node:crypto'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const testOwner={uid:'synthetic-owner'}
const mockedFirebase=`export const auth={currentUser:{uid:'synthetic-owner',getIdToken:async()=>'local-fixture-token'}};export const db={};export const firebaseTarget={mode:'legacy'};export const OperationType={};export const handleFirestoreError=()=>{};`
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'synthetic-local-firebase',enforce:'pre',load(id){if(id.endsWith('/src/firebase.ts'))return mockedFirebase}}]})
await vite.listen();const origin='http://127.0.0.1:'+vite.httpServer.address().port
let browser
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']})
 for(const width of [1440,390,320]){
  const context=await browser.newContext({viewport:{width,height:width===1440?900:568},reducedMotion:width===320?'reduce':'no-preference'})
  const page=await context.newPage(),errors=[],calls=[]
  let mode='success',heldResolve,holdStatus=false,holdPost=false
  let release=null;const html='<html><body>Synthetic release only</body></html>',artifactDigest=createHash('sha256').update(html).digest('hex')
  page.on('pageerror',e=>errors.push(e.message))
  await context.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url())
   if(url.origin!==origin)return route.abort()
   if(!url.pathname.startsWith('/api/release/'))return route.continue()
   calls.push([req.method(),url.pathname])
   const send=(status,data)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)}).catch(()=>{})
   if(url.pathname.endsWith('/status')){if(holdStatus)await new Promise(r=>heldResolve=r);return send(mode==='unavailable'?503:200,mode==='unavailable'?{status:'unavailable'}:{status:'available',mode:'hosted'})}
   if(url.pathname.endsWith('/stage')){
    assert.equal(req.headers().authorization,'Bearer local-fixture-token')
    const payload=req.postDataJSON();assert.equal(payload.projectId,'fixture-project');assert.match(payload.revisionDigest,/^[0-9a-f]{64}$/);assert.deepEqual(Object.keys(payload).sort(),['projectId','revisionDigest','slug','versionIndex'])
    release=payload
    return send(200,{status:mode==='readback-only'?'readback-only':'awaiting-confirmation',runId:'c'.repeat(64),slug:payload.slug,revisionDigest:payload.revisionDigest,releaseId:'a'.repeat(64),artifactDigest,provenanceDigest:'b'.repeat(64),url:'https://synthetic-fixture.web.app/'})
   }
   if(url.pathname.endsWith('/publish')){
    assert.equal(req.headers().authorization,'Bearer local-fixture-token')
    assert.deepEqual(req.postDataJSON(),{runId:'c'.repeat(64)})
    if(holdPost)await new Promise(r=>heldResolve=r)
    if(mode==='failed')return send(503,{error:'synthetic failure'})
    return send(200,{status:'confirmed',hostingVerified:true,runId:'c'.repeat(64),slug:release.slug,revisionDigest:release.revisionDigest,releaseId:'a'.repeat(64),artifactDigest,provenanceDigest:'b'.repeat(64),url:'https://synthetic-fixture.web.app/'})
   }
   if(url.pathname.endsWith('/hosted/'+'c'.repeat(64))){assert.equal(req.method(),'GET');return send(200,{status:'confirmed',hostingVerified:true,runId:'c'.repeat(64),slug:release.slug,revisionDigest:release.revisionDigest,releaseId:'a'.repeat(64),artifactDigest,provenanceDigest:'b'.repeat(64),url:'https://synthetic-fixture.web.app/'})}
   if(url.pathname.includes('/public/'))return send(200,{slug:release.slug,title:'Synthetic fixture',versionLabel:'V1',html:mode==='bad-readback'?'wrong':html,artifactDigest})
   if(url.pathname.endsWith('/owned'))return send(200,[])
   throw Error('Unexpected operation '+url.pathname)
  })
  await page.goto(origin+'/tests/publish-monochrome-fixture.html');const opener=page.getByRole('button',{name:'Open fixture'}),dialog=page.getByRole('dialog',{name:'Publish site'}),progress=dialog.getByRole('region',{name:'Release progress'})
  await opener.click();await dialog.getByText('Release authority available',{exact:true}).waitFor()
  await dialog.evaluate(e=>Promise.all(e.getAnimations().map(a=>a.finished.catch(()=>{}))));const bounds=await dialog.boundingBox();if(process.env.SCREENSHOT_DIR)await page.screenshot({path:process.env.SCREENSHOT_DIR+'/setup-'+width+'.png'});assert(bounds.x>=0&&bounds.x+bounds.width<=width+1);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  // Explicit checked fixture; status is held before POST and no early success.
  holdStatus=true;await dialog.getByRole('button',{name:'Publish',exact:true}).click();await progress.getByRole('progressbar').waitFor()
  assert.equal(await progress.locator('canvas').count(),0);assert.equal(await progress.getByRole('link',{name:'View published site'}).count(),0)
  assert.equal(calls.filter(c=>c[0]==='POST').length,0)
  if(process.env.SCREENSHOT_DIR)await page.screenshot({path:process.env.SCREENSHOT_DIR+'/checking-'+width+'.png'})
  holdStatus=false;heldResolve?.();await progress.getByRole('link',{name:'View published site'}).waitFor();assert.equal(await progress.getAttribute('data-release-phase'),'confirmed')
  assert.equal(calls.filter(c=>c[0]==='POST').length,2);assert((await page.locator('[data-success]').innerText()).includes('https://synthetic-fixture.web.app/'));assert(await progress.getByText('Synthetic release is published',{exact:true}).isVisible());assert(await progress.getByText('Verified live',{exact:true}).isVisible());assert.equal(await progress.getByText('Last published',{exact:true}).count(),0)
  if(process.env.SCREENSHOT_DIR)await page.screenshot({path:process.env.SCREENSHOT_DIR+'/confirmed-'+width+'.png'})
  await progress.getByRole('button',{name:'Republish',exact:true}).click();await progress.getByRole('button',{name:'Publish exact revision'}).waitFor();assert.equal(calls.filter(c=>c[0]==='POST').length,2)
  await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert(await opener.evaluate(e=>e===document.activeElement))
  mode='bad-readback';await opener.click();await dialog.getByText('Release authority available',{exact:true}).waitFor();await dialog.getByRole('button',{name:'Publish',exact:true}).click();await progress.getByText('Publish failed',{exact:true}).waitFor()
  assert.equal(await progress.getByRole('link',{name:'View published site'}).count(),0);assert.equal(await page.locator('[data-success]').innerText(),'');if(process.env.SCREENSHOT_DIR)await page.screenshot({path:process.env.SCREENSHOT_DIR+'/failed-'+width+'.png'})
  let beforeFix=calls.filter(c=>c[0]==='POST').length;await progress.getByRole('button',{name:'Fix',exact:true}).click();await dialog.getByText('No confirmed published links.',{exact:true}).waitFor();assert.equal(calls.filter(c=>c[0]==='POST').length,beforeFix)
  await dialog.getByRole('button',{name:'Review readiness'}).click();await progress.getByRole('button',{name:'Publish exact revision'}).waitFor();assert.equal(calls.filter(c=>c[0]==='POST').length,beforeFix)
  // The already-attempted exact run permits only a readback, never another activation.
  mode='readback-only';const priorActivations=calls.filter(c=>c[0]==='POST'&&c[1].endsWith('/publish')).length;await progress.getByRole('button',{name:'Publish exact revision'}).click();await progress.getByRole('link',{name:'View published site'}).waitFor();assert.equal(calls.filter(c=>c[0]==='POST'&&c[1].endsWith('/publish')).length,priorActivations);assert(calls.some(c=>c[0]==='GET'&&c[1].endsWith('/hosted/'+'c'.repeat(64))));beforeFix+=1;assert.equal(calls.filter(c=>c[0]==='POST').length,beforeFix)
  await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'})
  // Status timeout — no publish call or fake confirmation.
  mode='success';await opener.click();await dialog.getByText('Release authority available',{exact:true}).waitFor();holdStatus=true;await dialog.getByRole('button',{name:'Publish',exact:true}).click();await progress.getByText('Publish blocked',{exact:true}).waitFor({timeout:15000});assert((await progress.innerText()).includes('timed out'));assert.equal(calls.filter(c=>c[0]==='POST').length,beforeFix);holdStatus=false;heldResolve?.()
  await progress.getByRole('button',{name:'Fix',exact:true}).click();await progress.getByRole('button',{name:'Publish exact revision'}).waitFor();assert.equal(calls.filter(c=>c[0]==='POST').length,beforeFix)
  await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'})
  // Stale while release authority is pending: no late POST or success.
  await opener.click();await dialog.getByText('Release authority available',{exact:true}).waitFor();holdStatus=true;await dialog.getByRole('button',{name:'Publish',exact:true}).click();await progress.getByRole('progressbar').waitFor()
  await page.evaluate(()=>window.dispatchEvent(new Event('fixture-layout')));holdStatus=false;heldResolve?.()
  await progress.getByText('Publish blocked',{exact:true}).waitFor();assert((await progress.innerText()).includes('Release inputs changed'));assert.equal(calls.filter(c=>c[0]==='POST').length,beforeFix)
  await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});await page.getByRole('button',{name:'Toggle layout evidence'}).click()
  // An explicit server rejection is failed, not a fake success; Fix does not retry.
  mode='failed';await opener.click();await dialog.getByText('Release authority available',{exact:true}).waitFor();await dialog.getByRole('button',{name:'Publish',exact:true}).click();await progress.getByText('Publish failed',{exact:true}).waitFor()
  assert.equal(await progress.getByRole('link',{name:'View published site'}).count(),0);const afterReject=calls.filter(c=>c[0]==='POST').length;assert.equal(afterReject,beforeFix+2)
  await progress.getByRole('button',{name:'Fix',exact:true}).click();await dialog.getByText('No confirmed published links.',{exact:true}).waitFor();assert.equal(calls.filter(c=>c[0]==='POST').length,afterReject)
  await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'})
  // Actual local invalid evidence only opens the configured Fix callback, no request.
  await page.getByRole('button',{name:'Toggle layout evidence'}).click();await opener.click();await dialog.getByText('Responsive layout must pass the rendered browser check for this exact version.').waitFor()
  await dialog.getByRole('button',{name:'Fix',exact:true}).click();await dialog.waitFor({state:'hidden'});assert.equal(await page.locator('[data-fix]').innerText(),'responsive')
  assert.equal(calls.filter(c=>c[0]==='POST').length,afterReject)
  await page.getByRole('button',{name:'Toggle layout evidence'}).click();await page.getByRole('button',{name:'Change revision'}).click();await opener.click();await dialog.getByText('Unpublished changes',{exact:true}).waitFor();assert(await dialog.getByRole('link',{name:'Visit previous release'}).isVisible())
  assert.equal(await dialog.getByLabel('Platform link name').inputValue(),release.slug)
  await dialog.getByRole('button',{name:'Review republish',exact:true}).click();await progress.getByRole('button',{name:'Publish exact revision'}).waitFor();assert.equal(calls.filter(c=>c[0]==='POST').length,afterReject)
  await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert.deepEqual(errors,[])
  await context.close();console.log('PASS synthetic loopback exact receipt/readback, failed readback Fix only GET, attempted-run GET-only recovery, timeout, local responsive Fix, focus and monochrome bounds',width)
 }
}finally{if(browser)await browser.close();await vite.close()}
