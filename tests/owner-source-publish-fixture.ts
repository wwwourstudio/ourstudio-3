import assert from 'node:assert/strict'
import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {validOwnerSourcePublishRequest,type OwnerSourcePublishRequest} from '../src/ownerSourcePublish'
import {createOwnerSourcePublishPort} from '../src/server/githubOwnerSourcePublish'
import type {OwnerCiGrant,OwnerCiRun} from '../src/server/githubOwnerCi'
import type {PrivateAdminStore,PrivateDocument,PrivateTransaction} from '../src/server/firebasePrivateAdmin'
import {pushExactMain,sourcePublishId,verifiedPriorRun} from '../scripts/publish-owner-source.mjs'
const base='a'.repeat(40),commit='b'.repeat(40),rid='c'.repeat(64),branch='dojo/source-'+rid.slice(0,32),actor='fixture-app[bot]',repo='wwwourstudio/ourstudio-3'
const request:OwnerSourcePublishRequest={base,requestId:rid,runId:123,branch,commit,explicit:true}
const original:OwnerCiRun={schema:'ourstudio.owner-ci-run.v1',state:'candidate-branch-verified',recipe:'account-history-label',base,requestId:rid,runId:123,url:'https://github.com/'+repo+'/actions/runs/123',candidateBranch:true,branch,commit}
function fixture(){
 const docs=new Map<string,PrivateDocument>(),writes:any[]=[];let current=base,candidate:OwnerCiRun|null=original,grant:OwnerCiGrant|null={token:'synthetic-actions-only',actor,repositoryId:1514777180,expiresAt:Date.now()+100000,permissions:{actions:'write',contents:'read',metadata:'read'}},providerStatus=204
 let queue=Promise.resolve()
 const store:PrivateAdminStore={async get(p){return docs.get(p)??null},transaction<T>(fn:(tx:PrivateTransaction)=>Promise<T>){const job=queue.then(()=>fn({async get(p){return docs.get(p)??null},set(p,v){docs.set(p,v)},create(p,v){assert(!docs.has(p));docs.set(p,v)}}));queue=job.then(()=>{},()=>{});return job}}
 const fetched=async(input:any,init:any)=>{const u=new URL(String(input));assert.equal(u.origin,'https://api.github.com');assert.equal(init.headers.Authorization,'Bearer synthetic-actions-only')
  if(init.method==='POST'){writes.push({path:u.pathname,data:JSON.parse(init.body)});return new Response(null,{status:providerStatus})}
  if(u.pathname.endsWith('/runs'))return Response.json({workflow_runs:[{id:456,repository:{id:1514777180,full_name:repo},path:'.github/workflows/publish-owner-source.yml',head_branch:'main',head_sha:base,event:'workflow_dispatch',actor:{login:actor},triggering_actor:{login:actor},display_title:'Publish source '+sourcePublishId(request),html_url:'https://github.com/'+repo+'/actions/runs/456',status:'completed',conclusion:'success'}]})
  if(u.pathname.endsWith('/jobs'))return Response.json({jobs:[{name:'requalify',steps:['Install exact locked dependencies','Repeat independent source qualification without write credentials']},{name:'publish_exact',steps:['Verify prior run, exact candidate and non-force main readback']}].map(j=>({...j,steps:j.steps.map(name=>({name,status:'completed',conclusion:'success'})),run_id:456,head_sha:base,status:'completed',conclusion:'success'}))})
  throw Error('Unexpected provider call')
 }
 const port=createOwnerSourcePublishPort({uid:'fixture-owner',root:'local-owner-ci',store,grant:async()=>grant,readMain:async()=>current,readCandidate:async()=>candidate,fetcher:fetched as typeof fetch})
 return {port,writes,set current(v:string){current=v},set candidate(v:OwnerCiRun|null){candidate=v},set providerStatus(v:number){providerStatus=v},set grant(v:OwnerCiGrant|null){grant=v}}
}
export {base,commit,rid,branch,actor,repo,request,original,fixture}
