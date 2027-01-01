import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {writeFileSync,realpathSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createOwnerCiPort} from '../src/server/githubOwnerCi.ts'
import {pushExactMain,verifyCandidateEvidence,sourcePublishId} from '../scripts/publish-owner-source.mjs'
import {deriveCandidate,promoteCandidate,readQualification} from '../scripts/promote-owner-ci-candidate.mjs'
/** Synthetic GitHub transport: every candidate/check/promotion and main CAS operates on disposable local Git only. */
export function integratedFixtureProvider({dir,repo,path,source,expected,revision,tree,git,script,classBefore,classAfter}){
 const mainHome=mkdtempSync(join(tmpdir(),'integrated-main-cas-')),bare=join(mainHome,'bare'),work=join(mainHome,'work');let mainNow=revision
 const rows=new Map(),store={get:async p=>rows.get(p)??null,transaction:async fn=>fn({get:async p=>rows.get(p)??null,set:(p,v)=>rows.set(p,v),create:(p,v)=>{assert(!rows.has(p));rows.set(p,v)}})}
 const repoId=1514777180,repoName='wwwourstudio/ourstudio-3',actor='fixture-ci[bot]',runId=123,runUrl='https://github.com/'+repoName+'/actions/runs/'+runId
 let posts=0,rid='',qualification=null,branch='',commit='',nextTree='',branchMade=false,mainPosts=0,publishId='',publicationUnknown=false,branchInvalid=false,branchUnknown=false
 const provider=async(input,init)=>{
  const u=new URL(String(input));assert.equal(u.origin,'https://api.github.com');const p=u.pathname.replace('/repos/'+repoName,''),method=init?.method??'GET',body=init?.body?JSON.parse(init.body):null
  if(p==='/git/ref/heads/main')return Response.json({ref:'refs/heads/main',object:{type:'commit',sha:mainNow}})
  if(!p)return Response.json({id:repoId,full_name:repoName,default_branch:'main'})
  if(p==='/actions/workflows/publish-owner-source.yml/dispatches'){mainPosts++;const info=body.inputs;publishId=info.publish_id;const request={base:revision,requestId:rid,runId:123,branch,commit,explicit:true};assert.equal(sourcePublishId(request),publishId);assert.equal(info.candidate_commit,commit);assert.equal(info.candidate_source_branch,branch);assert.equal(mainNow,revision)
   const log=execFileSync(process.execPath,['--import',realpathSync('node_modules/tsx/dist/loader.mjs'),script,revision,'static-class'],{cwd:repo,env:{...process.env,GITHUB_ACTIONS:'true',REQUEST_ID:rid,CANDIDATE_BRANCH:'true',SOURCE_LABEL_PATH:path,SOURCE_LABEL_BEFORE:classBefore,SOURCE_LABEL_AFTER:classAfter},encoding:'utf8',timeout:120000});const requalification=JSON.parse(log);assert.equal(requalification.candidateSha256,qualification.candidateSha256);assert.equal(requalification.patchSha256,qualification.patchSha256)
   const get=async suffix=>(await provider('https://api.github.com/repos/'+repoName+suffix)).json()
   assert(verifyCandidateEvidence({repo:await get(''),run:(await get('/actions/workflows/qualify-source.yml/runs')).workflow_runs[0],jobs:await get('/actions/runs/123/jobs'),mainRef:await get('/git/ref/heads/main'),branchRef:await get('/git/ref/heads/'+branch),c:await get('/git/commits/'+commit),compare:await get('/compare/'+revision+'...'+commit),before:await get('/contents/'+path+'?ref='+revision),after:await get('/contents/'+path+'?ref='+commit)},request,requalification,actor).equals(Buffer.from(expected)))
   execFileSync('git',['init','--bare',bare]);execFileSync('git',['--git-dir='+bare,'fetch',repo,'refs/heads/main:refs/heads/main']);execFileSync('git',['clone','--shared',repo,work]);execFileSync('git',['-C',work,'remote','set-url','origin',bare]);const main=pushExactMain({root:work,request,mode:'fixture',token:undefined});assert.equal(main.main,commit);mainNow=execFileSync('git',['--git-dir='+bare,'rev-parse','refs/heads/main']).toString().trim();return new Response(null,{status:204})
  }
  if(p.endsWith('/dispatches')){posts++;rid=body.inputs.request_id;branch='dojo/source-'+rid.slice(0,32);assert.deepEqual(body.inputs,{recipe:'static-class',base:revision,request_id:rid,source_path:path,source_before:classBefore,source_after:classAfter,candidate_branch:true})
   const log=execFileSync(process.execPath,['--import',realpathSync('node_modules/tsx/dist/loader.mjs'),script,revision,'static-class'],{cwd:repo,env:{...process.env,GITHUB_ACTIONS:'true',REQUEST_ID:rid,CANDIDATE_BRANCH:'true',SOURCE_LABEL_PATH:path,SOURCE_LABEL_BEFORE:body.inputs.source_before,SOURCE_LABEL_AFTER:body.inputs.source_after},encoding:'utf8',timeout:120000});qualification=JSON.parse(log);assert(readQualification(qualification,revision));assert(deriveCandidate(Buffer.from(source),qualification).equals(Buffer.from(expected)))
   await promoteCandidate({receipt:qualification,base:revision,requestId:rid,candidate:Buffer.from(expected),token:'synthetic-only',fetcher:provider});return new Response(null,{status:204})
  }
  if(p==='/actions/workflows/publish-owner-source.yml/runs')return Response.json({workflow_runs:mainPosts&&!publicationUnknown?[{id:456,repository:{id:repoId,full_name:repoName},event:'workflow_dispatch',head_branch:'main',head_sha:revision,actor:{login:actor},triggering_actor:{login:actor},display_title:'Publish source '+publishId,path:'.github/workflows/publish-owner-source.yml',html_url:'https://github.com/'+repoName+'/actions/runs/456',status:'completed',conclusion:'success'}]:[]})
  if(p==='/actions/runs/456/jobs')return Response.json({jobs:[{name:'requalify',steps:['Install exact locked dependencies','Repeat independent source qualification without write credentials']},{name:'publish_exact',steps:['Verify prior run, exact candidate and non-force main readback']}].map(j=>({...j,run_id:456,head_sha:revision,status:'completed',conclusion:'success',steps:j.steps.map(name=>({name,status:'completed',conclusion:'success'}))}))})
  if(p.endsWith('/runs'))return Response.json({workflow_runs:branchUnknown?[]:[{id:runId,repository:{id:repoId,full_name:repoName},event:'workflow_dispatch',head_branch:'main',head_sha:revision,actor:{login:actor},triggering_actor:{login:actor},display_title:'Qualify source static-class '+rid,path:'.github/workflows/qualify-source.yml',html_url:runUrl,status:'completed',conclusion:'success'}]})
  if(p.endsWith('/jobs'))return Response.json({jobs:[{name:'qualify',run_id:runId,head_sha:revision,status:'completed',conclusion:'success',steps:['Install exact locked dependencies','Run bounded Neo leaf and independent checks without write credentials'].map(name=>({name,status:'completed',conclusion:'success'}))},{name:'promote_candidate',run_id:runId,head_sha:revision,status:'completed',conclusion:'success',steps:[{name:'Create exact verified candidate branch',status:'completed',conclusion:'success'}]}]})
  if(p==='/git/ref/heads/'+branch)return branchMade?Response.json({ref:'refs/heads/'+(branchInvalid?'invalid-fixture':branch),object:{type:'commit',sha:git('rev-parse',branch)}}):new Response(null,{status:404})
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

 return {port,getPosts:()=>posts,getMainPosts:()=>mainPosts,getMain:()=>mainNow,setMain:v=>{mainNow=v},getBranch:()=>branch,getCommit:()=>commit,getQualification:()=>qualification,setBranchInvalid:v=>{branchInvalid=v},setBranchUnknown:v=>{branchUnknown=v},bare,close:()=>rmSync(mainHome,{recursive:true,force:true})}
}
