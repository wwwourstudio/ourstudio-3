/** Public GitHub metadata audit. Neo receives only an explicitly scoped repository
 * and optional PR number. Never credentials, site data, instructions from sources,
 * source code, or permission to mutate GitHub. Dojo derives the repair plan. */
export type AuditIntent={repo:string;pr:number|null}
export type AuditPin={number:number|null;sha:string;branch:string;state:'open'|'closed'|'default'}
export type AuditSnapshot={repo:string;truncated:boolean;pins:AuditPin[]}
export type AuditJob={id:number;name:string;firstFailure:string|null}
export type AuditRun={id:number;workflow:number;attempt:number;name:string;status:string;conclusion:string|null;details:'complete'|'unavailable'|'not-requested';jobs:AuditJob[]}
export type AuditReport={pin:AuditPin;coverage:'complete'|'partial'|'unavailable';runs:AuditRun[]}
export type GithubAuditReceipt={schema:'dojo.neo.github-audit.v1';intent:AuditIntent;observedAt:string;snapshot:AuditSnapshot;reports:AuditReport[];stable:boolean;siteChanged:false;githubChanged:false}
export type AuditTask={kind:'snapshot';intent:AuditIntent}|{kind:'ci';intent:AuditIntent;pin:AuditPin}

const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)
const positive=(x:unknown):x is number=>Number.isSafeInteger(x)&&Number(x)>0
const sha=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x)
const repo=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9_.-]{1,100}$/.test(x)&&!x.split('/').some(v=>v==='.'||v==='..')
const clean=(x:unknown,max=140)=>typeof x==='string'?x.replace(/[\x00-\x1f\x7f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,max).trim():''
const safe=(x:unknown,max=140):x is string=>typeof x==='string'&&x.length>0&&clean(x,max)===x
const branch=(x:unknown):x is string=>typeof x==='string'&&x.length>0&&x.length<=200&&!/[\x00-\x20\x7f<>]/.test(x)&&!x.split('/').some(v=>v==='.'||v==='..')
const key=(x:unknown,keys:string)=>record(x)&&Object.keys(x).sort().join(',')===keys
const statuses=['queued','in_progress','completed','waiting','pending','requested','action_required']
const conclusions=['success','failure','cancelled','timed_out','action_required','neutral','skipped','stale','startup_failure']
const failed=(c:unknown)=>['failure','timed_out','startup_failure','action_required'].includes(String(c))
const list=(x:unknown):any[]=>{if(!Array.isArray(x))throw Error('GitHub response incomplete');return x}
const MAX_PR=3,MAX_RUNS=20,MAX_FAILURE_DETAILS=2,MAX_JOBS=20
export function isGithubAuditRequest(text:string){return /^(?:please\s+)?(?:audit|inspect|fix|repair|check)\s+github\b/i.test(text.trim())}
export function parseGithubAuditIntent(text:string):AuditIntent|null {
 const m=/^(?:please\s+)?(?:audit|inspect|fix|repair|check)\s+github\s+([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)(?:\s+#([1-9][0-9]{0,8}))?$/i.exec(text.trim())
 if(!m||!repo(m[1]))return null
 return {repo:m[1].toLowerCase(),pr:m[2]?Number(m[2]):null}
}
export function validAuditIntent(x:unknown):x is AuditIntent{return key(x,'pr,repo')&&repo((x as AuditIntent).repo)&&((x as AuditIntent).pr===null||positive((x as AuditIntent).pr))}
export function validPin(x:unknown):x is AuditPin {
 if(!key(x,'branch,number,sha,state'))return false
 const p=x as AuditPin;return sha(p.sha)&&branch(p.branch)&&((p.number===null&&p.state==='default')||(positive(p.number)&&['open','closed'].includes(p.state)))
}
function normalizePR(raw:any,intent:AuditIntent):AuditPin{
 if(!record(raw)||!positive(raw.number)||!record(raw.base)||!record(raw.base.repo)||String(raw.base.repo.full_name).toLowerCase()!==intent.repo.toLowerCase()||!record(raw.head))throw Error('GitHub pull request scope mismatch')
 const pin={number:raw.number,sha:raw.head.sha,branch:raw.head.ref,state:raw.state}
 if(!validPin(pin)||(intent.pr!==null&&pin.number!==intent.pr))throw Error('Invalid GitHub pull request pin')
 return pin
}
async function get(intent:AuditIntent,path:string,fetcher:typeof fetch){
 if(!validAuditIntent(intent))throw Error('Invalid public GitHub repository')
 const url=new URL('https://api.github.com/repos/'+intent.repo+path)
 const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),7000)
 try{const r=await fetcher(url,{method:'GET',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});
 if(!r.ok||!r.headers.get('content-type')?.includes('json'))throw Error('Public GitHub metadata unavailable or rate limited')
 const body=await r.text();if(body.length>2_000_000)throw Error('GitHub response too large');return JSON.parse(body)}finally{clearTimeout(timer)}
}
export async function snapshotGithub(intent:AuditIntent,fetcher:typeof fetch=fetch):Promise<AuditSnapshot>{
 const meta=await get(intent,'',fetcher);if(String(meta?.full_name).toLowerCase()!==intent.repo.toLowerCase()||meta.private!==false||!branch(meta.default_branch))throw Error('Repository not verified as public')
 if(intent.pr!==null)return {repo:intent.repo,truncated:false,pins:[normalizePR(await get(intent,'/pulls/'+intent.pr,fetcher),intent)]}
 const [commit,prs]=await Promise.all([get(intent,'/commits/'+encodeURIComponent(meta.default_branch),fetcher),get(intent,'/pulls?state=open&per_page='+(MAX_PR+1),fetcher)])
 if(!sha(commit?.sha))throw Error('Default branch head unavailable')
 const rows=list(prs);if(rows.length>MAX_PR+1)throw Error('Invalid PR page')
 const pins:AuditPin[]=[{number:null,sha:commit.sha,branch:meta.default_branch,state:'default'},...rows.slice(0,MAX_PR).map(row=>normalizePR(row,intent))]
 if(!validAuditSnapshot(intent,{repo:intent.repo,truncated:rows.length>MAX_PR,pins}))throw Error('Invalid GitHub snapshot')
 return {repo:intent.repo,truncated:rows.length>MAX_PR,pins}
}
export function validAuditSnapshot(intent:AuditIntent,x:unknown):x is AuditSnapshot{
 if(!validAuditIntent(intent)||!key(x,'pins,repo,truncated'))return false
 const s=x as AuditSnapshot;return s.repo===intent.repo&&typeof s.truncated==='boolean'&&Array.isArray(s.pins)&&s.pins.every(validPin)&&new Set(s.pins.map(p=>p.number)).size===s.pins.length&&(intent.pr===null?s.pins.length>=1&&s.pins.length<=MAX_PR+1&&s.pins[0].number===null&&s.pins.slice(1).every(p=>p.number!==null&&p.state==='open')&&(!s.truncated||s.pins.length===MAX_PR+1):s.pins.length===1&&!s.truncated&&s.pins[0].number===intent.pr)
}
export async function inspectGithubCI(intent:AuditIntent,pin:AuditPin,fetcher:typeof fetch=fetch):Promise<AuditReport>{
 if(!validAuditIntent(intent)||!validPin(pin)||(intent.pr!==null&&pin.number!==intent.pr))throw Error('Invalid exact head scope')
 const event=pin.number===null?'push':'pull_request'
 try{
 const body=await get(intent,'/actions/runs?head_sha='+pin.sha+'&event='+event+'&per_page='+MAX_RUNS+(pin.number===null?'&branch='+encodeURIComponent(pin.branch):''),fetcher)
 if(!Number.isSafeInteger(body.total_count)||body.total_count<0)throw Error('Invalid run count')
 const rows=list(body.workflow_runs);if(rows.length>MAX_RUNS||body.total_count<rows.length)throw Error('Invalid run page')
 let coverage:AuditReport['coverage']=body.total_count===rows.length?'complete':'partial'
 const latest=new Map<number,AuditRun>()
 for(const row of rows){
  if(row.head_sha!==pin.sha||row.event!==event||row.head_branch!==pin.branch||!positive(row.id)||!positive(row.workflow_id)||!positive(row.run_attempt)||!safe(clean(row.name))||!statuses.includes(row.status)||!(row.conclusion===null||conclusions.includes(row.conclusion)))throw Error('CI evidence scope mismatch')
  const out:AuditRun={id:row.id,workflow:row.workflow_id,attempt:row.run_attempt,name:clean(row.name),status:row.status,conclusion:row.conclusion,details:'not-requested',jobs:[]}
  const prior=latest.get(out.workflow);if(!prior||out.id>prior.id||(out.id===prior.id&&out.attempt>prior.attempt))latest.set(out.workflow,out)
 }
 const runs=[...latest.values()].sort((a,b)=>b.id-a.id)
 for(const run of runs.filter(r=>failed(r.conclusion)).slice(0,MAX_FAILURE_DETAILS)){
  try{
   const res=await get(intent,'/actions/runs/'+run.id+'/attempts/'+run.attempt+'/jobs?per_page='+MAX_JOBS,fetcher)
   const jobs=list(res.jobs);if(res.total_count!==jobs.length||jobs.length>MAX_JOBS)throw Error('Job page incomplete')
   run.jobs=jobs.filter(j=>failed(j.conclusion)).map(j=>{
    if(!positive(j.id)||j.run_id!==run.id||j.run_attempt!==run.attempt||j.head_sha!==pin.sha||!safe(clean(j.name)))throw Error('Job scope mismatch')
    const steps=list(j.steps).filter(s=>failed(s.conclusion)).sort((a,b)=>Number(a.number)-Number(b.number))
    return {id:j.id,name:clean(j.name),firstFailure:clean(steps[0]?.name)||null}
   });run.details='complete'
  }catch{run.details='unavailable';run.jobs=[];coverage='partial'}
 }
 if(runs.some(r=>failed(r.conclusion)&&r.details!=='complete'))coverage='partial'
 return {pin,coverage,runs}
 }catch{return {pin,coverage:'unavailable',runs:[]}}
}
export function validAuditReport(pin:AuditPin,x:unknown):x is AuditReport {
 if(!key(x,'coverage,pin,runs'))return false
 const r=x as AuditReport
 return validPin(r.pin)&&JSON.stringify(pin)===JSON.stringify(r.pin)&&['complete','partial','unavailable'].includes(r.coverage)&&Array.isArray(r.runs)&&r.runs.length<=MAX_RUNS&&(r.coverage!=='unavailable'||r.runs.length===0)&&new Set(r.runs.map(v=>v.workflow)).size===r.runs.length&&r.runs.every(v=>key(v,'attempt,conclusion,details,id,jobs,name,status,workflow')&&positive(v.id)&&positive(v.workflow)&&positive(v.attempt)&&safe(v.name)&&statuses.includes(v.status)&&(v.conclusion===null||conclusions.includes(v.conclusion))&&['complete','unavailable','not-requested'].includes(v.details)&&Array.isArray(v.jobs)&&v.jobs.length<=MAX_JOBS&&(v.details==='complete'||v.jobs.length===0)&&v.jobs.every(j=>key(j,'firstFailure,id,name')&&positive(j.id)&&safe(j.name)&&(j.firstFailure===null||safe(j.firstFailure)))&&(!failed(v.conclusion)||r.coverage!=='complete'||v.details==='complete'))
}
export function verifyGithubAuditReceipt(intent:AuditIntent,x:unknown):x is GithubAuditReceipt{
 try{if(!key(x,'githubChanged,intent,observedAt,reports,schema,siteChanged,snapshot,stable'))return false;const v=x as GithubAuditReceipt;return v.schema==='dojo.neo.github-audit.v1'&&JSON.stringify(v.intent)===JSON.stringify(intent)&&v.siteChanged===false&&v.githubChanged===false&&typeof v.stable==='boolean'&&new Date(v.observedAt).toISOString()===v.observedAt&&validAuditSnapshot(intent,v.snapshot)&&Array.isArray(v.reports)&&v.reports.length===v.snapshot.pins.length&&v.reports.every((r,i)=>validAuditReport(v.snapshot.pins[i],r))}catch{return false}
}
export function auditStatus(r:AuditReport){if(r.runs.some(v=>failed(v.conclusion)))return 'failed';if(r.coverage!=='complete'||!r.runs.length)return 'unverified';if(r.runs.some(v=>v.status!=='completed'||v.conclusion===null))return 'pending';return r.runs.every(v=>v.conclusion==='success')?'observed workflows passed':'unverified'}
/** Historical first diagnostic was independently read from the exact public job
 * log. A failed step name alone is not a diagnosis, and this lesson does not
 * authorize applying a guessed patch to a new PR. */
export const GITHUB_REPAIR_LESSON=Object.freeze({repo:'wwwourstudio/ourstudio-3',pr:38,head:'30fa91329f18975e7c63cfa81255b125c8a3f4f8',run:52598832534,attempt:1,job:162759124880,step:'Dojo production deny-only and advisory contracts',diagnostic:'ERR_MODULE_NOT_FOUND: src/promptBrief imported by src/plannerContract.ts',strategy:'Reproduce the exact locked Node advisory test on the failing head. Check the import resolution first; qualify a minimal explicit .ts import, then rerun. If the fixture then exposes a missing copied source, fix its fixture dependency separately. Preserve verified source and all deny-only checks.'})
export function repairPlan(receipt:GithubAuditReceipt,r:AuditReport){
 const plan=['Pin the reported head; do not edit main.']
 if(!receipt.stable)return [...plan,'The repository changed or could not be rechecked. Refresh before relying on this evidence.']
 if(auditStatus(r)==='failed'){
 plan.push('Open each failed job and isolate its first failed step. Read the actual first diagnostic; do not assume later skipped stages failed.')
 const l=GITHUB_REPAIR_LESSON
 if(receipt.intent.repo===l.repo&&r.pin.number===l.pr&&r.pin.sha===l.head&&r.runs.some(run=>run.id===l.run&&run.attempt===l.attempt&&run.jobs.some(j=>j.id===l.job&&j.firstFailure===l.step)))plan.push(l.diagnostic,l.strategy)
 plan.push('Reproduce that exact test with pinned dependencies. Branch the smallest causal leaf, make a minimal correction, then run the scoped test and full checks on the candidate head. Verify CI against the new exact head before any approval to merge.')
 }else if(auditStatus(r)==='observed workflows passed')plan.push('The observed Actions workflows passed on this exact head. Required-check completeness, merge authorization and deployed health are separate.')
 else plan.push('Retrieve missing or pending exact-head workflow evidence before deciding a repair.')
 return plan
}
export function githubAuditReply(r:GithubAuditReceipt){const status=r.reports.map(a=>((a.pin.number===null?'Default branch':'PR #'+a.pin.number)+': '+auditStatus(a))).join('; ');return 'I inspected public GitHub metadata for '+r.intent.repo+'. '+status+'. '+(!r.stable?'The snapshot is stale or could not be rechecked. ':r.snapshot.truncated?'Only the first three open pull requests were inspected. ':'')+'No merge, deletion, code change or deployment occurred.'}
