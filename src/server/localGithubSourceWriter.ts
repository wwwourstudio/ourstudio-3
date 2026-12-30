import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {lstatSync,mkdtempSync,mkdirSync,readFileSync,realpathSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {SYSTEM_PROJECT_REPO,gitHash} from '../protectedSystemProject.ts'
import type {ScopedSourceWriter,SourceWriteGrant,SourcePushReceipt} from './sourcePromotion.ts'
const canonical='https://github.com/'+SYSTEM_PROJECT_REPO+'.git',repo='repos/'+SYSTEM_PROJECT_REPO,login='wwwourstudio'
const sha=(x:string|Buffer)=>createHash('sha256').update(x).digest('hex')
const positive=(x:unknown):x is number=>Number.isSafeInteger(x)&&Number(x)>0
/** Local operator selects the existing GitHub CLI login, no token extraction, credential changes, broad provider grant or build-time credentials. */
export function createOwnerLocalGithubWriter(config:{ownerUid:string;ownerHome:string;githubExecutable:string;gitExecutable:string;privateDirectory:string;expectedGithubUserId:number;expectedRepositoryId:number;explicitOwnerApproval:true}):ScopedSourceWriter{
 if(config.explicitOwnerApproval!==true||!config.ownerUid||!positive(config.expectedGithubUserId)||!positive(config.expectedRepositoryId))throw Error('Exact owner-linked GitHub CLI approval required.')
 const gh=realpathSync(config.githubExecutable),gitBin=realpathSync(config.gitExecutable),home=realpathSync(config.ownerHome),root=realpathSync(config.privateDirectory)
 if(!/^\/[A-Za-z0-9_./-]+$/.test(gh)||!lstatSync(gh).isFile()||!lstatSync(gitBin).isFile()||lstatSync(config.privateDirectory).isSymbolicLink()||(lstatSync(root).mode&0o077)!==0)throw Error('Trusted local GitHub CLI and private writer directory required.')
 const env={HOME:home,PATH:'/usr/bin:/bin:/opt/homebrew/bin',GH_HOST:'github.com',GH_PROMPT_DISABLED:'1',GH_NO_UPDATE_NOTIFIER:'1',GH_NO_EXTENSION_UPDATE_NOTIFIER:'1',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_TERMINAL_PROMPT:'0',GIT_ALLOW_PROTOCOL:'https:file'}
 function api(endpoint:string,method:'GET'|'POST'='GET',fields:string[]=[]){return JSON.parse(execFileSync(gh,['api','--hostname','github.com','--method',method,endpoint,...fields],{env,timeout:25_000,maxBuffer:2_000_000,stdio:['ignore','pipe','pipe']}).toString('utf8'))}
 function current(ownerUid:string):SourceWriteGrant|null{if(ownerUid!==config.ownerUid)return null;try{
  const user=api('user'),metadata=api(repo),main=api(repo+'/git/ref/heads/main');if(user.login!==login||user.id!==config.expectedGithubUserId||metadata.full_name!==SYSTEM_PROJECT_REPO||metadata.id!==config.expectedRepositoryId||metadata.default_branch!=='main'||metadata.permissions?.push!==true||!gitHash(main.object?.sha))return null
  return {ownerUid,repository:SYSTEM_PROJECT_REPO,repositoryId:metadata.id,installationId:null,grantKind:'owner-local-gh-cli',githubUserId:user.id,grantVersion:sha(JSON.stringify({ownerUid,userId:user.id,repositoryId:metadata.id,scope:'local-operator-exact-source-branch'})),expiresAt:Date.now()+60_000,revoked:false,permissions:{metadata:'read',contents:'write',pullRequests:'write'},defaultBranch:'main',mainHead:main.object.sha}
 }catch{return null}}
 function matches(expected:SourceWriteGrant){const actual=current(expected.ownerUid);return Boolean(actual&&expected.grantKind==='owner-local-gh-cli'&&expected.installationId===null&&expected.expiresAt>Date.now()&&actual.grantVersion===expected.grantVersion&&actual.mainHead===expected.mainHead&&actual.githubUserId===expected.githubUserId&&actual.repositoryId===expected.repositoryId)}
 return {current:async uid=>current(uid),async pushVerified({grant,qualification:q,bundlePath,recheck}){
  if(!recheck||!await recheck()||grant.ownerUid!==config.ownerUid||grant.repository!==SYSTEM_PROJECT_REPO||q.base!==grant.mainHead||!/^dojo\/source-[a-f0-9]{32}$/.test(q.branch)||!gitHash(q.commit)||!gitHash(q.tree)||!matches(grant)||sha(readFileSync(bundlePath))!==q.bundleSha256)return null
  const work=mkdtempSync(join(root,'cli-source-')),bare=join(work,'git');mkdirSync(bare)
  // Fixed GitHub CLI credential helper. Git invokes only this configured executable;
  // no user-supplied command, no token is extracted, printed or placed in arguments.
  const git=(...args:string[])=>execFileSync(gitBin,['-C',bare,'-c','core.hooksPath=/dev/null','-c','credential.helper=','-c','credential.https://github.com.helper=!'+gh+' auth git-credential',...args],{env,timeout:45_000,maxBuffer:4_000_000,stdio:['ignore','pipe','pipe']}).toString().trim()
  try{git('init','--bare','--quiet');git('fetch','--no-tags','--depth=1',canonical,'refs/heads/main');if(git('rev-parse','FETCH_HEAD')!==q.base)return null
   git('fetch','--no-tags',bundlePath,'refs/heads/'+q.branch+':refs/heads/'+q.branch);if(git('rev-parse','refs/heads/'+q.branch)!==q.commit||git('rev-parse',q.commit+'^{tree}')!==q.tree||git('rev-parse',q.commit+'^')!==q.base||git('diff','--name-only',q.base,q.commit)!==q.path||!matches(grant)||!await recheck())return null
   git('push',canonical,'refs/heads/'+q.branch+':refs/heads/'+q.branch);const branch=api(repo+'/git/ref/heads/'+q.branch);if(branch.object?.sha!==q.commit||!matches(grant)||!await recheck())return null
   const query=new URLSearchParams({state:'open',head:login+':'+q.branch,base:'main'}),prior=api(repo+'/pulls?'+query);const pr=Array.isArray(prior)&&prior.length===1?prior[0]:Array.isArray(prior)&&prior.length===0&&await recheck()?api(repo+'/pulls','POST',['-f','title=Dojo verified source leaf '+q.proposalId.slice(0,12),'-f','head='+q.branch,'-f','base=main','-f','body=Exact source qualification '+q.id+'; fixed typecheck, tests and build passed. Main unchanged.']):null
   if(!positive(pr?.number))return null;const result=api(repo+'/pulls/'+pr.number);if(result.head?.sha!==q.commit||result.head?.ref!==q.branch||result.base?.ref!=='main'||result.head?.repo?.id!==grant.repositoryId||result.base?.repo?.id!==grant.repositoryId||result.state!=='open'||result.html_url!=='https://github.com/'+SYSTEM_PROJECT_REPO+'/pull/'+pr.number)return null
   return {repository:SYSTEM_PROJECT_REPO,branch:q.branch,base:q.base,commit:q.commit,pullRequestUrl:result.html_url,status:'branch-pushed-pr-opened'} satisfies SourcePushReceipt
  }catch{return null}finally{rmSync(work,{recursive:true,force:true})}
 }}
}
