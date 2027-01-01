import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createServer} from 'vite'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,realpathSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {buildExactSourceModuleGraph} from '../src/server/sourceModuleGraphReader.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=realpathSync(mkdtempSync(join(tmpdir(),'source-leaf-op-fixture-'))),path='src/components/Value.ts',source='export const base = 1\nexport function makeValue(){return base+2}\n',revision='a'.repeat(40),tree='b'.repeat(40),blob=createHash('sha1').update('blob '+Buffer.byteLength(source)+'\0'+source).digest('hex')
mkdirSync(join(dir,'src/components'),{recursive:true});writeFileSync(join(dir,path),source)
const graph=buildExactSourceModuleGraph(dir,{revision,tree,files:[{path,sha:blob,mode:'100644'}]},new AbortController().signal)
assert(graph);const fn=graph.files[0].functions.find(f=>f.name==='makeValue');assert(fn)
const intent={schema:'ourstudio.source-leaf-replacement.v1',edits:[{id:fn.id,code:'export function makeValue(){return base+7}'}]}
const vite=await createServer({cacheDir:'.vite-source-leaf-op-fixture',server:{host:'127.0.0.1',port:0,hmr:false}});await vite.listen()
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
try{
 const page=await browser.newPage(),workers=[],external=[],errors=[],writes=[],base='http://127.0.0.1:'+vite.httpServer.address().port
 page.setDefaultTimeout(120000);page.on('worker',w=>workers.push(w.url()));page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.method()!=='GET')writes.push(r.url())})
 await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():(external.push(r.request().url()),r.abort()))
 await page.goto(base+'/tests/source-leaf-graph-operation-fixture.html');await page.waitForFunction(()=>typeof window.runSourceLeafOperation==='function')
 const out=await page.evaluate(input=>window.runSourceLeafOperation(input),{graph,intent,source,blob,path})
 assert(out.invalid&&out.wrong&&out.staleReviewed&&out.staleGraph&&out.staleSource&&out.forgedRejected&&out.stale&&out.ownerIsolated);assert.equal(out.preDispatch,0)
 const {record,events}=out,b=record.binding,e=record.candidate.edits[0]
 assert.equal(e.id,fn.id);assert.equal(record.before[e.id],source.slice(fn.start,fn.end));assert.equal(e.replacement,intent.edits[0].code);assert.equal(record.receipt,undefined)
 assert.equal(b.leaf,'matrix-v5-456');assert.equal(b.status,'candidate-verified-not-compiled');assert.equal(b.worker.workerObserved,true);assert.equal(events.filter(x=>x.state==='running').length,1);assert.equal(events.filter(x=>x.state==='verified').length,1)
 assert.equal(workers.filter(x=>x.includes('dojoLeafAssignment.worker')).length,1);assert.equal(b.rollups.at(-1).id,'site-root');assert.deepEqual(out.preserved,record)
 await page.reload();await page.waitForFunction(()=>typeof window.recoverSourceLeafOperation==='function');assert.deepEqual(await page.evaluate(d=>window.recoverSourceLeafOperation(d),b.candidateDigest),record)
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(writes,[])
 console.log('PASS exact atomic graph source replacement → 1 actual Neo source worker → independent scheduler receipt rehash, encrypted candidate readback/reload, stale/forged/wrong-owner rejection, no compile/publication or network writes')
}finally{await browser.close();await vite.close();rmSync(dir,{recursive:true,force:true})}
