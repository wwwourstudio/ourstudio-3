import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync,realpathSync,readFileSync,mkdirSync,symlinkSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {buildExactSourceModuleGraph} from '../src/server/sourceModuleGraphReader.ts'
import {createLocalSourceLeafQualifier,createLocalCompiledHomePreview} from '../src/server/localSourceLeafQualifier.ts'
import {readCompiledHomePreview,validCompiledHomeRequest} from '../src/compiledHomePreviewContract.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=realpathSync(mkdtempSync(join(tmpdir(),'compiled-home-preview-fixture-')))
const deps=realpathSync('node_modules'),path='src/components/BrandLogo.tsx',revision=process.env.FIXTURE_REVISION||execFileSync('git',['rev-parse','HEAD']).toString().trim(),tree=execFileSync('git',['rev-parse','HEAD^{tree}']).toString().trim(),signal=new AbortController().signal
const files=execFileSync('git',['ls-tree','-r','-z','HEAD']).toString().split('\0').filter(Boolean).map(line=>{const [meta,path]=line.split('\t'),[mode,type,sha]=meta.split(' ');assert.equal(type,'blob');return {path,mode,sha}})
const manifest={revision,tree,files},archive=join(dir,'source.tar');execFileSync('git',['archive','--output='+archive,'HEAD'])
function materialize(){const root=realpathSync(mkdtempSync(join(dir,'source-')));execFileSync('/usr/bin/tar',['-xf',archive,'-C',root]);symlinkSync(deps,join(root,'node_modules'));return {root,close:()=>rmSync(root,{recursive:true,force:true})}}
const baseline=materialize(),source=readFileSync(join(baseline.root,path),'utf8'),blob=files.find(f=>f.path===path).sha
const small=join(dir,'graph');mkdirSync(join(small,dirname(path)),{recursive:true});writeFileSync(join(small,path),source)
const graph=buildExactSourceModuleGraph(small,{revision,tree,files:[{path,mode:'100644',sha:blob}]},signal)
assert(graph);const fn=graph.files[0].functions.find(f=>f.name==='BrandLogo');assert(fn)
const original=source.slice(fn.start,fn.end),replacement=original.replace('>OurStudio</span>','>OurStudio Preview Fixture</span>').replace('text-[22px]','text-[18px]').replace('gap-2.5','gap-[12px]');assert.notEqual(replacement,original)
const intent={schema:'ourstudio.source-leaf-replacement.v1',edits:[{id:fn.id,code:replacement}]}
const vite=await createServer({cacheDir:join(dir,'vite'),server:{host:'127.0.0.1',port:0,hmr:false}});await vite.listen()
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
try{
 const page=await browser.newPage(),workers=[],external=[],errors=[],base='http://127.0.0.1:'+vite.httpServer.address().port
 page.setDefaultTimeout(180000);page.on('worker',w=>workers.push(w.url()));page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():(external.push(r.request().url()),r.abort()))
 await page.goto(base+'/tests/source-leaf-graph-operation-fixture.html');await page.waitForFunction(()=>typeof window.runSourceLeafOperation==='function')
 const {record}=await page.evaluate(input=>window.runSourceLeafOperation(input),{graph,intent,source,blob,path})
 assert.equal(workers.filter(x=>x.includes('dojoLeafAssignment.worker')).length,1)
 assert.equal(record.binding.worker.workerObserved,true)
 let currentManifest=manifest;const read=async()=>currentManifest,compile=createLocalSourceLeafQualifier(deps,read,materialize)
 const receipt=await compile(record.candidate,signal);assert.equal(receipt?.status,'clean')
 const request={schema:'ourstudio.compiled-home-preview-request.v1',explicit:true,candidate:record.candidate,before:record.before,binding:record.binding,receipt}
 assert(await validCompiledHomeRequest('fixture-owner',request));assert.equal(await validCompiledHomeRequest('other-owner',request),false)
 const preview=createLocalCompiledHomePreview(deps,read,materialize)
 currentManifest={...manifest,revision:'f'.repeat(40)};assert.equal(await preview('fixture-owner',request,signal),null);currentManifest=manifest
 const result=await preview('fixture-owner',request,signal);assert(result);assert(result.markup.includes('OurStudio Preview Fixture'));assert.notEqual(result.markupDigest,result.baselineMarkupDigest);assert.notEqual(result.cssDigest,result.baselineCssDigest);assert.equal(result.stylesheet.markupDigest,result.markupDigest);assert(result.stylesheet.css.includes('font-size: 18px;'));assert(result.stylesheet.css.includes('gap: 12px;'));assert(result.stylesheet.css.includes('data:font/ttf;base64,'));assert.deepEqual(await readCompiledHomePreview(result,request),result)
 assert.equal(await readCompiledHomePreview({...result,markup:result.markup+'forged'},request),null)
 assert.equal(await readCompiledHomePreview({...result,stylesheet:{...result.stylesheet,css:result.stylesheet.css+'/* forged */'}},request),null)
 assert.equal(await readCompiledHomePreview({...result,stylesheet:{...result.stylesheet,css:'@import url(https://invalid.example/x);'+result.stylesheet.css}},request),null)
 assert.equal(await readCompiledHomePreview({...result,stylesheet:undefined},request),null)
 await page.evaluate(async ({markup,css})=>{const {staticCompiledHomeDocument}=await import('/src/staticCompiledHomeDocument.ts');const iframe=document.createElement('iframe');iframe.setAttribute('sandbox','');iframe.title='Exact compiled unpublished Home';iframe.srcdoc=staticCompiledHomeDocument(markup+'<script>throw Error("unsafe")</script><iframe src="https://invalid.example"></iframe><img src="https://invalid.example/x"><a href="https://invalid.example">link</a>',css);document.body.append(iframe)},{markup:result.markup,css:result.stylesheet.css})
 const iframe=page.frameLocator('iframe[title="Exact compiled unpublished Home"]');await iframe.getByText('OurStudio Preview Fixture',{exact:true}).waitFor();assert.equal(await iframe.locator('script, iframe[src], img[src^="https:"], a[href]').count(),0);const computed=await iframe.locator('[data-el=source-home-brand]').evaluate(el=>({fontSize:getComputedStyle(el).fontSize,gap:getComputedStyle(el.parentElement).gap}));assert.deepEqual(computed,{fontSize:'18px',gap:'12px'});assert.equal(await page.locator('iframe[title]').getAttribute('sandbox'),'')
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);assert.equal(readFileSync(join(baseline.root,path),'utf8'),source)
 console.log('PASS actual Neo worker, confined exact candidate recompile + static Home SSR, changed BrandLogo and exact Tailwind CSS font/gap rendered in scriptless CSP iframe, owner/source and tampered proof rejected, no network/source/publication writes.',JSON.stringify({revision,tree,candidate:result.candidateDigest,preview:result.previewDigest,markupBytes:Buffer.byteLength(result.markup),cssBytes:Buffer.byteLength(result.stylesheet.css),cssDigest:result.cssDigest,computed}))
}finally{await browser.close();await vite.close();baseline.close();rmSync(dir,{recursive:true,force:true})}
