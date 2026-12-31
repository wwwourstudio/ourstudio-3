import {createHash,createPrivateKey,sign} from 'node:crypto'
import {gitHash,SYSTEM_PROJECT_REPO} from '../protectedSystemProject.ts'
import {ownerCiLabelRecipe,validOwnerCiDispatchRequest,type OwnerCiDispatchRequest} from '../ownerSourceCi.ts'
import type {PrivateAdminStore} from './firebasePrivateAdmin.ts'
const repoId=1514777180,repoPath='/repos/'+SYSTEM_PROJECT_REPO,workflow='qualify-source.yml',api='https://api.github.com'
const sha=(value:string)=>createHash('sha256').update(value).digest('hex')
const id=(x:unknown)=>typeof x==='number'&&Number.isSafeInteger(x)&&x>0
const str=(x:unknown)=>typeof x==='string'&&x.length>0&&x.length<8192
const grantPermissions={actions:'write',contents:'read',metadata:'read'} as const
const scoped=(x:unknown)=>!!x&&typeof x==='object'&&Object.keys(x).sort().join(',')==='actions,contents,metadata'&&Object.entries(grantPermissions).every(([key,value])=>(x as Record<string,unknown>)[key]===value)
export type OwnerCiGrant={token:string;actor:string;expiresAt:number;repositoryId:number;permissions:typeof grantPermissions}
export type OwnerCiTokenProvider=()=>Promise<OwnerCiGrant|null>
export type OwnerCiRun={schema:'ourstudio.owner-ci-run.v1';recipe:typeof ownerCiLabelRecipe.id;base:string;requestId:string;state:'reserved'|'accepted-not-confirmed'|'queued'|'running'|'checks-passed'|'checks-failed'|'candidate-branch-verified'|'unknown';runId?:number;url?:string;candidateBranch?:true;branch?:string;commit?:string}
export type OwnerCiPort={base():Promise<string|null>;dispatch(request:OwnerCiDispatchRequest,recheck:()=>Promise<boolean>):Promise<OwnerCiRun|null>;status(base:string,requestId:string):Promise<OwnerCiRun|null>}
const validRequestId=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const runTitle=(recipe:string,requestId:string)=>'Qualify source '+recipe+' '+requestId
async function request(fetcher:typeof fetch,path:string,token:string,method='GET',body?:unknown){
 const response=await fetcher(api+path,{method,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:'error',signal:AbortSignal.timeout(10000)})
 return response
}
async function json(r:Response){if(!r.ok)throw Error('GitHub action authority unavailable.');const s=await r.text();if(s.length>1_000_000)throw Error('Unexpected provider response.');return JSON.parse(s)}
/** Optional operator-provisioned App key. Never create an installation or broaden grant here.
 * Reject any wider installation/token permissions and constrain token to exactly one repository. */
export function configuredOwnerCiTokenProvider(env:NodeJS.ProcessEnv,fetcher:typeof fetch=fetch):OwnerCiTokenProvider|undefined{
 if(!env.OURSTUDIO_OWNER_CI)return undefined
 const appId=Number(env.OURSTUDIO_OWNER_CI_APP_ID),installationId=Number(env.OURSTUDIO_OWNER_CI_INSTALLATION_ID),slug=env.OURSTUDIO_OWNER_CI_APP_SLUG,keyPem=env.OURSTUDIO_OWNER_CI_APP_PRIVATE_KEY
 if(env.OURSTUDIO_OWNER_CI!=='github-app-actions-only'||!id(appId)||!id(installationId)||typeof slug!=='string'||!/^[a-z0-9][a-z0-9-]{1,80}$/.test(slug)||!keyPem)throw Error('Exact owner CI App authority is not configured.')
 const key=createPrivateKey(keyPem);if(key.asymmetricKeyType!=='rsa')throw Error('GitHub App RSA key required.')
 return async()=>{try{const now=Math.floor(Date.now()/1000),header=Buffer.from(JSON.stringify({alg:'RS256',typ:'JWT'})).toString('base64url'),claims=Buffer.from(JSON.stringify({iat:now-30,exp:now+540,iss:String(appId)})).toString('base64url'),data=header+'.'+claims,jwt=data+'.'+sign('RSA-SHA256',Buffer.from(data),key).toString('base64url')
  const app=await json(await request(fetcher,'/app',jwt));if(app.id!==appId||app.slug!==slug||app.owner?.login!=='wwwourstudio')return null
  const installation=await json(await request(fetcher,'/app/installations/'+installationId,jwt));if(installation.id!==installationId||installation.app_id!==appId||installation.account?.login!=='wwwourstudio'||installation.repository_selection!=='selected'||installation.suspended_at||!scoped(installation.permissions))return null
  const result=await json(await request(fetcher,'/app/installations/'+installationId+'/access_tokens',jwt,'POST',{repository_ids:[repoId],permissions:grantPermissions}));const expiresAt=Date.parse(result.expires_at)
  if(!str(result.token)||!scoped(result.permissions)||!Number.isFinite(expiresAt)||expiresAt<=Date.now()||!Array.isArray(result.repositories)||result.repositories.length!==1||result.repositories[0].id!==repoId||result.repositories[0].full_name!==SYSTEM_PROJECT_REPO)return null
  return {token:result.token,actor:slug+'[bot]',expiresAt,repositoryId:repoId,permissions:grantPermissions}
 }catch{return null}}
}
/** Owner-bound durable reservation prevents any duplicate dispatch for same recipe/base,
 * including uncertain provider response. Only an explicit candidateBranch request permits the separate trusted write job. */
export function createOwnerCiPort(config:{uid:string;root:string;store:PrivateAdminStore;grant:OwnerCiTokenProvider;fetcher?:typeof fetch}):OwnerCiPort{
 const {uid,root,store}=config,fetcher=config.fetcher??fetch,ownerKey=sha(uid),requestId=(base:string,promote=false)=>sha(JSON.stringify([SYSTEM_PROJECT_REPO,ownerCiLabelRecipe.id,base,...(promote?['candidate-branch']:[])])),path=(base:string,promote=false)=>root+'/sourceCiJobs/'+requestId(base,promote)
 const verifiedGrant=async()=>{const g=await config.grant();return g&&str(g.token)&&g.repositoryId===repoId&&scoped(g.permissions)&&g.expiresAt>Date.now()&&/^[a-z0-9][a-z0-9-]{1,80}\[bot\]$/.test(g.actor)?g:null}
 const ref=async(g:OwnerCiGrant)=>{const r=await json(await request(fetcher,repoPath+'/git/ref/heads/main',g.token));return r.ref==='refs/heads/main'&&r.object?.type==='commit'&&gitHash(r.object.sha)?r.object.sha as string:null}
 const body=(base:string,state:OwnerCiRun['state'],promote=false):OwnerCiRun=>({schema:'ourstudio.owner-ci-run.v1',recipe:ownerCiLabelRecipe.id,base,requestId:requestId(base,promote),state,...(promote?{candidateBranch:true as const}:{})})
 const read=(x:Record<string,unknown>|null,base:string,promote=false)=>x?.ownerKey===ownerKey&&x.base===base&&x.requestId===requestId(base,promote)&&x.recipe===ownerCiLabelRecipe.id&&(promote?x.candidateBranch===true:x.candidateBranch===undefined)&&['reserved','accepted-not-confirmed','unknown'].includes(String(x.state))?x:null
 return {async base(){try{const g=await verifiedGrant();return g?await ref(g):null}catch{return null}},async dispatch(r,recheck){if(!validOwnerCiDispatchRequest(r)||!await recheck())return null;const g=await verifiedGrant();if(!g||await ref(g)!==r.base||!await recheck())return null
  const promote=r.candidateBranch===true,p=path(r.base,promote),reservation=body(r.base,'reserved',promote),first=await store.transaction(async tx=>{const old=await tx.get(p);if(old){if(!read(old,r.base,promote))throw Error('Existing dispatch reservation invalid.');return false}tx.create(p,{ownerKey,...reservation});return true});if(!first)return body(r.base,'unknown',promote)
  let state:OwnerCiRun['state']='unknown';try{if(!await recheck()||await ref(g)!==r.base)return body(r.base,state,promote);const response=await request(fetcher,repoPath+'/actions/workflows/'+workflow+'/dispatches',g.token,'POST',{ref:'main',inputs:{recipe:r.recipe,base:r.base,request_id:reservation.requestId,...(promote?{candidate_branch:true}:{})}});if(response.status===204)state='accepted-not-confirmed'}finally{await store.transaction(async tx=>{const old=await tx.get(p);if(!read(old,r.base,promote))throw Error('Dispatch reservation missing.');tx.set(p,{ownerKey,...body(r.base,state,promote)})})}return body(r.base,state,promote)
 },async status(base,rid){if(!gitHash(base)||!validRequestId(rid))return null;const promote=rid===requestId(base,true);if(!promote&&rid!==requestId(base))return null;const old=read(await store.get(path(base,promote)),base,promote);if(!old)return null;const g=await verifiedGrant();if(!g)return null;const data=await json(await request(fetcher,repoPath+'/actions/workflows/'+workflow+'/runs?event=workflow_dispatch&branch=main&head_sha='+base+'&per_page=100',g.token));if(!Array.isArray(data.workflow_runs))return null
  const matches=data.workflow_runs.filter((r:any)=>r?.event==='workflow_dispatch'&&r.head_branch==='main'&&r.head_sha===base&&r.display_title===runTitle(ownerCiLabelRecipe.id,rid)&&r.repository?.id===repoId&&r.repository?.full_name===SYSTEM_PROJECT_REPO&&r.path==='.github/workflows/'+workflow&&r.actor?.login===g.actor&&id(r.id)&&r.html_url==='https://github.com/'+SYSTEM_PROJECT_REPO+'/actions/runs/'+r.id);if(matches.length!==1)return body(base,'unknown',promote);const r=matches[0];let state:OwnerCiRun['state']=r.status==='completed'?'checks-failed':r.status==='in_progress'?'running':'queued';if(r.status==='completed'&&r.conclusion==='success'){// A skipped owner/actor guard can appear as a successful run. Require the actual qualification job and execution step.
   const info=await json(await request(fetcher,repoPath+'/actions/runs/'+r.id+'/jobs?filter=latest',g.token));const jobs=Array.isArray(info.jobs)?info.jobs.filter((j:any)=>j.name==='qualify'&&j.run_id===r.id&&j.head_sha===base&&j.status==='completed'&&j.conclusion==='success'):[];if(jobs.length===1&&Array.isArray(jobs[0].steps)&&['Install exact locked dependencies','Run bounded Neo leaf and independent checks without write credentials'].every(name=>jobs[0].steps.filter((s:any)=>s.name===name&&s.status==='completed'&&s.conclusion==='success').length===1))state='checks-passed'
   if(promote&&state==='checks-passed'){
    state='checks-failed';const jobs=info.jobs.filter((j:any)=>j.name==='promote_candidate'&&j.run_id===r.id&&j.head_sha===base&&j.status==='completed'&&j.conclusion==='success'&&Array.isArray(j.steps)&&j.steps.filter((s:any)=>s.name==='Create exact verified candidate branch'&&s.status==='completed'&&s.conclusion==='success').length===1);
    if(jobs.length===1){const branch='dojo/source-'+rid.slice(0,32),branchRef=await json(await request(fetcher,repoPath+'/git/ref/heads/'+branch,g.token)),commit=branchRef.object?.sha;if(branchRef.ref==='refs/heads/'+branch&&branchRef.object?.type==='commit'&&gitHash(commit)){
      const [c,compare,before,after]=await Promise.all(['/git/commits/'+commit,'/compare/'+base+'...'+commit,'/contents/'+ownerCiLabelRecipe.path+'?ref='+base,'/contents/'+ownerCiLabelRecipe.path+'?ref='+commit].map(async suffix=>json(await request(fetcher,repoPath+suffix,g.token))));
      const get=(x:any)=>x?.type==='file'&&x.path===ownerCiLabelRecipe.path&&x.encoding==='base64'&&typeof x.content==='string'?Buffer.from(x.content,'base64'):null,source=get(before),candidate=get(after),needle='>'+ownerCiLabelRecipe.before+'<',replacement='>'+ownerCiLabelRecipe.after+'<';
      if(source&&candidate&&source.length<=512000&&source.toString().split(needle).length===2&&Buffer.from(source.toString().replace(needle,replacement)).equals(candidate)&&c.sha===commit&&c.parents?.length===1&&c.parents[0].sha===base&&compare.ahead_by===1&&compare.behind_by===0&&compare.merge_base_commit?.sha===base&&compare.commits?.length===1&&compare.commits[0].sha===commit&&compare.files?.length===1&&compare.files[0].filename===ownerCiLabelRecipe.path&&compare.files[0].status==='modified'&&compare.files[0].sha===after.sha&&createHash('sha1').update('blob '+candidate.length+'\0').update(candidate).digest('hex')===after.sha)return {...body(base,'candidate-branch-verified',true),runId:r.id,url:r.html_url,branch,commit}
    }}
   }
  }return {...body(base,state,promote),runId:r.id,url:r.html_url}
 }}
}
