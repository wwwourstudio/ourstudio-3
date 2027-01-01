import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync,realpathSync,readFileSync,mkdirSync,symlinkSync,existsSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {buildExactSourceModuleGraph} from '../src/server/sourceModuleGraphReader.ts'
import {createLocalBrowserReviewedMixedCompiler} from '../src/server/localMixedSourceAssembly.ts'
import {localOwnerCiApp} from '../src/server/localOwnerCi.ts'
import {createServer as reservePort} from 'node:net'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=realpathSync(mkdtempSync(join(tmpdir(),'mixed-source-assembly-fixture-'))),deps=realpathSync('node_modules'),sourcePath='src/components/BrandLogo.tsx',importerPath='src/components/StudioHome.tsx',revision=process.env.FIXTURE_REVISION||execFileSync('git',['rev-parse','HEAD']).toString().trim(),tree=execFileSync('git',['rev-parse','HEAD^{tree}']).toString().trim(),signal=new AbortController().signal
const rows=execFileSync('git',['ls-tree','-r','-z','HEAD']).toString().split('\0').filter(Boolean).map(line=>{const [meta,path]=line.split('\t'),[mode,type,sha]=meta.split(' ');assert.equal(type,'blob');return {path,mode,sha}})
const manifest={revision,tree,files:rows},archive=join(dir,'source.tar');execFileSync('git',['archive','--output='+archive,'HEAD']);let tempUsed=''
function materialize(){const root=realpathSync(mkdtempSync(join(dir,'source-')));tempUsed=root;execFileSync('/usr/bin/tar',['-xf',archive,'-C',root]);symlinkSync(deps,join(root,'node_modules'));return {root,close:()=>rmSync(root,{recursive:true,force:true})}}
const baseline=materialize(),files=[sourcePath,importerPath].map(path=>({path,blob:rows.find(f=>f.path===path).sha,text:readFileSync(join(baseline.root,path),'utf8')}))
const small=join(dir,'graph');for(const f of files){mkdirSync(join(small,dirname(f.path)),{recursive:true});writeFileSync(join(small,f.path),f.text)}
const graph=buildExactSourceModuleGraph(small,{revision,tree,files:rows.filter(r=>files.some(f=>f.path===r.path))},signal);assert(graph)
const fn=graph.files.find(f=>f.path===sourcePath).functions.find(f=>f.name==='BrandLogo');assert(fn)
const exact=files[0].text.slice(fn.start,fn.end),replacement=exact.replace('>OurStudio</span>','>OurStudio Mixed Fixture</span>');assert.notEqual(replacement,exact)
const importerId='source-region:'+importerPath+':0'
const vite=await createServer({cacheDir:join(dir,'vite'),server:{host:'127.0.0.1',port:0,hmr:false}});await vite.listen()
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
try{
 const page=await browser.newPage(),workers=[],external=[],errors=[],base='http://127.0.0.1:'+vite.httpServer.address().port
 page.setDefaultTimeout(180000);page.on('worker',w=>workers.push(w.url()));page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():(external.push(r.request().url()),r.abort()))
 await page.goto(base+'/tests/mixed-source-assembly-fixture.html');await page.waitForFunction(()=>typeof window.prepareMixedSource==='function')
 const {review,starts,wrongOwner,stale,forged}=await page.evaluate(x=>window.prepareMixedSource(x),{graph,files,sourceId:fn.id,replacement,importerId})
 assert(wrongOwner&&stale&&forged);assert.equal(starts.length,4);assert.equal(workers.filter(x=>x.includes('neoComponentModel.worker')).length,1);assert.equal(workers.filter(x=>x.includes('dojoLeafAssignment.worker')).length,3)
 let currentManifest=manifest,invoked=0,receipt
 const native=createLocalBrowserReviewedMixedCompiler(deps,async()=>currentManifest,materialize),owner='fixture-mixed-assembly-owner',origin='https://ourstudio.world'
 const reservation=reservePort();await new Promise(r=>reservation.listen(0,'127.0.0.1',r));const port=reservation.address().port;await new Promise(r=>reservation.close(r))
 const authority={mode:'fixture',dedicatedAdminUid:owner,readPlatformEvidence:async()=>[],authenticate:async token=>token==='owner'?{uid:owner,verified:true,platformAdmin:true}:null,ownerCi:{base:async()=>revision,dispatch:async()=>null,status:async()=>null}}
 const app=localOwnerCiApp(authority,port,undefined,undefined,undefined,undefined,undefined,undefined,async(...args)=>{invoked++;return native(...args)}),server=app.listen(port,'127.0.0.1');await new Promise(r=>server.once('listening',r));const url='http://127.0.0.1:'+port+'/api/admin/source-ci/qualify-mixed'
 const headers={Origin:origin,Authorization:'Bearer owner','Content-Type':'application/json'},body={explicit:true,reviewDigest:review.digest,assembly:review}
 try{
  assert.equal((await fetch(url,{method:'POST',headers:{...headers,Authorization:'Bearer wrong'},body:JSON.stringify(body)})).status,403)
  assert.equal((await fetch(url,{method:'POST',headers,body:JSON.stringify({...body,explicit:false})})).status,400)
  assert.equal(invoked,0)
  await page.exposeFunction('compileMixedNative',async a=>{assert.equal(a.digest,review.digest);const r=await fetch(url,{method:'POST',headers,body:JSON.stringify({explicit:true,reviewDigest:a.digest,assembly:a})});if(r.status!==200)throw Error('Fixture native route '+r.status+' '+await r.text());receipt=await r.json();return receipt})
  assert(await page.evaluate(r=>window.showMixedReview(r),review))
  await page.getByLabel('Existing source replacement',{exact:true}).selectOption(review.input.source.binding.candidateDigest)
  await page.getByLabel('Synthesized new module',{exact:true}).selectOption(review.input.module.candidateDigest)
  await page.getByRole('button',{name:'Review combined candidate'}).click()
  await page.getByText('Two exact modified files and one new module').waitFor();assert.equal(invoked,0)
  await page.getByRole('button',{name:'Confirm and compile'}).click()
  await page.locator('[aria-label="Mixed source assembly review"]').getByText(/Compiled · unpublished|Fixture native route/).waitFor({timeout:90000});if(await page.getByRole('alert').count())throw Error(await page.getByRole('alert').innerText())
  assert.equal(await page.getByRole('button',{name:'Confirm and compile'}).isDisabled(),true);assert.equal(invoked,1)
  assert.equal(receipt?.status,'clean');assert.equal(receipt.assemblyDigest,review.digest);assert.equal(receipt.publishAuthorized,false);assert.equal(receipt.sourceChanged,false);assert(!existsSync(tempUsed))
  await page.reload();await page.waitForFunction(()=>typeof window.restoreMixed==='function');const restored=await page.evaluate(x=>window.restoreMixed(x),{graph,files});assert.deepEqual(restored.history.receipt,receipt);assert.equal(restored.history.state,'compiled');assert.equal(restored.history.assemblyDigest,review.digest);assert.equal(restored.stale,null);assert.equal(restored.foreign,null);assert.equal(restored.repeatedCalls,0);assert.deepEqual(restored.repeatedReceipt,receipt);await page.getByText('Restored confirmed compiler evidence. Nothing was rerun.',{exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:'Confirm and compile'}).isDisabled(),true);assert.equal(invoked,1);assert.equal(workers.length,4)
  const independent=await browser.newContext();try{const otherPage=await independent.newPage();await otherPage.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());await otherPage.goto(base+'/tests/mixed-source-assembly-fixture.html');await otherPage.waitForFunction(()=>typeof window.raceMixedArchive==='function');const race=await otherPage.evaluate(r=>window.raceMixedArchive(r),review);assert.equal(race.won,1);assert.equal(race.uncertain.state,'uncertain');assert.deepEqual(race.other,race.uncertain);assert.equal(race.repeat,0);assert(race.retryDenied&&race.encrypted);await otherPage.reload();assert.equal(invoked,1)}finally{await independent.close()}
 }finally{await new Promise(r=>server.close(r))}
 for(const f of files)assert.equal(readFileSync(join(baseline.root,f.path),'utf8'),f.text)
 assert.deepEqual(external,[]);assert.deepEqual(errors,[])
 console.log('PASS four actual Neo worker events, independently verified two child receipts, explicit reviewed exact mixed candidate, one actual confined compile, source untouched, stale/foreign/forged review denied, encrypted confirmed receipt reload, cross-tab one-use CAS, interrupted reservation no retry, no publication or external network.',JSON.stringify({revision,tree,assembly:review.digest,manifest:receipt.manifestDigest,created:review.created.path}))
}finally{await browser.close();await vite.close();baseline.close();rmSync(dir,{recursive:true,force:true})}
