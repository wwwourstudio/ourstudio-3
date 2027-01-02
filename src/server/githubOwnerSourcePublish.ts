// Actions-only owner publication dispatch. Never holds contents:write or Firebase authority.
import {createHash,randomBytes} from 'node:crypto'
import type {OwnerCiGrant,OwnerCiRun} from './githubOwnerCi.ts'
import type {PrivateAdminStore} from './firebasePrivateAdmin.ts'
import {SYSTEM_PROJECT_REPO,SYSTEM_PROJECT_ID} from '../protectedSystemProject.ts'
import {ownerSourcePublishIdentity,ownerSourcePublishWorkflow,validOwnerSourcePublishRequest,type OwnerSourcePublishRequest,type OwnerSourcePublishRun} from '../ownerSourcePublish.ts'
const sha=(s:string)=>createHash('sha256').update(s).digest('hex'),repoId=1514777180,api='https://api.github.com/repos/'+SYSTEM_PROJECT_REPO
const scopedGrant=(g:OwnerCiGrant|null):g is OwnerCiGrant=>Boolean(g&&typeof g.token==='string'&&g.token&&g.repositoryId===repoId&&g.expiresAt>Date.now()&&/^[a-z0-9][a-z0-9-]{1,80}\[bot\]$/.test(g.actor)&&Object.keys(g.permissions).sort().join(',')==='actions,contents,metadata'&&g.permissions.actions==='write'&&g.permissions.contents==='read'&&g.permissions.metadata==='read')
const validId=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
export type OwnerSourcePublishPort={publish(r:OwnerSourcePublishRequest,recheck:()=>Promise<boolean>):Promise<OwnerSourcePublishRun|null>;publishStatus(publishId:string):Promise<OwnerSourcePublishRun|null>;publishReservationStatus(r:OwnerSourcePublishRequest):Promise<'absent'|'present'>}
type PublishConfig={uid:string;root:string;store:PrivateAdminStore;grant:()=>Promise<OwnerCiGrant|null>;readCandidate:(base:string,requestId:string)=>Promise<OwnerCiRun|null>;readMain:(grant:OwnerCiGrant)=>Promise<string|null>;fetcher?:typeof fetch}
const candidateMatches=(r:OwnerSourcePublishRequest,c:OwnerCiRun|null)=>c?.state==='candidate-branch-verified'&&['static-label','static-class','account-history-label','repair-import'].includes(c.recipe)&&c.candidateBranch===true&&c.runId===r.runId&&c.base===r.base&&c.requestId===r.requestId&&c.branch===r.branch&&c.commit===r.commit
export function createOwnerSourcePublishPort(config:PublishConfig):OwnerSourcePublishPort{
 const ownerKey=sha(config.uid),fetcher=config.fetcher??fetch,path=(pid:string)=>config.root+'/sourceCiJobs/'+pid
 const publishId=(r:OwnerSourcePublishRequest)=>sha(ownerSourcePublishIdentity(r))
 const body=(r:OwnerSourcePublishRequest,state:OwnerSourcePublishRun['state']):OwnerSourcePublishRun=>({schema:'ourstudio.owner-source-publish.v1',publishId:publishId(r),request:r,state})
 const read=(v:Record<string,unknown>|null,id:string)=>v&&v.ownerKey===ownerKey&&v.schema==='ourstudio.owner-source-publish.v1'&&v.publishId===id&&validOwnerSourcePublishRequest(v.request)&&publishId(v.request)===id&&['reserved','unknown','accepted-not-confirmed'].includes(String(v.state))?body(v.request,v.state as OwnerSourcePublishRun['state']):null
 const call=(g:OwnerCiGrant,suffix:string,method='GET',input?:unknown)=>fetcher(api+suffix,{method,headers:{Authorization:'Bearer '+g.token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(input===undefined?{}:{'Content-Type':'application/json'})},...(input===undefined?{}:{body:JSON.stringify(input)}),redirect:'error',signal:AbortSignal.timeout(10000)})
 const json=async(r:Response)=>{if(!r.ok)throw Error('Source publication provider unavailable.');const s=await r.text();if(s.length>1_000_000)throw Error('Source publication evidence too large.');return JSON.parse(s)}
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
  async publishReservationStatus(r){
   // Scope and exact candidate are re-read before interpreting an owner-keyed
   // journal. Invalid/foreign rows and missing grants are indistinguishable
   // unavailable, not proof that a new reservation can be dispatched.
   if(!validOwnerSourcePublishRequest(r))throw Error('Publication reservation unavailable.')
   const g=await config.grant();if(!scopedGrant(g)||!candidateMatches(r,await config.readCandidate(r.base,r.requestId)))throw Error('Publication reservation unavailable.')
   const pid=publishId(r),saved=await config.store.get(path(pid));if(!scopedGrant(g))throw Error('Publication reservation unavailable.')
   if(saved!==null){if(!read(saved,pid))throw Error('Publication reservation unavailable.');return 'present'}
   if(await config.readMain(g)!==r.base||!scopedGrant(g))throw Error('Publication reservation unavailable.')
   const latest=await config.store.get(path(pid));if(!scopedGrant(g))throw Error('Publication reservation unavailable.')
   if(latest!==null){if(!read(latest,pid))throw Error('Publication reservation unavailable.');return 'present'}
   return 'absent'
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

import {canonicalJson} from '../releaseProtocol.ts'
import {validSourceLabelRequest} from '../dojoSourceLabelRequest.ts'
import {validSourceApprovalSelection,validSourceApprovalConfirmation,verifySourceApprovalChallenge,verifySourceApprovalReceipt,type SourceApprovalSelection,type SourceApprovalChallenge,type SourceApprovalConfirmation,type SourceApprovalReceipt} from '../ownerSourcePublish.ts'
const approvalDigest=(x:unknown)=>sha(canonicalJson(x))
type ApprovalJournal={schema:'ourstudio.source-publish-approval-journal.v1';ownerKey:string;selection:SourceApprovalSelection;challenge:SourceApprovalChallenge;state:'pending'|'confirmed'|'consumed';receipt?:SourceApprovalReceipt;consumedAt?:number;reservationId?:string}
export type VerifiedApprovalEvidence={schema:'ourstudio.source-publish-required-evidence.v1';ownerScope:string;project:typeof SYSTEM_PROJECT_ID;repository:typeof SYSTEM_PROJECT_REPO;reviewDigest:string;candidateDigest:string;matrixDigest:string;graphReceiptDigest:string;compilerOutputDigest:string;benchmarkReceiptDigest:string;verified:true}
type ApprovalConfig=PublishConfig&{clock?:()=>number;verifyRequiredEvidence?:(selection:SourceApprovalSelection)=>Promise<VerifiedApprovalEvidence|null>}
/** Internal candidate-only protocol. No route, UI action or provider dispatch
 * is registered. The browser-local graph/benchmark proof is NOT server-proven;
 * a separate trusted verification bridge is mandatory before consumption. */
export function createOwnerSourceApprovalPort(config:ApprovalConfig){
 const ownerScope=sha(config.uid),clock=config.clock??Date.now,fetcher=config.fetcher??fetch,same=(a:unknown,b:unknown)=>canonicalJson(a)===canonicalJson(b)
 function fail():never{throw Error('Exact owner publication approval unavailable.')}
 const publicationId=(s:SourceApprovalSelection)=>sha(ownerSourcePublishIdentity(s.review.request))
 // Domain-separated SHA occupies the existing hex-only local journal namespace.
 const journalPath=(pid:string)=>config.root+'/sourceCiJobs/'+approvalDigest(['ourstudio.source-publish-approval-journal.v1',ownerScope,pid])
 const publicationPath=(pid:string)=>config.root+'/sourceCiJobs/'+pid
 const authority=async(recheck:()=>Promise<boolean>)=>{if(!await recheck())fail()}
 const readJson=async(g:OwnerCiGrant,path:string)=>{const r=await fetcher(api+path,{method:'GET',headers:{Authorization:'Bearer '+g.token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},redirect:'error',signal:AbortSignal.timeout(10000)});if(!r.ok)fail();const text=await r.text();if(text.length>1_000_000)fail();return JSON.parse(text)}
 async function sourcePins(s:SourceApprovalSelection,recheck:()=>Promise<boolean>){
  await authority(recheck);if(!await validSourceApprovalSelection(s,ownerScope))fail()
  const g=await config.grant(),r=s.review.request,c=await config.readCandidate(r.base,r.requestId)
  if(!scopedGrant(g)||!candidateMatches(r,c)||!c||!['static-label','static-class'].includes(c.recipe)||!validSourceLabelRequest(c.label)||await config.readMain(g)!==r.base)throw Error('Exact current protected source/CI scope unavailable.')
  const base=await readJson(g,'/git/commits/'+r.base),file=await readJson(g,'/contents/'+c.label.path+'?ref='+r.commit)
  if(base.sha!==r.base||base.tree?.sha!==s.review.sourceTree||file.type!=='file'||file.path!==c.label.path||file.encoding!=='base64'||typeof file.content!=='string'||!/^[a-f0-9]{40}$/.test(file.sha))fail()
  const bytes=Buffer.from(file.content,'base64')
  if(bytes.length>512000||createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')!==file.sha||createHash('sha256').update(bytes).digest('hex')!==s.review.afterFileDigest||await config.readMain(g)!==r.base||!scopedGrant(g))fail()
  await authority(recheck);return {publishId:publicationId(s),ciDigest:approvalDigest(c)}
 }
 async function readJournal(raw:Record<string,unknown>|null,pid:string):Promise<ApprovalJournal|null>{
  if(raw===null)return null
  const j=raw as unknown as ApprovalJournal
  if(j.schema!=='ourstudio.source-publish-approval-journal.v1'||j.ownerKey!==ownerScope||!await validSourceApprovalSelection(j.selection,ownerScope)||publicationId(j.selection)!==pid||!await verifySourceApprovalChallenge(j.challenge,ownerScope)||j.challenge.publishId!==pid||j.challenge.reviewDigest!==j.selection.review.reviewDigest||j.challenge.selectionDigest!==approvalDigest(j.selection)||j.challenge.matrixRevision!==j.selection.matrixRevision)fail()
  const keys=Object.keys(raw).sort().join(',')
  if(j.state==='pending'){if(keys!=='challenge,ownerKey,schema,selection,state')fail()}
  else if(j.state==='confirmed'||j.state==='consumed'){if(!j.receipt)throw Error('Exact owner publication approval unavailable.');if(!await verifySourceApprovalReceipt(j.receipt,j.challenge)||keys!==(j.state==='confirmed'?'challenge,ownerKey,receipt,schema,selection,state':'challenge,consumedAt,ownerKey,receipt,reservationId,schema,selection,state'))fail();if(j.state==='consumed'&&(!Number.isSafeInteger(j.consumedAt)||j.consumedAt!>=j.challenge.expiresAt||j.consumedAt!<j.receipt.confirmedAt||j.reservationId!==pid))fail()}
  else fail()
  return j
 }
 function fresh(j:ApprovalJournal,s:SourceApprovalSelection,pin:{publishId:string;ciDigest:string}){if(!same(j.selection,s)||j.challenge.ciDigest!==pin.ciDigest||j.challenge.publishId!==pin.publishId||clock()<j.challenge.issuedAt||clock()>=j.challenge.expiresAt)fail()}
 async function verified(s:SourceApprovalSelection,receipt:SourceApprovalReceipt,recheck:()=>Promise<boolean>){
  const pin=await sourcePins(s,recheck),j=await readJournal(await config.store.get(journalPath(pin.publishId)),pin.publishId)
  if(!j||j.state!=='confirmed'||!j.receipt||!same(j.receipt,receipt))throw Error('Exact confirmed unconsumed approval unavailable.')
  fresh(j,s,pin);await authority(recheck);return {pin,j}
 }
 return {
  async prepare(s:SourceApprovalSelection,recheck:()=>Promise<boolean>){
   const pin=await sourcePins(s,recheck),path=journalPath(pin.publishId)
   if(path===publicationPath(pin.publishId))fail()
   const challenge=await config.store.transaction(async tx=>{
    const old=await readJournal(await tx.get(path),pin.publishId),existing=await tx.get(publicationPath(pin.publishId))
    if(existing!==null||old?.state==='consumed')fail()
    if(old&&clock()<old.challenge.expiresAt){fresh(old,s,pin);return old.challenge}
    await authority(recheck);const issuedAt=clock(),body={schema:'ourstudio.source-publish-approval-challenge.v1' as const,ownerScope,project:SYSTEM_PROJECT_ID,repository:SYSTEM_PROJECT_REPO,publishId:pin.publishId,reviewDigest:s.review.reviewDigest,selectionDigest:approvalDigest(s),matrixRevision:s.matrixRevision,ciDigest:pin.ciDigest,nonce:randomBytes(32).toString('hex'),issuedAt,expiresAt:issuedAt+120000},challenge={...body,challengeId:approvalDigest(body)}
    const record:ApprovalJournal={schema:'ourstudio.source-publish-approval-journal.v1',ownerKey:ownerScope,selection:s,challenge,state:'pending'}
    if(old)tx.set(path,record);else tx.create(path,record);return challenge
   });await authority(recheck);return challenge
  },
  async confirm(s:SourceApprovalSelection,input:SourceApprovalConfirmation,recheck:()=>Promise<boolean>){
   if(!validSourceApprovalConfirmation(input))fail()
   const pin=await sourcePins(s,recheck),path=journalPath(pin.publishId)
   const receipt=await config.store.transaction(async tx=>{
    const j=await readJournal(await tx.get(path),pin.publishId),existing=await tx.get(publicationPath(pin.publishId))
    if(!j||j.state==='consumed'||existing!==null)throw Error('Exact pending source approval unavailable.')
    fresh(j,s,pin);const c=j.challenge
    if(input.challengeId!==c.challengeId||input.publishId!==c.publishId||input.reviewDigest!==c.reviewDigest||input.nonce!==c.nonce)fail()
    await authority(recheck);if(j.state==='confirmed'&&j.receipt)return j.receipt
    const confirmedAt=clock();if(confirmedAt<c.issuedAt||confirmedAt>=c.expiresAt)fail()
    const body={schema:'ourstudio.source-publish-approval-receipt.v1' as const,challengeId:c.challengeId,ownerScope,project:SYSTEM_PROJECT_ID,repository:SYSTEM_PROJECT_REPO,publishId:c.publishId,reviewDigest:c.reviewDigest,selectionDigest:c.selectionDigest,matrixRevision:c.matrixRevision,ciDigest:c.ciDigest,confirmedAt,expiresAt:c.expiresAt,method:'authenticated-explicit-confirmation' as const,userPresence:'not-cryptographically-attested' as const,graphReviewBound:true as const,graphEvidenceVerified:false as const,benchmarkVerified:false as const,publishAuthorized:false as const},receipt={...body,receiptDigest:approvalDigest(body)}
    tx.set(path,{...j,state:'confirmed',receipt});return receipt
   });await authority(recheck);return receipt
  },
  async verify(s:SourceApprovalSelection,receipt:SourceApprovalReceipt,recheck:()=>Promise<boolean>){try{await verified(s,receipt,recheck);return true}catch{return false}},
  /** Atomic approval consume + existing publish reservation. A future trusted
   * dispatcher may use this once; it must not subsequently call legacy
   * publish() (which correctly observes the reservation and never retries).
   * No production verifier or dispatcher is configured by this proposal. */
  async consumeAndReserve(s:SourceApprovalSelection,receipt:SourceApprovalReceipt,recheck:()=>Promise<boolean>){
   const gate=config.verifyRequiredEvidence
   if(!gate)throw Error('Independent server graph/compiler/benchmark evidence bridge unavailable. No approval consumed.')
   const {pin,j}=await verified(s,receipt,recheck),proof=await gate(s)
   if(!proof||Object.keys(proof).sort().join(',')!=='benchmarkReceiptDigest,candidateDigest,compilerOutputDigest,graphReceiptDigest,matrixDigest,ownerScope,project,repository,reviewDigest,schema,verified'||proof.schema!=='ourstudio.source-publish-required-evidence.v1'||proof.ownerScope!==ownerScope||proof.project!==SYSTEM_PROJECT_ID||proof.repository!==SYSTEM_PROJECT_REPO||proof.reviewDigest!==s.review.reviewDigest||proof.candidateDigest!==s.review.candidateDigest||proof.matrixDigest!==s.review.matrixDigest||proof.graphReceiptDigest!==s.review.graphReceiptDigest||proof.compilerOutputDigest!==s.review.compilerOutputDigest||typeof proof.benchmarkReceiptDigest!=='string'||!/^[a-f0-9]{64}$/.test(proof.benchmarkReceiptDigest)||proof.verified!==true)throw Error('Independent required release evidence unavailable. No approval consumed.')
   const latest=await sourcePins(s,recheck);if(!same(pin,latest))fail()
   return config.store.transaction(async tx=>{
    const path=journalPath(pin.publishId),current=await readJournal(await tx.get(path),pin.publishId),existing=await tx.get(publicationPath(pin.publishId))
    if(!current||!same(current,j)||current.state!=='confirmed'||existing!==null)throw Error('Approval already consumed or publication reserved. No dispatch.')
    fresh(current,s,pin);await authority(recheck);const consumedAt=clock();if(consumedAt>=current.challenge.expiresAt)fail()
    const body={schema:'ourstudio.owner-source-publish.v1' as const,publishId:pin.publishId,request:s.review.request,state:'reserved' as const}
    tx.create(publicationPath(pin.publishId),{ownerKey:ownerScope,...body,approvalReceiptDigest:receipt.receiptDigest,requiredEvidenceDigest:approvalDigest(proof)})
    tx.set(path,{...current,state:'consumed',consumedAt,reservationId:pin.publishId})
    return {reservation:body,approvalReceiptDigest:receipt.receiptDigest,requiredEvidenceDigest:approvalDigest(proof),providerDispatched:false,sourceChanged:false}
   })
  }
 }
}
