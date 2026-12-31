import {createHash} from 'node:crypto'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdtempSync,lstatSync,readFileSync,realpathSync,rmSync,writeFileSync,appendFileSync} from 'node:fs'
import {join,sep} from 'node:path'
import {tmpdir} from 'node:os'
import {createProtectedGitSource} from '../src/server/protectedGitSource.ts'
import {planDojoSourceLeaf} from '../src/server/dojoSourceRunner.ts'
import {bindSourceLabelRequest} from '../src/dojoSourceLabelRequest.ts'
import {applyScopedSourceChange,type SourceChange} from '../src/protectedSystemProject.ts'
import {ownerCiLabelFor,ownerCiStaticRecipe,ownerCiClassRecipe,isOwnerCiStaticRecipe,ownerCiImportRecipe,ownerCiSourcePath,ownerCiRequestIdentity,validOwnerCiDispatchRequest,type OwnerCiDispatchRequest} from '../src/ownerSourceCi.ts'
import {planUnresolvedImport} from '../src/server/dojoImportRepair.ts'
import {validOwnerCiImportProof,type OwnerCiImportProof} from '../src/ownerCiImport.ts'
import type {DojoSourceReceipt} from '../src/dojoSourceContract.ts'
import {verifyStaticJsxSourceLabel,verifyStaticRelativeImport} from '../src/server/staticJsxSourceLabel.ts'
const sha=(s:string|Buffer)=>createHash('sha256').update(s).digest('hex')
const root=realpathSync(process.cwd()),[base,recipe]=process.argv.slice(2)
const raw={base,recipe,...(isOwnerCiStaticRecipe(recipe)?{label:{path:process.env.SOURCE_LABEL_PATH,before:process.env.SOURCE_LABEL_BEFORE,after:process.env.SOURCE_LABEL_AFTER,...(recipe===ownerCiClassRecipe?{kind:'className'}:{})}}:recipe===ownerCiImportRecipe?{path:process.env.SOURCE_LABEL_PATH}:{}),...(process.env.CANDIDATE_BRANCH==='true'?{candidateBranch:true}:{})};if(process.argv.length!==4||!validOwnerCiDispatchRequest(raw))throw Error('Select the exact approved source recipe and immutable base.');const request:OwnerCiDispatchRequest=raw;const sourcePath=ownerCiSourcePath(request),label=request.recipe===ownerCiImportRecipe?undefined:ownerCiLabelFor(request);if(process.env.GITHUB_ACTIONS==='true'&&(isOwnerCiStaticRecipe(request.recipe)||request.recipe===ownerCiImportRecipe||request.candidateBranch===true||process.env.REQUEST_ID)&&process.env.REQUEST_ID!==sha(ownerCiRequestIdentity(request)))throw Error('Exact source request correlation failed.')
const work=mkdtempSync(join(tmpdir(),'ourstudio-ci-source-'))
// Candidate checks receive only tool paths and an empty HOME. No Git/Actions tokens or customer data.
const env={PATH:process.env.PATH??'/usr/bin:/bin',HOME:work,TMPDIR:work,CI:'true',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_TERMINAL_PROMPT:'0',GIT_ALLOW_PROTOCOL:'file',NPM_CONFIG_USERCONFIG:join(work,'user.npmrc'),NPM_CONFIG_GLOBALCONFIG:join(work,'global.npmrc'),NPM_CONFIG_OFFLINE:'true'}
const git=(...args:string[])=>execFileSync('git',['-C',root,'-c','core.hooksPath=/dev/null',...args],{env,stdio:['ignore','pipe','pipe'],maxBuffer:2_000_000,timeout:15_000})
const clean=()=>git('status','--porcelain','--untracked-files=all').toString().trim()===''
let changed=false,original:Buffer|undefined,target:string|undefined,receipt:unknown,summary=''
try{
 if(!clean()||git('rev-parse','HEAD').toString().trim()!==base)throw Error('Clean exact checked-out revision required.')
 const source=createProtectedGitSource({checkout:root,revision:base,proposalDirectory:work,mode:'runtime'}),project=source.project(),file=source.file(base,sourcePath)
 if(!file)throw Error('Known source leaf is absent from this revision.')
 let change:SourceChange,neo:DojoSourceReceipt|null,repair:OwnerCiImportProof|undefined
 if(request.recipe===ownerCiImportRecipe){const planned=await planUnresolvedImport(source,'owner-ci-recipe',{action:'repair-import',question:'Fix the unresolved import',revision:base,tree:project.tree,path:sourcePath});if(!planned.ok)throw Error(planned.reason);const result=planned.result;change=result.change;neo=result.result;repair={before:change.before,after:change.after,targetPath:result.evidence.target.path,targetBlob:result.evidence.target.blob,compiler:result.evidence.compiler,diagnostic:result.evidence.diagnostic,line:result.evidence.line,column:result.evidence.column,resolution:result.evidence.resolution};if(!validOwnerCiImportProof(repair,file.path)||!verifyStaticRelativeImport(file.text,change))throw Error('The diagnostic is not one exact static relative TS import. Nothing changed.')}
 else{const bound=label&&bindSourceLabelRequest(file,label);if(!bound||!label||!verifyStaticJsxSourceLabel(file.text,label,bound))throw Error('Label is not a unique static JSX text or title/accessibility attribute. Nothing changed.');change=bound;neo=await planDojoSourceLeaf(source,'owner-ci-recipe',change)}
 const candidate=applyScopedSourceChange(file.text,change)
 if(!neo||candidate===null||neo.afterSha256!==sha(candidate)||neo.beforeSha256!==sha(file.text))throw Error('Neo source leaf did not verify.')
 target=join(root,change.path);if(!realpathSync(target).startsWith(root+sep)||realpathSync(target)!==target||!lstatSync(target).isFile()||lstatSync(target).isSymbolicLink())throw Error('Source path is not a tracked regular file.')
 original=readFileSync(target);if(!original.equals(Buffer.from(file.text)))throw Error('Working source differs from pinned blob.')
 changed=true;writeFileSync(target,candidate,'utf8')
 const expectedPatch=git('diff','--no-ext-diff','--binary','--',change.path)
 const verify=()=>{if(git('rev-parse','HEAD').toString().trim()!==base||git('diff','--name-only','HEAD','--').toString().trim()!==change.path||git('status','--porcelain','--untracked-files=all').toString().trim()!=='M '+change.path||!readFileSync(target!).equals(Buffer.from(candidate))||!git('diff','--no-ext-diff','--binary','--',change.path).equals(expectedPatch))throw Error('Candidate scope changed during qualification.')}
 verify()
 const checks=[]
 for(const [name,args] of [['typecheck',['run','lint']],['tests',['test']],['build',['run','build']]] as [string,string[]][]){
  const result=spawnSync('npm',args,{cwd:root,env,encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:24_000_000,timeout:6*60_000})
  if(result.error||result.status!==0)throw Error('Independent '+name+' failed. No candidate qualified.')
  verify();checks.push({name,passed:true,outputSha256:sha((result.stdout??'')+'\n'+(result.stderr??''))})
 }
 const receiptBody={schema:'ourstudio.owner-ci-source-qualification.v1',repository:project.repository,recipe,...(isOwnerCiStaticRecipe(request.recipe)?{label}:request.recipe===ownerCiImportRecipe?{repair}:{}),base,tree:project.tree,path:file.path,blob:file.blob,beforeSha256:neo.beforeSha256,candidateSha256:neo.afterSha256,patchSha256:sha(expectedPatch),neoReceiptId:neo.id,workerSha256:neo.workerSha256,checks,status:'verified-not-pushed',mainChanged:false}
 receipt={...receiptBody,id:sha(JSON.stringify(receiptBody))};summary='## Exact source qualification\n\nNo branch, PR, main change or deployment was performed. Review this fixed patch before separately authorizing any promotion.\n\n```json\n'+JSON.stringify(receipt,null,2)+'\n```\n\n```diff\n'+expectedPatch.toString('utf8')+'\n```\n'
}finally{
 if(changed&&target&&original)writeFileSync(target,original)
 rmSync(work,{recursive:true,force:true})
}
if(!clean())throw Error('Qualification did not restore the original tracked checkout.')
if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary)
if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'qualification='+JSON.stringify(receipt)+'\n')
console.log(JSON.stringify(receipt,null,2))
