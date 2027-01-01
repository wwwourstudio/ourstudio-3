import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {createServer} from 'vite'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,realpathSync,symlinkSync,copyFileSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {buildExactSourceModuleGraph} from '../src/server/sourceModuleGraphReader.ts'
import {createLocalSourceLeafQualifier} from '../src/server/localSourceLeafQualifier.ts'
import {createProtectedGitSource} from '../src/server/protectedGitSource.ts'
import {createOwnerCiPort} from '../src/server/githubOwnerCi.ts'
import {deriveCandidate,promoteCandidate,readQualification} from '../scripts/promote-owner-ci-candidate.mjs'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=realpathSync(mkdtempSync(join(tmpdir(),'graph-source-handoff-'))),repo=join(dir,'repository'),privateDir=join(dir,'private'),deps=realpathSync('node_modules'),script=realpathSync('scripts/qualify-owner-source.ts')
const path='src/components/Title.tsx',source='export function Title(){return <h1 className="font-normal text-sm">Hello</h1>}\n',expected=source.replace('font-normal','font-bold'),sha=b=>createHash('sha256').update(b).digest('hex')
mkdirSync(join(repo,'src/components'),{recursive:true});mkdirSync(privateDir,{mode:0o700});mkdirSync(join(repo,'src/extra'))
writeFileSync(join(repo,path),source)
for(let i=0;i<1001;i++)writeFileSync(join(repo,'src/extra',i+'.css'),'.fixture-'+i+'{opacity:1}\n')
writeFileSync(join(repo,'.gitignore'),'node_modules\n')
writeFileSync(join(repo,'package.json'),JSON.stringify({name:'fixture',private:true,type:'module',scripts:{lint:'tsc --noEmit',test:'node --test fixture.test.mjs',build:'esbuild src/components/Title.tsx --bundle --external:react --external:react/jsx-runtime --format=esm --log-level=error >/dev/null'}}))
writeFileSync(join(repo,'fixture.test.mjs'),"import assert from 'node:assert/strict';import {test} from 'node:test';import {readFileSync} from 'node:fs';import {transformSync} from 'esbuild';test('real TSX candidate transform',()=>{const text=readFileSync('src/components/Title.tsx','utf8');const output=transformSync(text,{loader:'tsx'}).code;assert(output.includes('className'));assert(output.includes('Hello'));assert(output.includes('font-bold'));});")
writeFileSync(join(repo,'tsconfig.json'),JSON.stringify({compilerOptions:{jsx:'react-jsx',module:'ESNext',moduleResolution:'Bundler',target:'ES2022',skipLibCheck:true,strict:true},include:['src/components/*.tsx']}))
copyFileSync(join(dirname(deps),'package-lock.json'),join(repo,'package-lock.json'));symlinkSync(deps,join(repo,'node_modules'))
const git=(...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8',env:{...process.env,GIT_AUTHOR_NAME:'Fixture',GIT_AUTHOR_EMAIL:'fixture@example.invalid',GIT_COMMITTER_NAME:'Fixture',GIT_COMMITTER_EMAIL:'fixture@example.invalid',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null'}}).trim()
git('init','-b','main');git('remote','add','origin','https://github.com/wwwourstudio/ourstudio-3.git');git('add','.');git('commit','-m','Exact disposable source')
const revision=git('rev-parse','HEAD'),tree=git('rev-parse','HEAD^{tree}'),blob=git('rev-parse','HEAD:'+path),files=git('ls-tree','-r','HEAD').split('\n').map(line=>{const [meta,path]=line.split('\t'),[mode,type,sha]=meta.split(' ');assert.equal(type,'blob');return {path,mode,sha}}),manifest={revision,tree,files}
assert.equal(createProtectedGitSource({checkout:repo,revision,proposalDirectory:privateDir,mode:'fixture'}).project().files.length,1002)
const sourceRoot=join(dir,'graph');mkdirSync(join(sourceRoot,dirname(path)),{recursive:true});writeFileSync(join(sourceRoot,path),source)
const graph=buildExactSourceModuleGraph(sourceRoot,{revision,tree,files:[{path,mode:'100644',sha:blob}]},new AbortController().signal)
const fn=graph.files[0].functions.find(x=>x.name==='Title'),intent={schema:'ourstudio.source-leaf-replacement.v1',edits:[{id:fn.id,code:source.slice(fn.start,fn.end).replace('font-normal','font-bold')}]}
const tar=join(dir,'snapshot.tar');git('archive','--output='+tar,'HEAD')
function materialize(){const root=realpathSync(mkdtempSync(join(dir,'isolated-')));execFileSync('/usr/bin/tar',['-xf',tar,'-C',root]);symlinkSync(deps,join(root,'node_modules'));return {root,close:()=>rmSync(root,{recursive:true,force:true})}}
const vite=await createServer({cacheDir:join(dir,'vite'),server:{host:'127.0.0.1',port:0,hmr:false}});await vite.listen()
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
try{
 const page=await browser.newPage(),workers=[],external=[],base='http://127.0.0.1:'+vite.httpServer.address().port;page.on('worker',w=>workers.push(w.url()));page.setDefaultTimeout(180000)
 await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():(external.push(r.request().url()),r.abort()))
 await page.goto(base+'/tests/source-leaf-graph-operation-fixture.html');await page.waitForFunction(()=>typeof window.runSourceLeafOperation==='function')
 const {record}=await page.evaluate(input=>window.runSourceLeafOperation(input),{graph,intent,source,blob,path});assert.equal(workers.filter(x=>x.includes('dojoLeafAssignment.worker')).length,1)
 const receipt=await createLocalSourceLeafQualifier(deps,async()=>manifest,materialize)(record.candidate,new AbortController().signal);assert.equal(receipt?.status,'clean')
 const rows=new Map(),store={get:async p=>rows.get(p)??null,transaction:async fn=>fn({get:async p=>rows.get(p)??null,set:(p,v)=>rows.set(p,v),create:(p,v)=>{assert(!rows.has(p));rows.set(p,v)}})}
 const repoId=1514777180,repoName='wwwourstudio/ourstudio-3',actor='fixture-ci[bot]',runId=123,runUrl='https://github.com/'+repoName+'/actions/runs/'+runId
 let posts=0,rid='',qualification=null,branch='',commit='',nextTree='',branchMade=false
 const provider=async(input,init)=>{
  const u=new URL(String(input));assert.equal(u.origin,'https://api.github.com');const p=u.pathname.replace('/repos/'+repoName,''),method=init?.method??'GET',body=init?.body?JSON.parse(init.body):null
  if(p==='/git/ref/heads/main')return Response.json({ref:'refs/heads/main',object:{type:'commit',sha:git('rev-parse','main')}})
  if(!p)return Response.json({id:repoId,full_name:repoName,default_branch:'main'})
  if(p.endsWith('/dispatches')){posts++;rid=body.inputs.request_id;branch='dojo/source-'+rid.slice(0,32);assert.deepEqual(body.inputs,{recipe:'static-class',base:revision,request_id:rid,source_path:path,source_before:'font-normal text-sm',source_after:'font-bold text-sm',candidate_branch:true})
   const log=execFileSync(process.execPath,['--import',realpathSync('node_modules/tsx/dist/loader.mjs'),script,revision,'static-class'],{cwd:repo,env:{...process.env,GITHUB_ACTIONS:'true',REQUEST_ID:rid,CANDIDATE_BRANCH:'true',SOURCE_LABEL_PATH:path,SOURCE_LABEL_BEFORE:body.inputs.source_before,SOURCE_LABEL_AFTER:body.inputs.source_after},encoding:'utf8',timeout:120000});qualification=JSON.parse(log);assert(readQualification(qualification,revision));assert(deriveCandidate(Buffer.from(source),qualification).equals(Buffer.from(expected)))
   await promoteCandidate({receipt:qualification,base:revision,requestId:rid,candidate:Buffer.from(expected),token:'synthetic-only',fetcher:provider});return new Response(null,{status:204})
  }
  if(p.endsWith('/runs'))return Response.json({workflow_runs:[{id:runId,repository:{id:repoId,full_name:repoName},event:'workflow_dispatch',head_branch:'main',head_sha:revision,actor:{login:actor},display_title:'Qualify source static-class '+rid,path:'.github/workflows/qualify-source.yml',html_url:runUrl,status:'completed',conclusion:'success'}]})
  if(p.endsWith('/jobs'))return Response.json({jobs:[{name:'qualify',run_id:runId,head_sha:revision,status:'completed',conclusion:'success',steps:['Install exact locked dependencies','Run bounded Neo leaf and independent checks without write credentials'].map(name=>({name,status:'completed',conclusion:'success'}))},{name:'promote_candidate',run_id:runId,head_sha:revision,status:'completed',conclusion:'success',steps:[{name:'Create exact verified candidate branch',status:'completed',conclusion:'success'}]}]})
  if(p==='/git/ref/heads/'+branch)return branchMade?Response.json({ref:'refs/heads/'+branch,object:{type:'commit',sha:git('rev-parse',branch)}}):new Response(null,{status:404})
  if(p==='/git/blobs'&&method==='POST'){assert(Buffer.from(body.content,'base64').equals(Buffer.from(expected)));const f=join(dir,'blob');writeFileSync(f,expected);return Response.json({sha:git('hash-object','-w',f)},{status:201})}
  if(p==='/git/trees'&&method==='POST'){assert.equal(body.base_tree,tree);assert.deepEqual(body.tree.map(x=>x.path),[path]);git('update-index','--cacheinfo','100644,'+body.tree[0].sha+','+path);nextTree=git('write-tree');git('reset','--mixed','HEAD');return Response.json({sha:nextTree},{status:201})}
  if(p==='/git/commits'&&method==='POST'){assert.equal(body.tree,nextTree);assert.deepEqual(body.parents,[revision]);commit=git('commit-tree',nextTree,'-p',revision,'-m','Fixture verified candidate');return Response.json({sha:commit},{status:201})}
  if(p==='/git/refs'&&method==='POST'){assert.deepEqual(body,{ref:'refs/heads/'+branch,sha:commit});git('update-ref',body.ref,body.sha,'0'.repeat(40));branchMade=true;return Response.json({ref:body.ref,object:{sha:commit}},{status:201})}
  if(p==='/git/commits/'+revision)return Response.json({sha:revision,tree:{sha:tree}})
  if(p==='/git/commits/'+commit)return Response.json({sha:commit,tree:{sha:git('rev-parse',commit+'^{tree}')},parents:[{sha:git('rev-parse',commit+'^')}]})
  if(p==='/compare/'+revision+'...'+commit){assert.equal(git('diff','--name-only',revision,commit),path);return Response.json({status:'ahead',ahead_by:1,behind_by:0,merge_base_commit:{sha:revision},commits:[{sha:commit}],files:[{filename:path,status:'modified',sha:git('rev-parse',commit+':'+path)}]})}
  if(p==='/contents/'+path){const rev=u.searchParams.get('ref'),text=execFileSync('git',['-C',repo,'show',rev+':'+path]);return Response.json({type:'file',path,encoding:'base64',content:text.toString('base64'),sha:git('rev-parse',rev+':'+path)})}
  throw Error('Unexpected provider request '+p)
 }
 const port=createOwnerCiPort({uid:'fixture-owner',root:'fixture',store,grant:async()=>({token:'synthetic-only',actor,repositoryId:repoId,permissions:{actions:'write',contents:'read',metadata:'read'},expiresAt:Date.now()+60000}),fetcher:provider})
 await page.exposeFunction('fixtureDispatch',async review=>{assert.equal(review.afterFileDigest,sha(expected));return port.dispatch({recipe:'static-class',label:review.request,base:review.sourceRevision,candidateBranch:true},async()=>true)})
 const result=await page.evaluate(input=>window.runGraphHandoff(input),{graph,source,blob,path,receipt})
 assert(result.forged&&result.stale);assert.equal(posts,1);assert.equal(result.review.afterFileDigest,qualification.candidateSha256);assert.equal(result.run.state,'accepted-not-confirmed')
 const final=await port.status(revision,result.review.requestId);assert.equal(final.state,'candidate-branch-verified');assert.equal(final.commit,commit);assert.equal(git('rev-parse','main'),revision);assert.equal(git('status','--porcelain'),'');assert.equal(readFileSync(join(repo,path),'utf8'),source);assert.equal(git('show',commit+':'+path),expected.trim());assert.deepEqual(external,[])
 console.log('PASS real browser Neo exact font class leaf, encrypted archive, owner-local confined noEmit, actual >1000-file Git-backed existing CI qualification (typecheck/tests/build), exact disposable nonforce branch creation and existing independent status readback; stale/forged review refused; no external writes/main changes.',JSON.stringify({files:1002,revision,tree,candidateDigest:result.review.candidateDigest,reviewDigest:result.review.reviewDigest,ciChecks:qualification.checks,branch,commit}))
}finally{await browser.close();await vite.close();rmSync(dir,{recursive:true,force:true})}
