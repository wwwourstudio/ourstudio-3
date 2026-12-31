// Trusted workflow code only. Never install dependencies, execute candidate code, push main, or open a PR in this job.
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {appendFileSync,lstatSync,readFileSync,realpathSync,writeFileSync} from 'node:fs'
import {resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {ownerCiLabelRecipe,ownerCiStaticRecipe,ownerCiClassRecipe,isOwnerCiStaticRecipe,ownerCiImportRecipe,ownerCiLabelFor,ownerCiSourcePath,ownerCiRequestIdentity,validOwnerCiDispatchRequest} from '../src/ownerSourceCi.ts'
import {bindSourceLabelRequest} from '../src/dojoSourceLabelRequest.ts'
import {applyScopedSourceChange} from '../src/protectedSystemProject.ts'
import {validOwnerCiImportProof,ownerCiImportTargets} from '../src/ownerCiImport.ts'
const repo='wwwourstudio/ourstudio-3',repoId=1514777180,baseUrl='https://api.github.com/repos/'+repo
const sha=x=>createHash('sha256').update(x).digest('hex'),gitBlob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')
const hex=(x,n)=>typeof x==='string'&&x.length===n&&/^[a-f0-9]+$/.test(x),keys=(x,k)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k.split(',').sort().join(',')
const requestFromReceipt=r=>({recipe:r.recipe,base:r.base,candidateBranch:true,...(isOwnerCiStaticRecipe(r.recipe)?{label:r.label}:r.recipe===ownerCiImportRecipe?{path:r.path}:{})})
export const candidateRequestId=(base,label)=>sha(ownerCiRequestIdentity({recipe:label?(label.kind==='className'?ownerCiClassRecipe:ownerCiStaticRecipe):ownerCiLabelRecipe.id,base,candidateBranch:true,...(label?{label}:{})}))
export const requestIdForReceipt=r=>sha(ownerCiRequestIdentity(requestFromReceipt(r)))
export function readQualification(r,base){
 if(!hex(base,40)||!keys(r,'schema,repository,recipe,base,tree,path,blob,beforeSha256,candidateSha256,patchSha256,neoReceiptId,workerSha256,checks,status,mainChanged,id'+(isOwnerCiStaticRecipe(r?.recipe)?',label':r?.recipe===ownerCiImportRecipe?',repair':''))||r.schema!=='ourstudio.owner-ci-source-qualification.v1'||r.repository!==repo||!validOwnerCiDispatchRequest(requestFromReceipt(r))||r.base!==base||r.path!==ownerCiSourcePath(requestFromReceipt(r))||(r.recipe===ownerCiImportRecipe&&!validOwnerCiImportProof(r.repair,r.path))||!hex(r.tree,40)||!hex(r.blob,40)||!['beforeSha256','candidateSha256','patchSha256','neoReceiptId','workerSha256','id'].every(k=>hex(r[k],64))||r.beforeSha256===r.candidateSha256||r.status!=='verified-not-pushed'||r.mainChanged!==false||!Array.isArray(r.checks)||r.checks.map(x=>x.name).join(',')!=='typecheck,tests,build'||!r.checks.every(x=>keys(x,'name,passed,outputSha256')&&x.passed===true&&hex(x.outputSha256,64)))return null
 const {id,...body}=r;return sha(JSON.stringify(body))===id?r:null
}
export function deriveCandidate(source,r){
 if(!Buffer.isBuffer(source)||source.length>512000||gitBlob(source)!==r.blob||sha(source)!==r.beforeSha256)return null
 const text=source.toString('utf8');if(!Buffer.from(text).equals(source))return null
 const request=requestFromReceipt(r);if(!validOwnerCiDispatchRequest(request))return null;const file={schema:'ourstudio.protected-source-file.v1',revision:r.base,tree:r.tree,path:r.path,blob:r.blob,text},change=request.recipe===ownerCiImportRecipe?(validOwnerCiImportProof(r.repair,r.path)?{revision:r.base,tree:r.tree,path:r.path,blob:r.blob,before:r.repair.before,after:r.repair.after}:null):bindSourceLabelRequest(file,ownerCiLabelFor(request)),updated=change&&applyScopedSourceChange(text,change);if(updated===null)return null;const candidate=Buffer.from(updated);return sha(candidate)===r.candidateSha256?candidate:null
}
export async function promoteCandidate({receipt:r,base,requestId,candidate,token,fetcher=fetch}){
 if(!readQualification(r,base)||requestId!==requestIdForReceipt(r)||!Buffer.isBuffer(candidate)||sha(candidate)!==r.candidateSha256||typeof token!=='string'||!token)throw Error('Exact verified candidate promotion required.')
 const branch='dojo/source-'+requestId.slice(0,32),ref='refs/heads/'+branch,branchPath='/git/ref/heads/'+branch,blobSha=gitBlob(candidate)
 const call=async(path,method='GET',body)=>{const q=await fetcher(baseUrl+path,{method,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:'error',signal:AbortSignal.timeout(10000)});return q}
 const data=async(q,status)=>{if(q.status!==status)throw Error('GitHub candidate operation not confirmed.');const t=await q.text();if(t.length>2500000)throw Error('Unexpected provider response.');return JSON.parse(t)}
 const identity=await data(await call(''),200);if(identity.id!==repoId||identity.full_name!==repo||identity.default_branch!=='main')throw Error('Wrong canonical repository.')
 const main=async()=>{const m=await data(await call('/git/ref/heads/main'),200);return m.ref==='refs/heads/main'&&m.object?.type==='commit'&&m.object.sha===base}
 const original=await data(await call('/git/commits/'+base),200);if(original.sha!==base||original.tree?.sha!==r.tree||!await main())throw Error('Pinned main changed before candidate promotion.');if(r.recipe===ownerCiImportRecipe){const target=await data(await call('/contents/'+r.repair.targetPath+'?ref='+base),200);if(target.type!=='file'||target.path!==r.repair.targetPath||target.sha!==r.repair.targetBlob||target.encoding!=='base64'||typeof target.content!=='string'||gitBlob(Buffer.from(target.content,'base64'))!==r.repair.targetBlob)throw Error('Pinned repair target readback mismatch.')}
 const recheck=async(commit)=>{if(!hex(commit,40))throw Error('Invalid candidate commit.');const c=await data(await call('/git/commits/'+commit),200);if(c.sha!==commit||!hex(c.tree?.sha,40)||c.parents?.length!==1||c.parents[0].sha!==base)throw Error('Wrong candidate parent.')
  const compare=await data(await call('/compare/'+base+'...'+commit),200);if(compare.status!=='ahead'||compare.ahead_by!==1||compare.behind_by!==0||compare.merge_base_commit?.sha!==base||compare.commits?.length!==1||compare.commits[0].sha!==commit||compare.files?.length!==1||compare.files[0].filename!==r.path||compare.files[0].status!=='modified'||compare.files[0].sha!==blobSha)throw Error('Candidate diff is outside the exact verified leaf.')
  const f=await data(await call('/contents/'+r.path+'?ref='+commit),200);if(f.path!==r.path||f.type!=='file'||f.sha!==blobSha||f.encoding!=='base64'||typeof f.content!=='string'||!Buffer.from(f.content,'base64').equals(candidate))throw Error('Candidate source readback mismatch.')
  return c.tree.sha
 }
 let commit,tree;const existing=await call(branchPath)
 if(existing.status===200){const x=await data(existing,200);if(x.ref!==ref||x.object?.type!=='commit')throw Error('Candidate branch collision.');commit=x.object.sha;tree=await recheck(commit)}
 else{
  if(existing.status!==404)throw Error('Candidate branch availability not confirmed.')
  const b=await data(await call('/git/blobs','POST',{content:candidate.toString('base64'),encoding:'base64'}),201);if(b.sha!==blobSha)throw Error('Candidate blob mismatch.')
  const t=await data(await call('/git/trees','POST',{base_tree:r.tree,tree:[{path:r.path,mode:'100644',type:'blob',sha:blobSha}]}),201);if(!hex(t.sha,40)||t.sha===r.tree)throw Error('Candidate tree mismatch.')
  const c=await data(await call('/git/commits','POST',{message:'Dojo verified source leaf '+requestId.slice(0,16),tree:t.sha,parents:[base]}),201);commit=c.sha;tree=await recheck(commit);if(tree!==t.sha||!await main())throw Error('Main or candidate tree changed before branch creation.')
  const created=await call('/git/refs','POST',{ref,sha:commit});if(created.status!==201)throw Error('Candidate ref creation not confirmed; do not retry automatically.')
  const x=await data(created,201);if(x.ref!==ref||x.object?.sha!==commit)throw Error('Candidate branch creation readback mismatch.')
 }
 const x=await data(await call(branchPath),200);if(x.ref!==ref||x.object?.type!=='commit'||x.object.sha!==commit||await recheck(commit)!==tree)throw Error('Exact branch readback unavailable.')
 return {schema:'ourstudio.owner-ci-candidate-branch.v1',repository:repo,requestId,qualificationId:r.id,base,path:r.path,blob:blobSha,candidateSha256:r.candidateSha256,patchSha256:r.patchSha256,commit,tree,branch,status:'candidate-branch-verified',mainWritePerformed:false,pullRequestCreated:false,mainStillAtBase:await main()}
}
async function main(){const base=process.env.SOURCE_BASE,requestId=process.env.REQUEST_ID,receipt=readQualification(JSON.parse(process.env.QUALIFICATION_RECEIPT??'null'),base),root=realpathSync(process.cwd());if(!receipt||requestId!==requestIdForReceipt(receipt)||process.env.GITHUB_REPOSITORY!==repo||process.env.GITHUB_REF!=='refs/heads/main'||process.env.GITHUB_SHA!==base||process.env.GITHUB_EVENT_NAME!=='workflow_dispatch')throw Error('Trusted exact workflow context required.')
 const git=(...args)=>execFileSync('git',['-C',root,'-c','core.hooksPath=/dev/null',...args],{env:{PATH:process.env.PATH??'/usr/bin:/bin',HOME:process.env.RUNNER_TEMP??'/tmp',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_TERMINAL_PROMPT:'0',GIT_ALLOW_PROTOCOL:'file'},stdio:['ignore','pipe','pipe'],timeout:15000,maxBuffer:2000000})
 const text=(...args)=>git(...args).toString().trim(),clean=()=>!text('status','--porcelain','--untracked-files=all');if(!clean()||text('rev-parse','HEAD')!==base||text('rev-parse','HEAD^{tree}')!==receipt.tree||text('rev-parse','HEAD:'+receipt.path)!==receipt.blob||!text('ls-tree','HEAD','--',receipt.path).startsWith('100644 blob '+receipt.blob+'\t'))throw Error('Immutable checkout binding failed.')
 if(receipt.recipe===ownerCiImportRecipe){if(text('rev-parse','HEAD:'+receipt.repair.targetPath)!==receipt.repair.targetBlob||!text('ls-tree','HEAD','--',receipt.repair.targetPath).startsWith('100644 blob '+receipt.repair.targetBlob+'\t')||ownerCiImportTargets(receipt.path,receipt.repair.before).some(path=>text('ls-tree','HEAD','--',path)))throw Error('Pinned import target does not independently qualify.') }
 const path=resolve(root,receipt.path);if(!path.startsWith(root+sep)||realpathSync(path)!==path||!lstatSync(path).isFile()||lstatSync(path).isSymbolicLink())throw Error('Invalid candidate source path.')
 const source=readFileSync(path),candidate=deriveCandidate(source,receipt);if(!candidate)throw Error('Exact candidate does not reproduce qualification.')
 try{writeFileSync(path,candidate);if(text('diff','--name-only','HEAD','--')!==receipt.path||sha(git('diff','--no-ext-diff','--binary','--',receipt.path))!==receipt.patchSha256)throw Error('Exact patch does not reproduce qualification.')}finally{writeFileSync(path,source)}
 if(!clean())throw Error('Trusted checkout not restored.')
 const result=await promoteCandidate({receipt,base,requestId,candidate,token:process.env.GITHUB_TOKEN});const output=JSON.stringify({...result,id:sha(JSON.stringify(result))});if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,'## Exact verified candidate branch\n\n```json\n'+output+'\n```\n\nNo main write, PR or deployment performed.\n');console.log(output)
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main()
