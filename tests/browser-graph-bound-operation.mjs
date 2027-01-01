import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {realpathSync,mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,symlinkSync,existsSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import {createServer} from 'vite'
import {buildExactSourceModuleGraph} from '../src/server/sourceModuleGraphReader.ts'
import {createLocalSourceModuleCreationQualifier} from '../src/server/localSourceModuleCreation.ts'
import {newModuleIdentity} from '../src/sourceModuleCreation.ts'
import {verifyComponentModelOutput} from '../src/componentModelSynthesis.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const sha=s=>createHash('sha256').update(s).digest('hex'),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const deps=realpathSync('node_modules'),root=realpathSync(mkdtempSync(join(tmpdir(),'neo-model-compile-')))
const path='src/components/Existing.ts',source='export const existing = 1\n',files={[path]:Buffer.from(source),'package-lock.json':readFileSync(join(dirname(deps),'package-lock.json')),'tsconfig.json':Buffer.from(JSON.stringify({compilerOptions:{target:'ES2022',module:'ESNext',moduleResolution:'bundler',strict:true,types:[],skipLibCheck:true},include:['src/**/*.ts']}))}
const revision='a'.repeat(40),tree='b'.repeat(40),manifest={revision,tree,files:Object.entries(files).map(([path,b])=>({path,sha:blob(b),mode:'100644'}))}
let materialized='';const materialize=async()=>{const dir=realpathSync(mkdtempSync(join(root,'snapshot-')));materialized=dir;mkdirSync(join(dir,'src/components'),{recursive:true});for(const [p,b] of Object.entries(files))writeFileSync(join(dir,p),b);symlinkSync(deps,join(dir,'node_modules'));return {root:dir,close:()=>rmSync(dir,{recursive:true,force:true})}}
const signal=new AbortController().signal,initial=await materialize(),graph=buildExactSourceModuleGraph(initial.root,manifest,signal);initial.close();assert(graph)
const goal={schema:'ourstudio.component-model-goal.v1',name:'ReleaseSummaryCard',heading:'Release summary',rows:[{kind:'text',id:'title',field:'name',label:'Release',fallback:'Untitled'},{kind:'count',id:'issues',field:'issues',label:'Open issues',fallback:'Unknown'},{kind:'state',id:'ready',field:'ready',label:'Status',whenTrue:'Verified',whenFalse:'Pending'},{kind:'text',id:'alias',field:'name',label:'Alias',fallback:'No name'}]}
const intent={goal,importerId:'source-region:'+path+':0'}
const vite=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}});await vite.listen()
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
try{
 const page=await browser.newPage(),errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));const base='http://127.0.0.1:'+vite.httpServer.address().port
 await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():(external.push(r.request().url()),r.abort()))
 await page.goto(base+'/tests/graph-bound-operation-fixture.html');await page.waitForFunction(()=>typeof window.prepareTypedComponentModel==='function')
 const {artifact,starts,natural,unavailable,staleDenied,forgedRejected,staleCompile,forgedCompile}=await page.evaluate(input=>window.prepareTypedComponentModel(input),{graph,intent,source})
 assert.equal(natural.kind,'graph-operation-help');assert(unavailable&&staleDenied&&forgedRejected&&staleCompile&&forgedCompile);assert.equal(artifact.binding.leaf,'design-26');assert.equal(artifact.binding.project,'system:ourstudio');assert.equal(artifact.binding.status,'candidate-verified-not-compiled');assert.equal(artifact.binding.rollups.length,artifact.binding.ancestorIds.length-1);assert.equal(artifact.binding.rollups.at(-1).id,'site-root');assert.deepEqual(starts.map(s=>s.role),['synthesis','artifact','artifact']);assert.equal(new Set(starts.map(s=>s.id)).size,3);assert.equal(artifact.synthesis.workerId,starts[0].id)
 const pending=await page.evaluate(graph=>window.projectBoundOperation({graph}),graph);assert.equal(pending.length,1);assert.match(pending[0].sublabel,/compile pending/);assert.deepEqual(pending[0].requirementIds,['design-26']);assert.equal(pending[0].children.find(n=>n.id.endsWith('/compile')).label,'Exact compile pending');assert.equal(pending[0].children.find(n=>n.id.endsWith('/release')).label,'Not published');assert.deepEqual(await page.evaluate(graph=>window.projectBoundOperation({graph,otherOwner:true}),graph),[]);assert.deepEqual(await page.evaluate(graph=>window.projectBoundOperation({graph,staleMatrix:true}),graph),[]);assert(verifyComponentModelOutput(goal,{path:artifact.candidate.creation.path,content:artifact.candidate.creation.content}));assert.equal(sha(newModuleIdentity(artifact.candidate)),artifact.candidateDigest)
 await page.reload();await page.waitForFunction(()=>typeof window.recoverTypedComponentModel==='function');const recovered=await page.evaluate(()=>window.recoverTypedComponentModel());assert.deepEqual(recovered,artifact)
 const c=artifact.candidate,review={ownerScope:c.ownerScope,revision,tree,path:c.creation.path,importerId:c.importer.id,candidateDigest:artifact.candidateDigest}
 const qualify=createLocalSourceModuleCreationQualifier(deps,async()=>manifest,async()=>review,materialize),receipt=await qualify(c,signal)
 assert(receipt);assert.equal(receipt.status,'clean');assert.equal(receipt.total,0);assert.equal(receipt.candidateDigest,artifact.candidateDigest);assert.equal(receipt.sourceChanged,false);assert.equal(receipt.publishAuthorized,false);assert(!existsSync(materialized))
 const qualified=await page.evaluate(input=>window.projectBoundOperation(input),{graph,receipt,digest:artifact.candidateDigest});assert.equal(qualified.length,1);assert.match(qualified[0].sublabel,/compiled · unpublished/);assert.equal(qualified[0].children.find(n=>n.id.endsWith('/compile')).label,'Exact candidate compiled');assert.equal(qualified[0].children.find(n=>n.id.endsWith('/release')).label,'Not published');await page.evaluate(graph=>window.renderEvidence(graph),graph);await page.getByRole('heading',{name:/Graph operation/}).waitFor();assert.match(await page.locator('#evidence-ui').innerText(),/Exact candidate compiled/);assert.match(await page.locator('#evidence-ui').innerText(),/Not published/);await page.getByRole('button',{name:/Code synthesis/}).click();assert.equal(await page.locator('#evidence-ui').getAttribute('data-opened-id'),'design-26');assert.deepEqual(await page.evaluate(graph=>window.projectBoundOperation({graph:{...graph,revision:'c'.repeat(40)}}),graph),[])
 // Execute the independently matched pure emitted module only as a local test,
 // through the existing TS loader, never through eval or an arbitrary code path.
 const generated=join(root,'ReleaseSummaryCard.ts');writeFileSync(generated,c.creation.content)
 const {buildReleaseSummaryCard}=await import(pathToFileURL(generated).href)
 assert.deepEqual(buildReleaseSummaryCard({name:'  Candidate A  ',issues:3,ready:false}),{heading:'Release summary',rows:[{id:'title',label:'Release',value:'Candidate A',tone:'neutral'},{id:'issues',label:'Open issues',value:'3',tone:'neutral'},{id:'ready',label:'Status',value:'Pending',tone:'warning'},{id:'alias',label:'Alias',value:'Candidate A',tone:'neutral'}]})
 const other=buildReleaseSummaryCard({name:' ',issues:-1,ready:true});assert.equal(other.rows[0].value,'Untitled');assert.equal(other.rows[1].value,'Unknown');assert.equal(other.rows[2].tone,'positive');assert.equal(other.rows[3].value,'No name')
 // A distinct pinned source tree contains a reproducible TypeScript diagnostic.
 const badSource='export const existing: number = "wrong"\n';files[path]=Buffer.from(badSource)
 const badManifest={revision:'d'.repeat(40),tree:'e'.repeat(40),files:Object.entries(files).map(([path,b])=>({path,sha:blob(b),mode:'100644'}))}
 const badSnapshot=await materialize(),badGraph=buildExactSourceModuleGraph(badSnapshot.root,badManifest,signal);badSnapshot.close();assert(badGraph)
 const badIntent={...intent,goal:{...goal,name:'BlockedSummaryCard'}},bad=await page.evaluate(input=>window.prepareTypedComponentModel(input),{graph:badGraph,intent:badIntent,source:badSource})
 const bc=bad.artifact.candidate,badReview={ownerScope:bc.ownerScope,revision:badManifest.revision,tree:badManifest.tree,path:bc.creation.path,importerId:bc.importer.id,candidateDigest:bad.artifact.candidateDigest}
 const badQualifier=createLocalSourceModuleCreationQualifier(deps,async()=>badManifest,async()=>badReview,materialize),badReceipt=await badQualifier(bc,signal);assert(badReceipt);assert.equal(badReceipt.status,'diagnostics');assert(badReceipt.total>0);assert(badReceipt.diagnostics.some(d=>d.code===2322));assert.equal(badReceipt.publishAuthorized,false)
 const blocked=await page.evaluate(input=>window.projectBoundOperation(input),{graph:badGraph,receipt:badReceipt,digest:bad.artifact.candidateDigest});assert.equal(blocked.length,1);assert.equal(blocked[0].status,'error');assert.match(blocked[0].sublabel,/Compiler blocked/);assert(blocked[0].children.find(n=>n.id.endsWith('/compile')).issues.some(i=>i.code==='TS2322'));assert.equal(blocked[0].children.find(n=>n.id.endsWith('/release')).label,'Not published')
 files[path]=Buffer.from(source);assert.deepEqual(errors,[]);assert.deepEqual(external,[])
 assert.equal(files[path].toString(),source)
 console.log('PASS graph-bound typed request → 3 real Neo workers → independent exact source → owner-private encrypted readback → actual pinned compiler clean → independent pure output checks; no external calls or publication')
}finally{await browser.close();await vite.close();rmSync(root,{recursive:true,force:true})}
