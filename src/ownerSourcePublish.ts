import {SYSTEM_PROJECT_REPO,gitHash} from './protectedSystemProject.ts'
export type OwnerSourcePublishRequest={base:string;requestId:string;runId:number;branch:string;commit:string;explicit:true}
export const ownerSourcePublishWorkflow='publish-owner-source.yml'
export function validOwnerSourcePublishRequest(x:unknown):x is OwnerSourcePublishRequest{
 if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join(',')!=='base,branch,commit,explicit,requestId,runId')return false
 const r=x as OwnerSourcePublishRequest
 return r.explicit===true&&gitHash(r.base)&&gitHash(r.commit)&&r.base!==r.commit&&typeof r.requestId==='string'&&/^[a-f0-9]{64}$/.test(r.requestId)&&r.branch==='dojo/source-'+r.requestId.slice(0,32)&&Number.isSafeInteger(r.runId)&&r.runId>0
}
export function ownerSourcePublishIdentity(r:OwnerSourcePublishRequest){
 if(!validOwnerSourcePublishRequest(r))throw Error('Exact explicit source publication required.')
 return JSON.stringify([SYSTEM_PROJECT_REPO,'publish-exact-candidate',r.base,r.requestId,r.runId,r.branch,r.commit])
}
export type OwnerSourcePublishRun={schema:'ourstudio.owner-source-publish.v1';publishId:string;request:OwnerSourcePublishRequest;state:'reserved'|'accepted-not-confirmed'|'unknown'|'queued'|'running'|'checks-failed'|'main-verified';runId?:number;url?:string}

export async function sourcePublishId(r:OwnerSourcePublishRequest){const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ownerSourcePublishIdentity(r)));return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')}
export async function readExactSourcePublish(raw:unknown,r:OwnerSourcePublishRequest):Promise<OwnerSourcePublishRun|null>{
 if(!raw||typeof raw!=='object'||!validOwnerSourcePublishRequest(r))return null;const x=raw as OwnerSourcePublishRun
 if(x.schema!=='ourstudio.owner-source-publish.v1'||!validOwnerSourcePublishRequest(x.request)||ownerSourcePublishIdentity(x.request)!==ownerSourcePublishIdentity(r)||x.publishId!==await sourcePublishId(r)||!['reserved','accepted-not-confirmed','unknown','queued','running','checks-failed','main-verified'].includes(x.state))return null
 const proved=['queued','running','checks-failed','main-verified'].includes(x.state)||x.state==='unknown'&&x.runId!==undefined;if(proved?(!Number.isSafeInteger(x.runId)||Number(x.runId)<=0||x.url!=='https://github.com/wwwourstudio/ourstudio-3/actions/runs/'+x.runId):x.runId!==undefined||x.url!==undefined)return null;return x
}

/** Strict read-only automatic-release reservation protocol. Legacy generic
 * HTTP 404s never prove absence or authorize an effect. */
export type OwnerSourcePublishReservationRead={kind:'absent';publishId:string}|{kind:'existing';run:OwnerSourcePublishRun}|{kind:'unavailable'}
export type OwnerSourcePublishAbsence={schema:'ourstudio.owner-source-publish-absence.v1';publishId:string;request:OwnerSourcePublishRequest;reservation:'absent'}
export function ownerSourcePublishReservationQuery(r:OwnerSourcePublishRequest,publishId:string){
 if(!validOwnerSourcePublishRequest(r)||!/^[a-f0-9]{64}$/.test(publishId))throw Error('Exact reviewed publication request required.')
 return new URLSearchParams({publishId,reviewed:'1',base:r.base,requestId:r.requestId,candidateRunId:String(r.runId),branch:r.branch,commit:r.commit}).toString()
}
export function parseOwnerSourcePublishReservationQuery(q:unknown):{publishId:string;request:OwnerSourcePublishRequest}|null{
 if(!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).sort().join(',')!=='base,branch,candidateRunId,commit,publishId,requestId,reviewed')return null
 const x=q as Record<string,unknown>
 if(typeof x.publishId!=='string'||!/^[a-f0-9]{64}$/.test(x.publishId)||x.reviewed!=='1'||typeof x.candidateRunId!=='string'||!/^[1-9][0-9]{0,15}$/.test(x.candidateRunId))return null
 const request={base:x.base,requestId:x.requestId,runId:Number(x.candidateRunId),branch:x.branch,commit:x.commit,explicit:true}
 return validOwnerSourcePublishRequest(request)?{publishId:x.publishId,request}:null
}
export async function readExactSourcePublishAbsence(raw:unknown,r:OwnerSourcePublishRequest):Promise<OwnerSourcePublishAbsence|null>{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).sort().join(',')!=='publishId,request,reservation,schema'||!validOwnerSourcePublishRequest(r))return null
 const x=raw as OwnerSourcePublishAbsence
 return x.schema==='ourstudio.owner-source-publish-absence.v1'&&x.reservation==='absent'&&validOwnerSourcePublishRequest(x.request)&&ownerSourcePublishIdentity(x.request)===ownerSourcePublishIdentity(r)&&x.publishId===await sourcePublishId(r)?x:null
}
/** Read actual existing provider status and independently observe main.
 * This is evidence, not approval, a publish action, benchmark or Hosting. */
export async function observeExactPublishedMain(r:OwnerSourcePublishRequest,p:{current:()=>boolean;signal:AbortSignal;readStatus:()=>Promise<OwnerSourcePublishRun|null>;readMain:()=>Promise<string>}){
 const check=()=>{if(!p.current()||p.signal.aborted)throw Error('Publication readback owner scope changed.')};check()
 if(!validOwnerSourcePublishRequest(r))throw Error('Exact source publication request required.')
 const run=await readExactSourcePublish(await p.readStatus(),r);check()
 if(!run||run.state!=='main-verified')throw Error('Exact provider requalification and main promotion are not verified.')
 if(await p.readMain()!==r.commit)throw Error('Current GitHub main differs from the exact reviewed commit.');check()
 return {schema:'ourstudio.exact-published-main-observation.v1' as const,publishId:run.publishId,request:r,workflowRunId:run.runId!,commit:r.commit,mainVerified:true,approvalVerified:false,benchmarkVerified:false,hostingVerified:false,sourceChanged:false,publishAuthorized:false}
}

import type {GraphSourceMainReview} from './graphBoundSourceMainReview'
import {SYSTEM_PROJECT_ID} from './protectedSystemProject.ts'
import {canonicalJson,sha256} from './releaseProtocol.ts'
export type SourceApprovalSelection={schema:'ourstudio.source-publish-approval-selection.v1';project:typeof SYSTEM_PROJECT_ID;repository:typeof SYSTEM_PROJECT_REPO;matrixRevision:number;review:GraphSourceMainReview}
export type SourceApprovalChallenge={schema:'ourstudio.source-publish-approval-challenge.v1';challengeId:string;ownerScope:string;project:typeof SYSTEM_PROJECT_ID;repository:typeof SYSTEM_PROJECT_REPO;publishId:string;reviewDigest:string;selectionDigest:string;matrixRevision:number;ciDigest:string;nonce:string;issuedAt:number;expiresAt:number}
export type SourceApprovalConfirmation={schema:'ourstudio.source-publish-confirmation.v1';action:'confirm-exact-source-publication';challengeId:string;publishId:string;reviewDigest:string;nonce:string}
export type SourceApprovalReceipt={schema:'ourstudio.source-publish-approval-receipt.v1';receiptDigest:string;challengeId:string;ownerScope:string;project:typeof SYSTEM_PROJECT_ID;repository:typeof SYSTEM_PROJECT_REPO;publishId:string;reviewDigest:string;selectionDigest:string;matrixRevision:number;ciDigest:string;confirmedAt:number;expiresAt:number;method:'authenticated-explicit-confirmation';userPresence:'not-cryptographically-attested';graphReviewBound:true;graphEvidenceVerified:false;benchmarkVerified:false;publishAuthorized:false}
const approvalHex=(x:unknown,n=64):x is string=>typeof x==='string'&&x.length===n&&/^[a-f0-9]+$/.test(x)
const approvalKeys=(x:unknown,keys:string):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===keys
export async function validSourceApprovalSelection(x:unknown,ownerScope:string):Promise<boolean> {
 if(!approvalKeys(x,'matrixRevision,project,repository,review,schema')||x.schema!=='ourstudio.source-publish-approval-selection.v1'||x.project!==SYSTEM_PROJECT_ID||x.repository!==SYSTEM_PROJECT_REPO||!Number.isSafeInteger(x.matrixRevision)||Number(x.matrixRevision)<0||!approvalHex(ownerScope))return false
 const r=x.review as GraphSourceMainReview
 if(!approvalKeys(r,'afterFileDigest,candidateDigest,compilerOutputDigest,graphReceiptDigest,handoffDigest,matrixDigest,ownerScope,request,reviewDigest,schema,sourceTree')||r.schema!=='ourstudio.graph-source-main-review.v1'||r.ownerScope!==ownerScope||![r.afterFileDigest,r.candidateDigest,r.compilerOutputDigest,r.graphReceiptDigest,r.handoffDigest,r.matrixDigest,r.reviewDigest].every(v=>approvalHex(v))||!approvalHex(r.sourceTree,40)||!validOwnerSourcePublishRequest(r.request))return false
 const {reviewDigest,...body}=r;return reviewDigest===await sha256(canonicalJson(body))
}
export function validSourceApprovalConfirmation(x:unknown):x is SourceApprovalConfirmation{
 return approvalKeys(x,'action,challengeId,nonce,publishId,reviewDigest,schema')&&x.schema==='ourstudio.source-publish-confirmation.v1'&&x.action==='confirm-exact-source-publication'&&[x.challengeId,x.publishId,x.reviewDigest,x.nonce].every(v=>approvalHex(v))
}
export async function verifySourceApprovalChallenge(x:unknown,ownerScope:string):Promise<boolean>{
 if(!approvalKeys(x,'challengeId,ciDigest,expiresAt,issuedAt,matrixRevision,nonce,ownerScope,project,publishId,repository,reviewDigest,schema,selectionDigest')||x.schema!=='ourstudio.source-publish-approval-challenge.v1'||x.ownerScope!==ownerScope||x.project!==SYSTEM_PROJECT_ID||x.repository!==SYSTEM_PROJECT_REPO||![x.challengeId,x.ciDigest,x.nonce,x.publishId,x.reviewDigest,x.selectionDigest].every(v=>approvalHex(v))||!Number.isSafeInteger(x.matrixRevision)||Number(x.matrixRevision)<0||!Number.isSafeInteger(x.issuedAt)||!Number.isSafeInteger(x.expiresAt)||Number(x.expiresAt)-Number(x.issuedAt)!==120000)return false
 const {challengeId,...body}=x;return challengeId===await sha256(canonicalJson(body))
}
export async function verifySourceApprovalReceipt(x:unknown,c:SourceApprovalChallenge):Promise<boolean>{
 if(!approvalKeys(x,'benchmarkVerified,challengeId,ciDigest,confirmedAt,expiresAt,graphEvidenceVerified,graphReviewBound,matrixRevision,method,ownerScope,project,publishAuthorized,publishId,receiptDigest,repository,reviewDigest,schema,selectionDigest,userPresence')||x.schema!=='ourstudio.source-publish-approval-receipt.v1'||x.challengeId!==c.challengeId||x.ownerScope!==c.ownerScope||x.project!==c.project||x.repository!==c.repository||x.publishId!==c.publishId||x.reviewDigest!==c.reviewDigest||x.selectionDigest!==c.selectionDigest||x.matrixRevision!==c.matrixRevision||x.ciDigest!==c.ciDigest||x.expiresAt!==c.expiresAt||!Number.isSafeInteger(x.confirmedAt)||Number(x.confirmedAt)<c.issuedAt||Number(x.confirmedAt)>=c.expiresAt||x.method!=='authenticated-explicit-confirmation'||x.userPresence!=='not-cryptographically-attested'||x.graphReviewBound!==true||x.graphEvidenceVerified!==false||x.benchmarkVerified!==false||x.publishAuthorized!==false||!approvalHex(x.receiptDigest))return false
 const {receiptDigest,...body}=x;return receiptDigest===await sha256(canonicalJson(body))
}
