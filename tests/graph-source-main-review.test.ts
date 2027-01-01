import assert from 'node:assert/strict'
import {test} from 'node:test'
import {reviewGraphSourceMain,authorizeGraphSourceMain} from '../src/graphBoundSourceMainReview'
import type {GraphSourceHandoffReview} from '../src/graphBoundSourceHandoff'
import type {OwnerCiRun} from '../src/server/githubOwnerCi'
const base='a'.repeat(40),commit='b'.repeat(40),d='c'.repeat(64),label={path:'src/components/Title.tsx',kind:'className' as const,before:'font-normal',after:'font-bold'},rid='d'.repeat(64)
const handoff:GraphSourceHandoffReview={schema:'ourstudio.graph-source-handoff.v1',ownerScope:d,candidateDigest:d,graphReceiptDigest:d,compilerOutputDigest:d,matrixRevision:0,matrixDigest:d,sourceRevision:base,sourceTree:'e'.repeat(40),sourceBlob:'f'.repeat(40),afterFileDigest:d,request:label,requestId:rid,productionAuthorized:false,reviewDigest:d}
const run:OwnerCiRun={schema:'ourstudio.owner-ci-run.v1',recipe:'static-class',label,base,requestId:rid,state:'candidate-branch-verified',candidateBranch:true,runId:123,branch:'dojo/source-'+rid.slice(0,32),commit,url:'https://github.com/wwwourstudio/ourstudio-3/actions/runs/123'}
test('exact graph, branch, source and separate main review must hold before authorization',async()=>{
 let main=base,branch:OwnerCiRun|null=run,fresh=handoff,active=true
 const ports={signal:new AbortController().signal,current:()=>active,review:async()=>fresh,readBranch:async()=>branch,readMain:async()=>main}
 const r=await reviewGraphSourceMain(handoff,run,ports);await authorizeGraphSourceMain(r,r.request,handoff,run,ports)
 await assert.rejects(authorizeGraphSourceMain({...r,reviewDigest:'0'.repeat(64)},r.request,handoff,run,ports),/review changed/i)
 await assert.rejects(authorizeGraphSourceMain(r,{...r.request,commit:'1'.repeat(40)},handoff,run,ports),/differs/i)
 branch={...run,state:'unknown'};await assert.rejects(authorizeGraphSourceMain(r,r.request,handoff,run,ports),/branch or CI/i);branch=run
 main='2'.repeat(40);await assert.rejects(authorizeGraphSourceMain(r,r.request,handoff,run,ports),/Main changed/);main=base
 fresh={...handoff,matrixRevision:1};await assert.rejects(authorizeGraphSourceMain(r,r.request,handoff,run,ports),/graph or candidate/);fresh=handoff
 active=false;await assert.rejects(authorizeGraphSourceMain(r,r.request,handoff,run,ports),/scope changed/)
})
