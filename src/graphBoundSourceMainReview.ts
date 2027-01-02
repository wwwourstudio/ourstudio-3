import {canonicalJson,sha256} from './releaseProtocol'
import type {GraphSourceHandoffReview} from './graphBoundSourceHandoff'
import {validOwnerSourcePublishRequest,type OwnerSourcePublishRequest} from './ownerSourcePublish'
import type {OwnerCiRun} from './server/githubOwnerCi'
export type GraphSourceMainReview={schema:'ourstudio.graph-source-main-review.v1';handoffDigest:string;ownerScope:string;candidateDigest:string;graphReceiptDigest:string;compilerOutputDigest:string;afterFileDigest:string;matrixDigest:string;sourceTree:string;request:OwnerSourcePublishRequest;reviewDigest:string}
type Ports={current:()=>boolean;signal:AbortSignal;review:()=>Promise<GraphSourceHandoffReview>;readBranch:()=>Promise<OwnerCiRun|null>;readMain:()=>Promise<string>}
function ensure(p:Ports){if(!p.current()||p.signal.aborted)throw Error('The owner or graph publication scope changed. No publication requested.')}
export async function reviewGraphSourceMain(handoff:GraphSourceHandoffReview,expectedRun:OwnerCiRun,ports:Ports):Promise<GraphSourceMainReview>{
 ensure(ports);if(expectedRun.schema!=='ourstudio.owner-ci-run.v1'||expectedRun.state!=='candidate-branch-verified'||expectedRun.requestId!==handoff.requestId||expectedRun.base!==handoff.sourceRevision||expectedRun.candidateBranch!==true||expectedRun.recipe!==(handoff.request.kind==='className'?'static-class':'static-label')||canonicalJson(expectedRun.label)!==canonicalJson(handoff.request))throw Error('An exact verified graph candidate branch is required.')
 const request={base:expectedRun.base,requestId:expectedRun.requestId,runId:expectedRun.runId,branch:expectedRun.branch,commit:expectedRun.commit,explicit:true}
 if(!validOwnerSourcePublishRequest(request)||expectedRun.url!=='https://github.com/wwwourstudio/ourstudio-3/actions/runs/'+request.runId)throw Error('Candidate CI receipt invalid.')
 if(await ports.readMain()!==request.base)throw Error('Main changed. Prepare a fresh candidate before publishing.')
 const fresh=await ports.review();ensure(ports);if(canonicalJson(fresh)!==canonicalJson(handoff))throw Error('The exact graph or candidate review changed.')
 const branch=await ports.readBranch();ensure(ports);if(!branch||canonicalJson(branch)!==canonicalJson(expectedRun))throw Error('Exact candidate branch or CI receipt changed. No publication requested.')
 if(await ports.readMain()!==request.base)throw Error('Main changed during review. No publication requested.');ensure(ports)
 const body={schema:'ourstudio.graph-source-main-review.v1' as const,handoffDigest:handoff.reviewDigest,ownerScope:handoff.ownerScope,candidateDigest:handoff.candidateDigest,graphReceiptDigest:handoff.graphReceiptDigest,compilerOutputDigest:handoff.compilerOutputDigest,afterFileDigest:handoff.afterFileDigest,matrixDigest:handoff.matrixDigest,sourceTree:handoff.sourceTree,request}
 return {...body,reviewDigest:await sha256(canonicalJson(body))}
}
export async function authorizeGraphSourceMain(review:GraphSourceMainReview,request:OwnerSourcePublishRequest,handoff:GraphSourceHandoffReview,run:OwnerCiRun,ports:Ports){
 if(canonicalJson(request)!==canonicalJson(review.request))throw Error('Publication request differs from the exact review.')
 const fresh=await reviewGraphSourceMain(handoff,run,ports);ensure(ports)
 if(canonicalJson(fresh)!==canonicalJson(review))throw Error('Publication review changed. No publication requested.')
}

import type {MatrixDraft} from './matrixGraphDraft'
import {matrixScope,validateMatrixDraft} from './matrixGraphDraft'
import type {ReusableGraphOperation} from './graphExecutionAdmission'
export const GRAPH_MAIN_REVIEW_OPERATION='ourstudio.graph-source-publication-review.v1'
export const GRAPH_MAIN_REVIEW_LABEL='Protected automatic release v1 - Verify exact graph main review'
export type GraphMainObservationInput={schema:typeof GRAPH_MAIN_REVIEW_OPERATION;leaf:string;revision:number;graphDigest:string;candidateDigest:string;requestId:string;candidateCommit:string;candidateRunId:number}
type MainObservationPorts={ownerScope:string;current:()=>boolean;readDraft:()=>Promise<MatrixDraft>;review:(input:GraphMainObservationInput,signal:AbortSignal)=>Promise<GraphSourceMainReview>}
const hex=(v:unknown,n=64):v is string=>typeof v==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(v)
export function validGraphMainObservationInput(v:unknown):v is GraphMainObservationInput{
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).sort().join(',')!=='candidateCommit,candidateDigest,candidateRunId,graphDigest,leaf,requestId,revision,schema')return false
 const x=v as GraphMainObservationInput
 return x.schema===GRAPH_MAIN_REVIEW_OPERATION&&typeof x.leaf==='string'&&/^matrix-draft-[a-f0-9-]{36}$/.test(x.leaf)&&Number.isSafeInteger(x.revision)&&x.revision>=0&&hex(x.graphDigest)&&hex(x.candidateDigest)&&hex(x.requestId)&&hex(x.candidateCommit,40)&&Number.isSafeInteger(x.candidateRunId)&&x.candidateRunId>0
}
/** Single read-only operation: verify the exact existing main review against
 * actual current owner, Matrix, compiled archive, branch and main readback.
 * A review receipt never grants a publication action. */
export function graphMainReviewObservationOperation(p:MainObservationPorts):ReusableGraphOperation{
 const check=(s:AbortSignal)=>{if(!p.current()||s.aborted||!hex(p.ownerScope))throw Error('Protected publication review scope changed.')}
 async function observe(v:unknown,s:AbortSignal){
  if(!validGraphMainObservationInput(v))throw Error('Exact typed source publication review required.')
  const pin=async()=>{check(s);const d=await p.readDraft(),r=d.records.find(r=>r.id===v.leaf);if(!validateMatrixDraft(d)||d.revision!==v.revision||await sha256(JSON.stringify(d))!==v.graphDigest||matrixScope(v.leaf,d)!=='protected'||!r||r.label!==GRAPH_MAIN_REVIEW_LABEL||r.requires.length||d.records.some(r=>r.parent===v.leaf)||r.checks.filter(x=>x.startsWith('operation:')).join()!=='operation:'+GRAPH_MAIN_REVIEW_OPERATION||!r.checks.includes('effect:read-only-observation')||JSON.stringify(r.inputs)!==JSON.stringify([GRAPH_MAIN_REVIEW_OPERATION])||JSON.stringify(r.outputs)!==JSON.stringify(['ourstudio.graph-source-publication-review-result.v1'])||r.checks.filter(x=>x.startsWith('verifier:')).join()!=='verifier:ourstudio.graph-source-publication-review-verifier.v1')throw Error('Exact atomic protected publication review leaf unavailable.');check(s)}
  await pin();const review=await p.review(v,s),{reviewDigest,...body}=review
  if(review.schema!=='ourstudio.graph-source-main-review.v1'||review.ownerScope!==p.ownerScope||review.candidateDigest!==v.candidateDigest||review.matrixDigest!==v.graphDigest||review.request.requestId!==v.requestId||review.request.commit!==v.candidateCommit||review.request.runId!==v.candidateRunId||!validOwnerSourcePublishRequest(review.request)||!hex(review.handoffDigest)||!hex(review.graphReceiptDigest)||!hex(review.compilerOutputDigest)||!hex(review.afterFileDigest)||!hex(review.sourceTree,40)||await sha256(canonicalJson(body))!==reviewDigest)throw Error('Exact protected publication review evidence differs.')
  await pin();return {schema:'ourstudio.graph-source-publication-review-result.v1',leaf:v.leaf,ownerScope:p.ownerScope,revision:v.revision,graphDigest:v.graphDigest,candidateDigest:v.candidateDigest,review,reviewDigest,state:'exact-main-review-observed',benchmarkVerified:false,sourceChanged:false,workerStarted:false,publishAuthorized:false,mainVerified:false,hostingVerified:false}
 }
 return {id:GRAPH_MAIN_REVIEW_OPERATION,inputSchema:GRAPH_MAIN_REVIEW_OPERATION,outputSchema:'ourstudio.graph-source-publication-review-result.v1',verifierId:'ourstudio.graph-source-publication-review-verifier.v1',validateInput:validGraphMainObservationInput,execute:(v,s)=>observe(v,s),verify:async(v,out,s)=>{try{return canonicalJson(await observe(v,s))===canonicalJson(out)}catch{return false}}}
}
