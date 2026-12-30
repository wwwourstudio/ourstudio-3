import {execFileSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,readFileSync,realpathSync,rmSync,lstatSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {SYSTEM_PROJECT_REPO} from '../protectedSystemProject.ts'
import type {ScopedSourceWriter,SourceWriteGrant,SourcePushReceipt} from './sourcePromotion.ts'
const api='https://api.github.com',repo='/repos/'+SYSTEM_PROJECT_REPO,url='https://github.com/'+SYSTEM_PROJECT_REPO+'.git'
const digest=(x:Buffer)=>createHash('sha256').update(x).digest('hex')
/** A separately approved, existing GitHub App *user* access grant. The operator
 * supplies server-side token verification/retrieval; metadata grants and sign-in tokens are never upgraded. */
export interface ExistingGithubSourceAuthority{
 currentGrant(uid:string):Promise<SourceWriteGrant|null>
 userAccessToken(grant:SourceWriteGrant):Promise<string|null>
}
export function createGithubSourceWriter(authority:ExistingGithubSourceAuthority,privateDirectory:string):ScopedSourceWriter{
 const root=realpathSync(privateDirectory);if(lstatSync(privateDirectory).isSymbolicLink()||(lstatSync(root).mode&0o077)!==0)throw Error('Private GitHub writer directory required.')
 const same=(a:SourceWriteGrant,b:SourceWriteGrant|null)=>Boolean(b&&a.ownerUid===b.ownerUid&&a.repository===SYSTEM_PROJECT_REPO&&b.repository===a.repository&&a.repositoryId===b.repositoryId&&a.installationId!==null&&b.installationId!==null&&a.grantKind!=='owner-local-gh-cli'&&b.grantKind!=='owner-local-gh-cli'&&a.installationId===b.installationId&&a.githubUserId===b.githubUserId&&a.grantVersion===b.grantVersion&&a.mainHead===b.mainHead&&!b.revoked&&b.expiresAt>Date.now()&&b.permissions.metadata==='read'&&b.permissions.contents==='write'&&b.permissions.pullRequests==='write'&&b.defaultBranch==='main')
 async function call(token:string,path:string,body?:unknown){const response=await fetch(api+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(15_000)});if(!response.ok)throw Error('GitHub readback unavailable.');return response.json()}
 async function verify(token:string,grant:SourceWriteGrant){const user=await call(token,'/user'),metadata=await call(token,repo),main=await call(token,repo+'/git/ref/heads/main');return user.id===grant.githubUserId&&metadata.id===grant.repositoryId&&metadata.full_name===SYSTEM_PROJECT_REPO&&metadata.default_branch==='main'&&metadata.permissions?.push===true&&main.object?.sha===grant.mainHead&&await same(grant,await authority.currentGrant(grant.ownerUid))}
 return {current:uid=>authority.currentGrant(uid),async pushVerified({grant,qualification:q,bundlePath,recheck}){
  if(!recheck||!await recheck()||q.base!==grant.mainHead||!/^dojo\/source-[a-f0-9]{32}$/.test(q.branch)||!same(grant,await authority.currentGrant(grant.ownerUid))||digest(readFileSync(bundlePath))!==q.bundleSha256)return null
  const token=await authority.userAccessToken(grant);if(!token||!/^[-_A-Za-z0-9]{20,512}$/.test(token)||!await verify(token,grant))return null
  const work=mkdtempSync(join(root,'verified-github-')),home=join(work,'home'),gitRoot=join(work,'git');mkdirSync(home);mkdirSync(gitRoot)
  const env={PATH:'/usr/bin:/bin',HOME:home,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_TERMINAL_PROMPT:'0',GIT_ALLOW_PROTOCOL:'file:https',GIT_CONFIG_COUNT:'2',GIT_CONFIG_KEY_0:'http.https://github.com/.extraheader',GIT_CONFIG_VALUE_0:'AUTHORIZATION: basic '+Buffer.from('x-access-token:'+token).toString('base64'),GIT_CONFIG_KEY_1:'credential.helper',GIT_CONFIG_VALUE_1:''}
  const git=(...args:string[])=>execFileSync('/usr/bin/git',['-C',gitRoot,'-c','core.hooksPath=/dev/null',...args],{env,stdio:['ignore','pipe','pipe'],timeout:45_000,maxBuffer:4_000_000}).toString().trim()
  try{git('init','--bare','--quiet');git('fetch','--no-tags','--depth=1',url,'refs/heads/main');if(git('rev-parse','FETCH_HEAD')!==q.base)return null
   git('fetch','--no-tags',bundlePath,'refs/heads/'+q.branch+':refs/heads/'+q.branch)
   if(git('rev-parse','refs/heads/'+q.branch)!==q.commit||git('rev-parse',q.commit+'^{tree}')!==q.tree||git('rev-parse',q.commit+'^')!==q.base||git('diff','--name-only',q.base,q.commit)!==q.path||!await verify(token,grant)||!await recheck())return null
   // Explicit, non-force-push of exact verified branch. Never update or push main.
   git('push',url,'refs/heads/'+q.branch+':refs/heads/'+q.branch)
   const readback=await call(token,repo+'/git/ref/heads/'+q.branch);if(readback.object?.sha!==q.commit||!await verify(token,grant)||!await recheck())return null
   const query=new URLSearchParams({state:'open',head:'wwwourstudio:'+q.branch,base:'main'}),prior=await call(token,repo+'/pulls?'+query)
   const pr=Array.isArray(prior)&&prior.length===1?prior[0]:Array.isArray(prior)&&prior.length===0&&await recheck()?await call(token,repo+'/pulls',{title:'Dojo verified source leaf '+q.proposalId.slice(0,12),head:q.branch,base:'main',body:'Exact source qualification '+q.id+'\nAll fixed typecheck, tests and build passed. Main not changed.'}):null
   if(!pr||!Number.isSafeInteger(pr.number)||pr.number<=0)return null
   const result=await call(token,repo+'/pulls/'+pr.number)
   if(result.head?.sha!==q.commit||result.head?.ref!==q.branch||result.base?.ref!=='main'||result.base?.repo?.id!==grant.repositoryId||result.head?.repo?.id!==grant.repositoryId||result.state!=='open'||result.html_url!=='https://github.com/'+SYSTEM_PROJECT_REPO+'/pull/'+pr.number)return null
   return {repository:SYSTEM_PROJECT_REPO,branch:q.branch,base:q.base,commit:q.commit,pullRequestUrl:result.html_url,status:'branch-pushed-pr-opened'} satisfies SourcePushReceipt
  }catch{return null}finally{rmSync(work,{recursive:true,force:true})}
 }}
}
