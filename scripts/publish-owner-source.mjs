// Trusted write job: never install or execute candidate code. Main receives at
// most one exact existing commit via ordinary non-force Git CAS.
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync,appendFileSync,realpathSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {readQualification,deriveCandidate,requestIdForReceipt} from './promote-owner-ci-candidate.mjs'
import {ownerCiImportRecipe} from '../src/ownerSourceCi.ts'
import {ownerCiImportTargets} from '../src/ownerCiImport.ts'
import {ownerSourcePublishIdentity,validOwnerSourcePublishRequest} from '../src/ownerSourcePublish.ts'
const repository='wwwourstudio/ourstudio-3',repoId=1514777180,api='https://api.github.com/repos/'+repository
const sha=x=>createHash('sha256').update(x).digest('hex'),hex=(x,n)=>typeof x==='string'&&x.length===n&&/^[a-f0-9]+$/.test(x)
const refName='refs/heads/main'
export const sourcePublishId=r=>sha(ownerSourcePublishIdentity(r))
export function verifiedPriorRun(run,jobs,request,recipe,actor){
 const steps=(job,names)=>Array.isArray(job.steps)&&names.every(name=>job.steps.filter(s=>s.name===name&&s.status==='completed'&&s.conclusion==='success').length===1)
 const job=(name,names)=>Array.isArray(jobs.jobs)&&jobs.jobs.filter(j=>j.name===name&&j.run_id===request.runId&&j.head_sha===request.base&&j.status==='completed'&&j.conclusion==='success'&&steps(j,names)).length===1
 return !!run&&run.id===request.runId&&run.repository?.id===repoId&&run.repository?.full_name===repository&&run.path==='.github/workflows/qualify-source.yml'&&run.event==='workflow_dispatch'&&run.head_branch==='main'&&run.head_sha===request.base&&run.display_title==='Qualify source '+recipe+' '+request.requestId&&run.actor?.login===actor&&run.triggering_actor?.login===actor&&run.status==='completed'&&run.conclusion==='success'&&job('qualify',['Install exact locked dependencies','Run bounded Neo leaf and independent checks without write credentials'])&&job('promote_candidate',['Create exact verified candidate branch'])
}
/** A normal non-force push's pre-push hook checks the remote OID advertised in
 * this same Git session. receive-pack independently compares that OID when
 * updating the one exact ref. Unlike ls-remote + REST PATCH, a rewind between
 * a preliminary check and push cannot allow publication from a different base. */
export function pushExactMain({root,request,mode,token}){
 if(!validOwnerSourcePublishRequest(request)||!['runtime','fixture'].includes(mode))throw Error('Exact publication request required.')
 const work=mkdtempSync(join(tmpdir(),'ourstudio-main-lease-'))
 try{
  const env={PATH:process.env.PATH??'/usr/bin:/bin',HOME:work,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_TERMINAL_PROMPT:'0',GIT_ALLOW_PROTOCOL:mode==='runtime'?'https':'file'}
  const git=(...argv)=>execFileSync('git',['-C',root,'-c','core.hooksPath=/dev/null',...argv],{env,stdio:['ignore','pipe','pipe'],maxBuffer:2_000_000,timeout:30_000})
  const txt=(...argv)=>git(...argv).toString().trim()
  const origin=txt('remote','get-url','--push','origin')
  if(mode==='runtime'&&(!['https://github.com/'+repository,'https://github.com/'+repository+'.git'].includes(origin)||typeof token!=='string'||!token))throw Error('Pinned source remote required.')
  if(mode==='fixture'&&(!root.startsWith(tmpdir()+'/')||!origin.startsWith(tmpdir()+'/')))throw Error('Only disposable local remotes allowed in fixture.')
  if(txt('rev-list','--parents','-n','1',request.commit)!==request.commit+' '+request.base)throw Error('Candidate must have exact sole parent.')
  const hook=join(work,'pre-push')
  // Only fixed, validated hex data is substituted; no source/prompt text.
  writeFileSync(hook,`#!/bin/sh\nset -eu\nIFS=' ' read -r local_ref local_oid remote_ref remote_oid\n[ "$local_oid" = "${request.commit}" ] && [ "$remote_ref" = "${refName}" ] && [ "$remote_oid" = "${request.base}" ] || exit 1\nif IFS= read -r extra; then exit 1; fi\n`,{mode:0o700})
  if(mode==='runtime'){
   const ask=join(work,'askpass')
   writeFileSync(ask,'#!/bin/sh\ncase "$1" in *Username*) printf "%s\\n" x-access-token;; *Password*) printf "%s\\n" "$SOURCE_WRITE_TOKEN";; *) exit 1;; esac\n',{mode:0o700})
   Object.assign(env,{GIT_ASKPASS:ask,SOURCE_WRITE_TOKEN:token})
  }
  // No '+', force flag, branch recreation, PR or other ref.
  try{execFileSync('git',['-C',root,'-c','core.hooksPath='+work,'push','--no-force','--no-follow-tags','--porcelain','origin',request.commit+':'+refName],{env,stdio:['ignore','pipe','pipe'],maxBuffer:1_000_000,timeout:30_000})}catch{throw Error('Exact non-force main publication was not confirmed. No automatic retry.')}
  const readback=txt('ls-remote','--refs','origin',refName)
  if(readback!==request.commit+'\t'+refName)throw Error('Main publication readback not confirmed. No automatic retry.')
  return {main:request.commit,verified:true}
 }finally{rmSync(work,{recursive:true,force:true})}
}
export function verifyCandidateEvidence({repo,run,jobs,mainRef,branchRef,c,compare,before,after,targetBefore,targetAfter},request,receipt,actor){
 if(!validOwnerSourcePublishRequest(request)||!readQualification(receipt,request.base)||request.requestId!==requestIdForReceipt(receipt))return null
 const bytes=f=>f?.type==='file'&&f.path===receipt.path&&f.encoding==='base64'&&hex(f.sha,40)&&typeof f.content==='string'?Buffer.from(f.content,'base64'):null
 const old=bytes(before),next=bytes(after),derived=old&&deriveCandidate(old,receipt),gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
 if(repo.id!==repoId||repo.full_name!==repository||repo.default_branch!=='main'||!verifiedPriorRun(run,jobs,request,receipt.recipe,actor)||mainRef.ref!==refName||mainRef.object?.type!=='commit'||mainRef.object.sha!==request.base||branchRef.ref!=='refs/heads/'+request.branch||branchRef.object?.type!=='commit'||branchRef.object.sha!==request.commit||c.sha!==request.commit||c.parents?.length!==1||c.parents[0].sha!==request.base||compare.ahead_by!==1||compare.behind_by!==0||compare.merge_base_commit?.sha!==request.base||compare.commits?.length!==1||compare.commits[0].sha!==request.commit||compare.files?.length!==1||compare.files[0].filename!==receipt.path||compare.files[0].status!=='modified'||!derived||!next||!derived.equals(next)||gitBlob(next)!==after.sha||compare.files[0].sha!==after.sha)return null
 if(receipt.recipe===ownerCiImportRecipe){const target=f=>f?.type==='file'&&f.path===receipt.repair.targetPath&&f.encoding==='base64'&&f.sha===receipt.repair.targetBlob&&typeof f.content==='string'&&gitBlob(Buffer.from(f.content,'base64'))===receipt.repair.targetBlob; if(!target(targetBefore)||!target(targetAfter))return null}
 return next
}
async function main(){
 const request={base:process.env.SOURCE_BASE,requestId:process.env.REQUEST_ID,runId:Number(process.env.CANDIDATE_RUN_ID),branch:process.env.CANDIDATE_SOURCE_BRANCH,commit:process.env.CANDIDATE_COMMIT,explicit:true},id=process.env.PUBLISH_ID,token=process.env.GITHUB_TOKEN,actor=process.env.SOURCE_ACTIONS_ACTOR
 const receipt=readQualification(JSON.parse(process.env.QUALIFICATION_RECEIPT??'null'),request.base)
 if(!validOwnerSourcePublishRequest(request)||id!==sourcePublishId(request)||!receipt||request.requestId!==requestIdForReceipt(receipt)||!actor||!token||process.env.GITHUB_REPOSITORY!==repository||process.env.GITHUB_REF!==refName||process.env.GITHUB_SHA!==request.base||process.env.GITHUB_EVENT_NAME!=='workflow_dispatch'||process.env.GITHUB_ACTOR!==actor||process.env.GITHUB_TRIGGERING_ACTOR!==actor)throw Error('Exact trusted publish workflow context required.')
 const get=async(path)=>{const r=await fetch(api+path,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},redirect:'error',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Source evidence unavailable.');const t=await r.text();if(t.length>1_000_000)throw Error('Source evidence exceeds budget.');return JSON.parse(t)}
 const [repo,run,jobs,mainRef,branchRef,c,compare,before,after]=await Promise.all([get(''),get('/actions/runs/'+request.runId),get('/actions/runs/'+request.runId+'/jobs?filter=latest'),get('/git/ref/heads/main'),get('/git/ref/heads/'+request.branch),get('/git/commits/'+request.commit),get('/compare/'+request.base+'...'+request.commit),get('/contents/'+receipt.path+'?ref='+request.base),get('/contents/'+receipt.path+'?ref='+request.commit)])
 const [targetBefore,targetAfter]=receipt.recipe===ownerCiImportRecipe?await Promise.all([get('/contents/'+receipt.repair.targetPath+'?ref='+request.base),get('/contents/'+receipt.repair.targetPath+'?ref='+request.commit)]):[undefined,undefined]
 const next=verifyCandidateEvidence({repo,run,jobs,mainRef,branchRef,c,compare,before,after,targetBefore,targetAfter},request,receipt,actor)
 if(!next)throw Error('Exact prior verified source candidate unavailable or stale.')
 const root=realpathSync(process.cwd()),env={PATH:process.env.PATH??'/usr/bin:/bin',HOME:process.env.RUNNER_TEMP??'/tmp',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_TERMINAL_PROMPT:'0',GIT_ALLOW_PROTOCOL:'file'}
 const git=(...args)=>execFileSync('git',['-C',root,'-c','core.hooksPath=/dev/null',...args],{env,stdio:['ignore','pipe','pipe'],timeout:15000,maxBuffer:2000000})
 const txt=(...args)=>git(...args).toString().trim()
 if(txt('rev-parse','HEAD')!==request.base||txt('rev-parse','HEAD^{tree}')!==receipt.tree||txt('status','--porcelain','--untracked-files=all')||txt('rev-list','--parents','-n','1',request.commit)!==request.commit+' '+request.base||txt('diff','--name-status',request.base,request.commit)!=='M\t'+receipt.path||!txt('ls-tree',request.commit,'--',receipt.path).startsWith('100644 blob '+after.sha+'\t')||!git('show',request.commit+':'+receipt.path).equals(next)||sha(git('diff','--no-ext-diff','--binary',request.base,request.commit,'--',receipt.path))!==receipt.patchSha256)throw Error('Exact local immutable candidate diff did not verify.')
 if(receipt.recipe===ownerCiImportRecipe){const target=receipt.repair.targetPath,blob=receipt.repair.targetBlob;if(!txt('ls-tree',request.base,'--',target).startsWith('100644 blob '+blob+'\t')||!txt('ls-tree',request.commit,'--',target).startsWith('100644 blob '+blob+'\t')||ownerCiImportTargets(receipt.path,receipt.repair.before).some(path=>txt('ls-tree',request.base,'--',path)))throw Error('Exact immutable import target did not verify.')}
 const result=pushExactMain({root,request,mode:'runtime',token}),out={schema:'ourstudio.owner-source-main-readback.v1',repository,publishId:id,requestId:request.requestId,candidateRunId:request.runId,base:request.base,commit:result.main,qualificationId:receipt.id,mainVerified:true,hostingDeploymentPerformed:false}
 const signed={...out,id:sha(JSON.stringify(out))}
 if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,'## Exact source main readback\n\n```json\n'+JSON.stringify(signed)+'\n```\nNo hosting deployment performed.\n')
 console.log(JSON.stringify(signed))
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main()
