import {canonicalJson,sha256} from '../releaseProtocol.ts'
import {qualifyExactRevision,readReleaseRequest,ReleaseError,type PrivateRelease,type ReleaseAuthority,type ReleaseRequest} from './releaseGate.ts'

/** Immutable reusable graph. The provider port can stage design artifacts only. No
 * business data, transaction ledger, customer record or schema migration is accepted. */
export const RELEASE_GRAPH_RECIPE='ourstudio.release-graph/v1' as const
export const RELEASE_GRAPH_NODES=[
  {id:'owner',dependsOn:[]},
  {id:'target',dependsOn:['owner']},
  {id:'qualification',dependsOn:['target']},
  {id:'stage',dependsOn:['qualification']},
  {id:'confirmation',dependsOn:['stage']},
  {id:'activation',dependsOn:['confirmation']},
  {id:'readback',dependsOn:['activation']}
] as const
type NodeId=(typeof RELEASE_GRAPH_NODES)[number]['id']
export type ReleaseBlocker={node:NodeId;kind:'unauthorized'|'unavailable'|'stale'|'invalid'|'confirmation-required'|'unknown';message:string;retry:'restart'|'confirm'|'readback-only'|'none'}
export type DesignTarget={ownerId:string;projectId:string;slug:string;targetId:string;connectorDigest:string;activeReleaseId:string|null;activeArtifactDigest:string|null}
export type StagedDesign={targetId:string;releaseId:string;artifactDigest:string;stageId:string}
export type QualifiedRun={
  recipe:typeof RELEASE_GRAPH_RECIPE;runId:string;ownerId:string;request:ReleaseRequest;
  target:DesignTarget;release:PrivateRelease;staged:StagedDesign
}
export type OwnerConfirmation={runId:string;ownerId:string;action:'publish'|'rollback';expectedActiveId:string|null;releaseId:string;artifactDigest:string;expiresAt:number;confirmationId:string}
export type ReleaseGraphResult=
 | {status:'blocked';blocker:ReleaseBlocker;completed:NodeId[]}
 | {status:'awaiting-confirmation';run:QualifiedRun;completed:NodeId[]}
 | {status:'activation-unknown';runId:string;blocker:ReleaseBlocker;completed:NodeId[]}
 | {status:'confirmed';runId:string;completed:NodeId[];releaseId:string;artifactDigest:string}

/** Inject only server-controlled ports. No remote SDK or production configuration exists here.
 * Journal stores immutable run plus attempt state. Atomic activation implementation must
 * revalidate ownership, active pointer, exact private manifest/revision/evidence/connector,
 * stage artifact, historical release for rollback and consume the owner confirmation exactly
 * once. It must persist the attempt before activation; a lost response is never retried
 * blindly. Provider must publish ONLY a previously staged design artifact pointer. */
export interface ReleaseGraphAuthority extends ReleaseAuthority {
  approvedTarget(ownerId:string,request:ReleaseRequest):Promise<DesignTarget|null>
  stageDesign(target:DesignTarget,record:PrivateRelease):Promise<StagedDesign|null>
  saveRun(run:QualifiedRun):Promise<boolean>
  loadRun(ownerId:string,runId:string):Promise<{run:QualifiedRun;attempt:'not-started'|'unknown'|'committed'}|null>
  getConfirmation(ownerId:string,runId:string):Promise<OwnerConfirmation|null>
  /** Return 'rejected' only if definitely no mutation occurred. Otherwise unknown. */
  activateDesignAtomically(run:QualifiedRun,confirmation:OwnerConfirmation):Promise<'committed'|'rejected'|'unknown'>
  /** Independent provider pointer and artifact readback, not merely a commit response. */
  readActiveDesign(target:DesignTarget):Promise<{releaseId:string;artifactDigest:string}|null>
}
const beforeConfirmation:NodeId[]=['owner','target','qualification','stage']
const hash=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const block=(node:NodeId,kind:ReleaseBlocker['kind'],message:string,retry:ReleaseBlocker['retry'],completed:NodeId[]=[]):ReleaseGraphResult=>({status:'blocked',blocker:{node,kind,message,retry},completed})
const action=(request:ReleaseRequest)=>request.rollbackReleaseId?'rollback':'publish'
async function owner(authority:ReleaseAuthority,token:string){const verified=await authority.authenticate(token);return verified?.verified===true?verified.uid:null}
async function runDigest(run:Omit<QualifiedRun,'runId'>){return sha256(canonicalJson(run))}
const validTarget=(t:DesignTarget|null,uid:string,r:ReleaseRequest):t is DesignTarget=>!!t&&t.ownerId===uid&&t.projectId===r.projectId&&t.slug===r.slug&&typeof t.targetId==='string'&&t.targetId.length>0&&hash(t.connectorDigest)&&((t.activeReleaseId===null&&t.activeArtifactDigest===null)||(hash(t.activeReleaseId)&&hash(t.activeArtifactDigest)))
const sameTarget=(a:DesignTarget,b:DesignTarget)=>canonicalJson(a)===canonicalJson(b)
const validStage=(s:StagedDesign|null,t:DesignTarget,r:PrivateRelease):s is StagedDesign=>!!s&&s.targetId===t.targetId&&s.releaseId===r.releaseId&&s.artifactDigest===r.public.artifactDigest&&typeof s.stageId==='string'&&s.stageId.length>0
async function validRun(run:QualifiedRun,uid:string){
  const {runId,...content}=run
  return run.recipe===RELEASE_GRAPH_RECIPE&&run.ownerId===uid&&hash(runId)&&await runDigest(content)===runId&&validTarget(run.target,uid,run.request)&&
    validStage(run.staged,run.target,run.release)&&run.release.ownerId===uid&&run.release.projectId===run.request.projectId&&
    run.release.revisionDigest===run.request.revisionDigest&&await sha256(run.release.public.html)===run.release.public.artifactDigest
}
export async function prepareReleaseGraph(authority:ReleaseGraphAuthority,token:string,input:unknown):Promise<ReleaseGraphResult>{
  let uid:string|null
  try{uid=await owner(authority,token)}catch{return block('owner','unavailable','Owner authorization could not be verified.','restart')}
  if(!uid)return block('owner','unauthorized','Verified owner sign-in required.','none')
  let request:ReleaseRequest
  try{request=readReleaseRequest(input)}catch{return block('target','invalid','Invalid release identity.','none',['owner'])}
  let target:DesignTarget|null
  try{target=await authority.approvedTarget(uid,request)}catch{return block('target','unavailable','Approved staging target is unavailable.','restart',['owner'])}
  if(!validTarget(target,uid,request))return block('target','unauthorized','Approved staging target is required.','none',['owner'])
  let release:PrivateRelease
  try{release=await qualifyExactRevision(authority,uid,request)}catch(err){return block('qualification',err instanceof ReleaseError&&err.status===409?'stale':err instanceof ReleaseError&&err.status===422?'invalid':'unavailable','Exact server qualification is incomplete.','restart',['owner','target'])}
  if(release.provenance.connectorDigest!==target.connectorDigest)return block('qualification','stale','Approved connector changed.','restart',['owner','target'])
  try{
    const staged=await authority.stageDesign(target,release)
    if(!validStage(staged,target,release))return block('stage','invalid','Exact staged artifact is unverified.','restart',['owner','target','qualification'])
    const body:Omit<QualifiedRun,'runId'>={recipe:RELEASE_GRAPH_RECIPE,ownerId:uid,request,target,release,staged}
    const run={...body,runId:await runDigest(body)}
    if(!await authority.saveRun(run))return block('stage','unavailable','Private release journal unavailable.','restart',['owner','target','qualification'])
    return {status:'awaiting-confirmation',run,completed:[...beforeConfirmation]}
  }catch{return block('stage','unavailable','Staging could not be verified.','restart',['owner','target','qualification'])}
}
async function readback(authority:ReleaseGraphAuthority,run:QualifiedRun):Promise<ReleaseGraphResult>{
  try{
    const [pointer,publicRecord]=await Promise.all([authority.readActiveDesign(run.target),authority.readPublic(run.request.slug)])
    if(pointer?.releaseId===run.release.releaseId&&pointer.artifactDigest===run.release.public.artifactDigest&&publicRecord&&
      canonicalJson(publicRecord)===canonicalJson(run.release.public)&&await sha256(publicRecord.html)===pointer.artifactDigest)
      return {status:'confirmed',runId:run.runId,completed:[...beforeConfirmation,'confirmation','activation','readback'],releaseId:pointer.releaseId,artifactDigest:pointer.artifactDigest}
  }catch{/* exact activation still unknown */}
  return {status:'activation-unknown',runId:run.runId,completed:[...beforeConfirmation,'confirmation'],blocker:{node:'readback',kind:'unknown',message:'Exact live pointer could not be confirmed. Do not activate again.',retry:'readback-only'}}
}
/** Given a server journal ID, never accept a caller-provided run, evidence, token or confirmation assertion. */
export async function activateReleaseGraph(authority:ReleaseGraphAuthority,token:string,runId:string):Promise<ReleaseGraphResult>{
  let uid:string|null
  try{uid=await owner(authority,token)}catch{return block('owner','unavailable','Owner authorization could not be verified.','restart')}
  if(!uid)return block('owner','unauthorized','Verified owner sign-in required.','none')
  if(!hash(runId))return block('target','invalid','Invalid release run identity.','none',['owner'])
  let stored:Awaited<ReturnType<ReleaseGraphAuthority['loadRun']>>
  try{stored=await authority.loadRun(uid,runId);if(!stored||stored.run.runId!==runId||!await validRun(stored.run,uid))return block('target','invalid','Private release run is missing or changed.','restart',['owner'])}
  catch{return block('target','unavailable','Private release journal unavailable.','restart',['owner'])}
  const run=stored.run
  if(stored.attempt==='unknown'||stored.attempt==='committed')return readback(authority,run)
  if(stored.attempt!=='not-started')return block('activation','unknown','Unknown release attempt state.','none',[...beforeConfirmation])
  let target:DesignTarget|null
  try{target=await authority.approvedTarget(uid,run.request)}catch{return block('target','unavailable','Current staging grant is unavailable.','restart',['owner'])}
  if(!validTarget(target,uid,run.request)||!sameTarget(target,run.target))return block('target','stale','Staging grant or live pointer changed.','restart',['owner'])
  let confirmation:OwnerConfirmation|null
  try{confirmation=await authority.getConfirmation(uid,runId)}catch{return block('confirmation','unavailable','Owner confirmation is unavailable.','confirm',[...beforeConfirmation])}
  if(!confirmation||confirmation.runId!==runId||confirmation.ownerId!==uid||confirmation.action!==action(run.request)||
    confirmation.expectedActiveId!==run.target.activeReleaseId||confirmation.releaseId!==run.release.releaseId||
    confirmation.artifactDigest!==run.release.public.artifactDigest||!Number.isSafeInteger(confirmation.expiresAt)||confirmation.expiresAt<=Date.now()||
    !hash(confirmation.confirmationId))return block('confirmation','confirmation-required','Confirm this exact design change as the owner.','confirm',[...beforeConfirmation])
  // The adapter must repeat the atomic checks at activation. A qualifier replay is
  // intentionally unnecessary because it is frozen into the verified staged release.
  try {
    const result=await authority.activateDesignAtomically(run,confirmation)
    if(result==='rejected')return block('activation','stale','Activation preconditions changed; no design was published.','restart',[...beforeConfirmation,'confirmation'])
  }catch{/* loss of response: readback only, never repeat mutation */}
  return readback(authority,run)
}
