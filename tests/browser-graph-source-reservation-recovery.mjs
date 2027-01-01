import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {createServer} from 'vite'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,realpathSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import express from 'express'
import {createAdminRouter} from '../src/server/adminRoutes.ts'
import {createOwnerCiPort} from '../src/server/githubOwnerCi.ts'
import {buildExactSourceModuleGraph} from '../src/server/sourceModuleGraphReader.ts'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=realpathSync(mkdtempSync(join(tmpdir(),'source-reservation-recovery-'))),path='src/components/Title.tsx',source='declare global {namespace JSX {interface IntrinsicElements {h1: any}}}\nexport function Title(){return <h1 className="font-normal text-sm">Hello</h1>}\n',expected=source.replace('font-normal','font-bold'),sha=s=>createHash('sha256').update(s).digest('hex'),blob=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex'),revision='a'.repeat(40),tree='b'.repeat(40),commit='c'.repeat(40)
mkdirSync(join(dir,dirname(path)),{recursive:true});writeFileSync(join(dir,path),source)
const graph=buildExactSourceModuleGraph(dir,{revision,tree,files:[{path,mode:'100644',sha:blob(source)}]},new AbortController().signal),fn=graph.files[0].functions.find(f=>f.name==='Title'),intent={schema:'ourstudio.source-leaf-replacement.v1',edits:[{id:fn.id,code:source.slice(fn.start,fn.end).replace('font-normal','font-bold')}]}
const rows=new Map(),store={get:async p=>rows.get(p)??null,transaction:async fn=>fn({get:async p=>rows.get(p)??null,set:(p,v)=>rows.set(p,v),create:(p,v)=>{assert(!rows.has(p));rows.set(p,v)}})}
const repo='wwwourstudio/ourstudio-3',repoId=1514777180,actor='fixture-ci[bot]',grant={token:'synthetic-only',actor,repositoryId:repoId,permissions:{actions:'write',contents:'read',metadata:'read'},expiresAt:Date.now()+600000}
let ready=false,available=true,legacy=false,providerPosts=0,branchPosts=0,mainPosts=0,statusGets=0,rid=''
const provider=async(input,init)=>{const u=new URL(String(input)),p=u.pathname.replace('/repos/'+repo,'');assert.equal(u.origin,'https://api.github.com')
 if(p==='/git/ref/heads/main')return Response.json({ref:'refs/heads/main',object:{type:'commit',sha:revision}})
 if(p.endsWith('/dispatches')){providerPosts++;rid=JSON.parse(init.body).inputs.request_id;return new Response(null,{status:204})}
 if(p.endsWith('/runs'))return Response.json({workflow_runs:ready?[{id:123,repository:{id:repoId,full_name:repo},event:'workflow_dispatch',head_branch:'main',head_sha:revision,actor:{login:actor},display_title:'Qualify source static-class '+rid,path:'.github/workflows/qualify-source.yml',html_url:'https://github.com/'+repo+'/actions/runs/123',status:'completed',conclusion:'success'}]:[]})
 if(p.endsWith('/jobs'))return Response.json({jobs:[{name:'qualify',run_id:123,head_sha:revision,status:'completed',conclusion:'success',steps:['Install exact locked dependencies','Run bounded Neo leaf and independent checks without write credentials'].map(name=>({name,status:'completed',conclusion:'success'}))},{name:'promote_candidate',run_id:123,head_sha:revision,status:'completed',conclusion:'success',steps:[{name:'Create exact verified candidate branch',status:'completed',conclusion:'success'}]}]})
 if(p==='/git/ref/heads/dojo/source-'+rid.slice(0,32))return Response.json({ref:'refs/heads/dojo/source-'+rid.slice(0,32),object:{type:'commit',sha:commit}})
 if(p==='/git/commits/'+revision)return Response.json({sha:revision,tree:{sha:tree}})
 if(p==='/git/commits/'+commit)return Response.json({sha:commit,parents:[{sha:revision}]})
 if(p==='/compare/'+revision+'...'+commit)return Response.json({ahead_by:1,behind_by:0,merge_base_commit:{sha:revision},commits:[{sha:commit}],files:[{filename:path,status:'modified',sha:blob(expected)}]})
 if(p==='/contents/'+path){const text=u.searchParams.get('ref')===revision?source:expected;return Response.json({type:'file',path,encoding:'base64',content:Buffer.from(text).toString('base64'),sha:blob(text)})}
 throw Error('Unexpected synthetic provider request '+p)
}
const ownerCi=createOwnerCiPort({uid:'fixture-owner',root:'fixture',store,grant:async()=>available?grant:null,fetcher:provider})
const app=express(),authority={mode:'fixture',dedicatedAdminUid:'fixture-owner',readPlatformEvidence:async()=>[],ownerCi,async authenticate(token){return token==='fixture-owner'?{uid:'fixture-owner',verified:true,platformAdmin:true}:null}}
app.use('/api/admin',createAdminRouter(authority));const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r))
const tokenUser="export const auth={currentUser:{uid:'fixture-owner',emailVerified:true,getIdTokenResult:async()=>({token:'fixture-owner',claims:{platformAdmin:true}})}};export const db={};export const firebaseTarget={mode:'staging',draftStorage:'firebase-owner-direct',config:{projectId:'fixture',firestoreDatabaseId:'(default)'}}"
const vite=await createServer({cacheDir:join(dir,'vite'),server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'fixture-owner-transport',enforce:'pre',transform(code,id){if(id.endsWith('/src/firebase.ts'))return tokenUser;if(id.endsWith('/src/firebaseOwnerAdminGraph.ts'))return "export const checkOwnerAdminGraphAccess=async u=>u.uid==='fixture-owner'";if(id.endsWith('/src/ownerSourceCiClient.ts'))return code.replace("location.origin!=='https://ourstudio.world'","!location.origin.startsWith('http://127.0.0.1:')")}}]});await vite.listen()
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
try{
 const page=await browser.newPage(),workers=[],errors=[],base='http://127.0.0.1:'+vite.httpServer.address().port;page.setDefaultTimeout(60000);page.on('worker',w=>workers.push(w.url()));page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(u.origin===base)return r.continue();const reply=(value,status=200)=>r.fulfill({status,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,OPTIONS','content-type':'application/json'},body:JSON.stringify(value)})
 if(u.origin==='https://api.github.com'&&q.method()==='GET'){const p=u.pathname.replace('/repos/'+repo,'');if(p==='/git/ref/heads/main')return reply({ref:'refs/heads/main',object:{type:'commit',sha:revision}});if(p==='/git/commits/'+revision)return reply({sha:revision,tree:{sha:tree}});if(p==='/git/trees/'+tree)return reply({sha:tree,truncated:false,tree:[{path,type:'blob',mode:'100644',sha:blob(source),size:Buffer.byteLength(source)}]});if(p==='/git/blobs/'+blob(source))return reply({sha:blob(source),encoding:'base64',size:Buffer.byteLength(source),content:Buffer.from(source).toString('base64')});throw Error('Unexpected public fixture source route '+p)}
 if(u.origin==='http://127.0.0.1:8796'){if(q.method()==='OPTIONS')return reply({});const p=u.pathname;if(p.endsWith('/run')&&q.method()==='GET'){statusGets++;if(legacy)return reply({error:'Source request unavailable.'},404)}if(q.method()==='POST'){if(p.endsWith('/publish'))mainPosts++;else branchPosts++}
 const response=await fetch('http://127.0.0.1:'+server.address().port+p+u.search,{method:q.method(),headers:{Authorization:q.headers().authorization,'Content-Type':'application/json'},...(q.method()==='POST'?{body:q.postData()}:{})});return reply(await response.json(),response.status)}
 return r.abort()})
 const url=base+'/tests/source-leaf-graph-operation-fixture.html';await page.goto(url);await page.waitForFunction(()=>typeof window.runSourceLeafOperation==='function')
 const {record}=await page.evaluate(input=>window.runSourceLeafOperation(input),{graph,intent,source,blob:blob(source),path});assert.equal(workers.filter(w=>w.includes('dojoLeafAssignment.worker')).length,1)
 const edit=record.candidate.edits[0],candidate=source.slice(0,edit.start)+edit.replacement+source.slice(edit.end);assert.equal(candidate,expected)
 // Linux fixture executes its own real noEmit for the exact candidate; the separate
 // production Mac confinement port is not represented as qualified by this test.
 writeFileSync(join(dir,path),candidate);writeFileSync(join(dir,'tsconfig.json'),JSON.stringify({compilerOptions:{noEmit:true,strict:true,types:[],jsx:'preserve',target:'ES2022'},include:[path]}));const output=execFileSync(process.execPath,[realpathSync('node_modules/typescript/bin/tsc'),'--project',join(dir,'tsconfig.json')],{encoding:'utf8'})
 const digest=record.binding.candidateDigest,receipt={schema:'ourstudio.source-leaf-compile.v1',revision,tree,candidateDigest:digest,status:'clean',total:0,diagnostics:[],outputDigest:sha(output+'\0'),sourceChanged:false}
 const mount=(receipt)=>page.evaluate(async ({graph,digest,receipt})=>{const {mountRecovery}=await import('/tests/graph-source-recovery-ui.tsx');await mountRecovery(graph,digest,receipt)},{graph,digest,receipt})
 await mount(receipt)
 const review=()=>page.getByRole('button',{name:'Review GitHub candidate branch'}).click(),confirm=page.getByRole('button',{name:'Confirm and qualify branch'}),check=page.getByRole('button',{name:'Check branch progress'}),verified=page.getByText('Candidate branch verified. Nothing published.',{exact:true}),reopen=async()=>{await page.getByRole('button',{name:'Collapse task'}).click();await page.getByRole('button',{name:'Reopen task'}).click();await review()}
 legacy=true;await review();await page.getByText(/reservation absence is not verified/).waitFor();assert.equal(await confirm.count(),0);assert.equal(branchPosts,0);legacy=false
 await check.click();await confirm.waitFor();assert.equal(branchPosts,0);await confirm.click();await page.getByText('GitHub accepted-not-confirmed. Check progress.',{exact:true}).waitFor();assert.equal(branchPosts,1);assert.equal(providerPosts,1)
 await reopen();await check.waitFor();assert.equal(await confirm.count(),0);assert.equal(branchPosts,1)
 available=false;await check.click();await page.getByText(/reservation absence is not verified/).waitFor();assert.equal(await confirm.count(),0);available=true;ready=true;await check.click();await verified.waitFor();assert.equal(await confirm.count(),0);await page.getByRole('button',{name:'Review main publication'}).waitFor()
 await reopen();await verified.waitFor();assert.equal(branchPosts,1);assert.equal(mainPosts,0)
 await page.reload();await mount();await review();await verified.waitFor();assert.equal(await confirm.count(),0);assert.equal(branchPosts,1);assert.equal(providerPosts,1);assert.equal(mainPosts,0)
 const priorGets=statusGets;await page.getByRole('button',{name:'Change Matrix scope'}).click();await page.getByRole('button',{name:'Reopen task'}).click();await review();await page.getByRole('alert').waitFor();assert.equal(await confirm.count(),0);assert.equal(statusGets,priorGets);assert.equal(mainPosts,0);assert.deepEqual(errors,[])
 console.log('PASS actual graph-bound browser review, exact absence and legacy ambiguity, explicit one dispatch, pending/verified recovery after collapse/reopen and browser reload, provider unavailable and stale Matrix blocked; zero main writes',JSON.stringify({branchPosts,providerPosts,mainPosts,statusGets,digest}))
}finally{await browser.close();await vite.close();await new Promise(r=>server.close(r));rmSync(dir,{recursive:true,force:true})}
