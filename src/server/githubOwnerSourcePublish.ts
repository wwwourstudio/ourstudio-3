// Actions-only owner publication dispatch. Never holds contents:write or Firebase authority.
import {createHash} from 'node:crypto'
import type {OwnerCiGrant,OwnerCiRun} from './githubOwnerCi.ts'
import type {PrivateAdminStore} from './firebasePrivateAdmin.ts'
import {SYSTEM_PROJECT_REPO} from '../protectedSystemProject.ts'
import {ownerSourcePublishIdentity,ownerSourcePublishWorkflow,validOwnerSourcePublishRequest,type OwnerSourcePublishRequest,type OwnerSourcePublishRun} from '../ownerSourcePublish.ts'
const sha=(s:string)=>createHash('sha256').update(s).digest('hex'),repoId=1514777180,api='https://api.github.com/repos/'+SYSTEM_PROJECT_REPO
const scopedGrant=(g:OwnerCiGrant|null):g is OwnerCiGrant=>Boolean(g&&typeof g.token==='string'&&g.token&&g.repositoryId===repoId&&g.expiresAt>Date.now()&&/^[a-z0-9][a-z0-9-]{1,80}\[bot\]$/.test(g.actor)&&Object.keys(g.permissions).sort().join(',')==='actions,contents,metadata'&&g.permissions.actions==='write'&&g.permissions.contents==='read'&&g.permissions.metadata==='read')
const validId=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
export type OwnerSourcePublishPort={publish(r:OwnerSourcePublishRequest,recheck:()=>Promise<boolean>):Promise<OwnerSourcePublishRun|null>;publishStatus(publishId:string):Promise<OwnerSourcePublishRun|null>}
export function createOwnerSourcePublishPort(config:{uid:string;root:string;store:PrivateAdminStore;grant:()=>Promise<OwnerCiGrant|null>;readCandidate:(base:string,requestId:string)=>Promise<OwnerCiRun|null>;readMain:(grant:OwnerCiGrant)=>Promise<string|null>;fetcher?:typeof fetch}):OwnerSourcePublishPort{
 const ownerKey=sha(config.uid),fetcher=config.fetcher??fetch,path=(pid:string)=>config.root+'/sourceCiJobs/'+pid
 const publishId=(r:OwnerSourcePublishRequest)=>sha(ownerSourcePublishIdentity(r))
 const body=(r:OwnerSourcePublishRequest,state:OwnerSourcePublishRun['state']):OwnerSourcePublishRun=>({schema:'ourstudio.owner-source-publish.v1',publishId:publishId(r),request:r,state})
 const read=(v:Record<string,unknown>|null,id:string)=>v&&v.ownerKey===ownerKey&&v.schema==='ourstudio.owner-source-publish.v1'&&v.publishId===id&&validOwnerSourcePublishRequest(v.request)&&publishId(v.request)===id&&['reserved','unknown','accepted-not-confirmed'].includes(String(v.state))?body(v.request,v.state as OwnerSourcePublishRun['state']):null
 const call=(g:OwnerCiGrant,suffix:string,method='GET',input?:unknown)=>fetcher(api+suffix,{method,headers:{Authorization:'Bearer '+g.token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(input===undefined?{}:{'Content-Type':'application/json'})},...(input===undefined?{}:{body:JSON.stringify(input)}),redirect:'error',signal:AbortSignal.timeout(10000)})
 const json=async(r:Response)=>{if(!r.ok)throw Error('Source publication provider unavailable.');const s=await r.text();if(s.length>1_000_000)throw Error('Source publication evidence too large.');return JSON.parse(s)}
 const candidateMatches=(r:OwnerSourcePublishRequest,c:OwnerCiRun|null)=>c?.state==='candidate-branch-verified'&&['static-label','static-class','account-history-label','repair-import'].includes(c.recipe)&&c.candidateBranch===true&&c.runId===r.runId&&c.base===r.base&&c.requestId===r.requestId&&c.branch===r.branch&&c.commit===r.commit
 return {
  async publish(r,recheck){
   if(!validOwnerSourcePublishRequest(r)||!await recheck())return null
   const pid=publishId(r),p=path(pid),existing=read(await config.store.get(p),pid)
   if(existing)return existing // no duplicate dispatch, even after unknown response
   const g=await config.grant(),candidate=await config.readCandidate(r.base,r.requestId)
   if(!scopedGrant(g)||!candidateMatches(r,candidate)||await config.readMain(g)!==r.base||!await recheck())return null
   const reserve=await config.store.transaction(async tx=>{const previous=await tx.get(p);if(previous){if(!read(previous,pid))throw Error('Publication reservation mismatch.');return false}tx.create(p,{ownerKey,...body(r,'reserved')});return true})
   if(!reserve)return read(await config.store.get(p),pid)
   let state:OwnerSourcePublishRun['state']='unknown'
   try{
    if(!scopedGrant(g)||!await recheck()||await config.readMain(g)!==r.base||!candidateMatches(r,await config.readCandidate(r.base,r.requestId))||!await recheck())return body(r,state)
    const run=candidate!,input={ref:'main',inputs:{recipe:run.recipe,base:r.base,request_id:r.requestId,candidate_run_id:String(r.runId),candidate_source_branch:r.branch,candidate_commit:r.commit,publish_id:pid,...(run.label?{source_path:run.label.path,source_before:run.label.before,source_after:run.label.after}:run.recipe==='repair-import'?{source_path:run.path}:{})}}
    if((await call(g,'/actions/workflows/'+ownerSourcePublishWorkflow+'/dispatches','POST',input)).status===204)state='accepted-not-confirmed'
   }finally{await config.store.transaction(async tx=>{if(!read(await tx.get(p),pid))throw Error('Publication reservation missing.');tx.set(p,{ownerKey,...body(r,state)})})}
   return body(r,state)
  },
  async publishStatus(pid){
   if(!validId(pid))return null
   const saved=read(await config.store.get(path(pid)),pid),g=await config.grant()
   if(!saved||!scopedGrant(g))return null
   const r=saved.request,data=await json(await call(g,'/actions/workflows/'+ownerSourcePublishWorkflow+'/runs?event=workflow_dispatch&branch=main&head_sha='+r.base+'&per_page=100'))
   const matches=Array.isArray(data.workflow_runs)?data.workflow_runs.filter((v:any)=>v?.event==='workflow_dispatch'&&v.head_branch==='main'&&v.head_sha===r.base&&v.display_title==='Publish source '+pid&&v.repository?.id===repoId&&v.repository?.full_name===SYSTEM_PROJECT_REPO&&v.path==='.github/workflows/'+ownerSourcePublishWorkflow&&v.actor?.login===g.actor&&v.triggering_actor?.login===g.actor&&Number.isSafeInteger(v.id)&&v.id>0&&v.html_url==='https://github.com/'+SYSTEM_PROJECT_REPO+'/actions/runs/'+v.id):[]
   if(matches.length!==1)return body(r,'unknown')
   const run=matches[0];let state:OwnerSourcePublishRun['state']=run.status==='completed'?'checks-failed':run.status==='in_progress'?'running':'queued'
   if(run.status==='completed'&&run.conclusion==='success'){
    state='unknown' // successful workflow alone is not a current exact main readback
    const jobs=await json(await call(g,'/actions/runs/'+run.id+'/jobs?filter=latest'))
    const exact=(name:string,steps:string[])=>Array.isArray(jobs.jobs)&&jobs.jobs.filter((j:any)=>j.name===name&&j.run_id===run.id&&j.head_sha===r.base&&j.status==='completed'&&j.conclusion==='success'&&Array.isArray(j.steps)&&steps.every(s=>j.steps.filter((x:any)=>x.name===s&&x.status==='completed'&&x.conclusion==='success').length===1)).length===1
    if(exact('requalify',['Install exact locked dependencies','Repeat independent source qualification without write credentials'])&&exact('publish_exact',['Verify prior run, exact candidate and non-force main readback'])&&await config.readMain(g)===r.commit)state='main-verified'
   }
   return {...body(r,state),runId:run.id,url:run.html_url}
  }
 }
}
