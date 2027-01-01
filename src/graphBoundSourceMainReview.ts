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
