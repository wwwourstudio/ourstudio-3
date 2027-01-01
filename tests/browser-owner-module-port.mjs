import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {createServer as reservePort} from 'node:net'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync,realpathSync,readFileSync,mkdirSync,symlinkSync,existsSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {buildExactSourceModuleGraph} from '../src/server/sourceModuleGraphReader.ts'
import {createLocalOwnerModuleCreationPort} from '../src/server/localOwnerModuleCreationPort.ts'
import {localOwnerCiApp} from '../src/server/localOwnerCi.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=realpathSync(mkdtempSync(join(tmpdir(),'owner-module-port-fixture-'))),deps=realpathSync('node_modules'),path='src/components/BrandLogo.tsx',revision=process.env.FIXTURE_REVISION||execFileSync('git',['rev-parse','HEAD']).toString().trim(),tree=execFileSync('git',['rev-parse','HEAD^{tree}']).toString().trim(),signal=new AbortController().signal
const rows=execFileSync('git',['ls-tree','-r','-z','HEAD']).toString().split('\0').filter(Boolean).map(line=>{const [meta,path]=line.split('\t'),[mode,type,sha]=meta.split(' ');assert.equal(type,'blob');return {path,mode,sha}})
const manifest={revision,tree,files:rows},archive=join(dir,'source.tar');execFileSync('git',['archive','--output='+archive,'HEAD']);let tempUsed=''
async function materialize(){const root=realpathSync(mkdtempSync(join(dir,'source-')));tempUsed=root;execFileSync('/usr/bin/tar',['-xf',archive,'-C',root]);symlinkSync(deps,join(root,'node_modules'));return {root,close:()=>rmSync(root,{recursive:true,force:true})}}
const baseline=await materialize(),source=readFileSync(join(baseline.root,path),'utf8'),blob=rows.find(f=>f.path===path).sha
const small=join(dir,'graph');mkdirSync(join(small,dirname(path)),{recursive:true});writeFileSync(join(small,path),source)
const graph=buildExactSourceModuleGraph(small,{revision,tree,files:[{path,sha:blob,mode:'100644'}]},signal);assert(graph)
const vite=await createServer({cacheDir:join(dir,'vite'),server:{host:'127.0.0.1',port:0,hmr:false}});await vite.listen()
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
try{
 const page=await browser.newPage(),workers=[],external=[],errors=[],base='http://127.0.0.1:'+vite.httpServer.address().port
 page.setDefaultTimeout(180000);page.on('worker',w=>workers.push(w.url()));page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():(external.push(r.request().url()),r.abort()))
 await page.goto(base+'/tests/owner-module-port-fixture.html');await page.waitForFunction(()=>typeof window.prepareStandaloneModule==='function')
 const {artifact,starts}=await page.evaluate(x=>window.prepareStandaloneModule(x),{graph,path,source,blob})
 assert.equal(starts.length,3);assert.equal(workers.filter(x=>x.includes('neoComponentModel.worker')).length,1);assert.equal(workers.filter(x=>x.includes('dojoLeafAssignment.worker')).length,2)
 const owner='fixture-standalone-module-owner',origin='https://ourstudio.world',body={candidate:artifact.candidate,reviewDigest:artifact.candidateDigest,explicit:true};let currentManifest=manifest,invoked=0
 const qualify=createLocalOwnerModuleCreationPort(owner,deps,async()=>currentManifest,materialize),authority={mode:'fixture',dedicatedAdminUid:owner,readPlatformEvidence:async()=>[],authenticate:async token=>token==='owner'?{verified:true,uid:owner,platformAdmin:true}:null,ownerCi:{base:async()=>revision,dispatch:async()=>null,status:async()=>null}}
 const review={ownerScope:artifact.candidate.ownerScope,revision,tree,path:artifact.candidate.creation.path,importerId:artifact.candidate.importer.id,candidateDigest:artifact.candidateDigest}
 currentManifest={...manifest,tree:'f'.repeat(40)};assert.equal(await qualify(artifact.candidate,review,signal),null);currentManifest=manifest;assert.equal(await qualify(artifact.candidate,{...review,ownerScope:'a'.repeat(64)},signal),null)
 for(const enabled of [false,true]){
  const reservation=reservePort();await new Promise(r=>reservation.listen(0,'127.0.0.1',r));const port=reservation.address().port;await new Promise(r=>reservation.close(r))
  const app=localOwnerCiApp(authority,port,undefined,undefined,undefined,undefined,enabled?async(...args)=>{invoked++;return qualify(...args)}:undefined),server=app.listen(port,'127.0.0.1');await new Promise(r=>server.once('listening',r));const url='http://127.0.0.1:'+port+'/api/admin/source-ci/qualify-module',headers={Origin:origin,Authorization:'Bearer owner','Content-Type':'application/json'}
  try{
   const post={method:'POST',headers,body:JSON.stringify(body)}
   assert.equal((await fetch(url,{...post,headers:{...headers,Authorization:'Bearer wrong'}})).status,403)
   assert.equal((await fetch(url,{...post,headers:{...headers,Origin:'https://wrong.invalid'}})).status,403)
   assert.equal((await fetch(url,{...post,body:JSON.stringify({...body,explicit:false})})).status,enabled?400:403)
   assert.equal((await fetch(url,{method:'GET',headers})).status,403);assert.equal(invoked,0)
   const response=await fetch(url,post);if(response.status!==(enabled?200:403))throw Error("Native route status "+response.status+" "+await response.text())
   if(enabled){const receipt=await response.json();assert.equal(receipt.status,'clean');assert.equal(receipt.candidateDigest,artifact.candidateDigest);assert.equal(receipt.createdPath,artifact.candidate.creation.path);assert.equal(receipt.sourceChanged,false);assert.equal(receipt.publishAuthorized,false);assert.equal(invoked,1);assert(!existsSync(tempUsed));console.log('PASS actual standalone typed new module, 3 observed Neo workers, explicit local owner route enabled/disabled, native exact confined compile clean, original source unchanged, no publication.',JSON.stringify({revision,tree,candidate:receipt.candidateDigest,manifest:receipt.manifestDigest,created:receipt.createdPath}))}
  }finally{await new Promise(r=>server.close(r))}
 }
 assert.equal(readFileSync(join(baseline.root,path),'utf8'),source);assert(!existsSync(join(baseline.root,artifact.candidate.creation.path)));assert.deepEqual(external,[]);assert.deepEqual(errors,[])
}finally{await browser.close();await vite.close();baseline.close();rmSync(dir,{recursive:true,force:true})}
