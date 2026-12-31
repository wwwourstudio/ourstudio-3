import {PRIVATE_MAX_VERSIONS,PRIVATE_MAX_MESSAGES,PRIVATE_MAX_SNAPSHOT_BYTES,PRIVATE_MAX_MANIFEST_BYTES,PRIVATE_MAX_HISTORY_BYTES} from './privateProjectLimits.ts'
import type {ProjectRecord} from './projectStorage'
import {preparePrivateProject} from './privateProjectManifest'
import {checkedStageBundle,STAGE_PROJECT} from './stageOwnerProtocol'
import {canonicalJson} from './releaseProtocol'

export type OwnerCloudFailure='capacity'|'conflict'|'authorization'|'offline'|'invalid'|'unavailable'
export type OwnerLocalBackup='not-requested'|'confirmed'|'failed'
export type OwnerSaveOutcome=
 | {state:'cloud-confirmed';revision:string;localBackup:OwnerLocalBackup;cloudMayHaveCommitted:true}
 | {state:'pending-local'|'overflow-local'|'review-copy';reason:OwnerCloudFailure;localBackup:'confirmed';baseRevision:string|null;cloudMayHaveCommitted:boolean}
 | {state:'backup-failed';fallback:'pending-local'|'overflow-local'|'review-copy';reason:OwnerCloudFailure;localBackup:'failed';baseRevision:string|null;cloudMayHaveCommitted:boolean}
 | {state:'invalid';reason:'invalid';localBackup:'not-requested';cloudMayHaveCommitted:false}
 | {state:'scope-changed';localBackup:'not-requested';cloudMayHaveCommitted:boolean}
const hash=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const cause=(error:unknown)=>({code:typeof error==='object'&&error!==null&&'code' in error?String(error.code):'',message:error instanceof Error?error.message:''})
/** Exact current Firebase/manifest capacity messages; do not confuse arbitrary malformed data or network errors with overflow. */
export function classifyOwnerCloudFailure(error:unknown):OwnerCloudFailure{
 const {code,message}=cause(error)
 if(/changed on another session|revision (?:no longer exists|changed)|revision conflict|snapshot integrity|stale revision/i.test(message))return 'conflict'
 if(/private history exceeds supported storage limits|private snapshot is too large|private history exceeds the atomic transaction limit|private draft pilot limit|private draft list exceeds pilot limit|document too large|maximum document size|transaction size exceeded|storage quota exceeded|quota (?:has been )?exceeded/i.test(message))return 'capacity'
 if(/permission-denied|unauthenticated/i.test(code)||/account mismatch|account changed|private account.*not confirmed/i.test(message))return 'authorization'
 if(/unavailable|deadline-exceeded|network|offline/i.test(code+' '+message))return 'offline'
 if(/invalid exact private revision|invalid private project|name must contain|manifest integrity|history manifest is incomplete/i.test(message))return 'invalid'
 return 'unavailable'
}
export type OwnerPrimaryPreflight={state:'eligible';revision:string;localCheckpointRecommended?:true}|{state:'capacity';reason:'versions'|'messages'|'snapshot'|'manifest-or-transaction'}|{state:'invalid'}
/** Headroom policy uses the same existing limits and exact prepared bytes, including
 * repeated immutable refs in the conservative aggregate. It is not a claim about
 * the Firebase account's provider-side quota, which may be exhausted earlier. */
function approachingPrivateCapacity(bundle:Awaited<ReturnType<typeof preparePrivateProject>>){
 const manifest=JSON.parse(bundle.manifest) as {versionRefs:string[];messageRefs:string[]}
 const near=(n:number,max:number)=>n>=Math.floor(max*0.8)
 if(near(manifest.versionRefs.length,PRIVATE_MAX_VERSIONS)||near(manifest.messageRefs.length,PRIVATE_MAX_MESSAGES))return true
 const encoder=new TextEncoder()
 if(near(encoder.encode(bundle.manifest).length,PRIVATE_MAX_MANIFEST_BYTES))return true
 const sizes=new Map(bundle.snapshots.map(s=>[s.digest,encoder.encode(s.body).length]))
 if([...sizes.values()].some(n=>near(n,PRIVATE_MAX_SNAPSHOT_BYTES)))return true
 return near([...manifest.versionRefs,...manifest.messageRefs].reduce((total,digest)=>total+(sizes.get(digest)??0),0),PRIVATE_MAX_HISTORY_BYTES)
}
/** Uses the exact existing Firestore manifest + stage bundle validators. Distinct malformed history isn't capacity. */
export async function preflightOwnerPrimarySave(project:ProjectRecord,staging=true):Promise<OwnerPrimaryPreflight>{
 if(!project||typeof project.id!=='string'||!project.id||(staging&&!STAGE_PROJECT.test(project.id))||typeof project.name!=='string'||!project.name.length||project.name.length>100||!Array.isArray(project.versions)||!project.versions.length||!Array.isArray(project.messages)||!Number.isSafeInteger(project.current)||project.current<0||project.current>=project.versions.length||(project.cloudRevision!==undefined&&!hash(project.cloudRevision)))return {state:'invalid'}
 if(project.versions.some(v=>!v||typeof v.label!=='string'||!v.site||typeof v.site.title!=='string'||!Array.isArray(v.site.sections)||!Array.isArray(v.site.journeys)||!v.site.styles||!v.site.textOverrides||!v.site.mediaOverrides)||project.messages.some(m=>!m||typeof m.prompt!=='string'||typeof m.reply!=='string'))return {state:'invalid'}
 if(project.versions.length>PRIVATE_MAX_VERSIONS)return {state:'capacity',reason:'versions'}
 if(project.messages.length>PRIVATE_MAX_MESSAGES)return {state:'capacity',reason:'messages'}
 try{const bundle=await preparePrivateProject(project);if(staging)await checkedStageBundle(bundle);return approachingPrivateCapacity(bundle)?{state:'eligible',revision:bundle.revision,localCheckpointRecommended:true}:{state:'eligible',revision:bundle.revision}}catch(error){const {message}=cause(error);if(/private snapshot is too large/i.test(message))return {state:'capacity',reason:'snapshot'};if(/private history exceeds the atomic transaction limit/i.test(message))return {state:'capacity',reason:'manifest-or-transaction'};return {state:'invalid'}}
}
export type OwnerPrimarySavePort={
 /** Caller binds exact owner, project, generation and content; false if account switched or newer edit supersedes this run. */
 current:()=>boolean;online:()=>boolean;staging?:boolean;
 /** Existing private Firebase writer: exact old cloudRevision CAS and independent server readback. */
 saveCloud:(project:ProjectRecord)=>Promise<{revision:string}>;
 /** Existing encrypted browser owner store: save resolves only after atomic exact checkpoint readback. No native or Drive claim. */
 retainLocal?:(project:ProjectRecord,pending:boolean)=>Promise<void>;
 /** Optional existing authorized encrypted browser mirror; primary Firebase is never gated on local success. */
 mirrorConfirmed?:boolean
}
/** Firebase is primary, not a cache. Never mutate/rebase the provided project or retry a rejected exact write. */
export async function saveOwnerPrimary(project:ProjectRecord,port:OwnerPrimarySavePort):Promise<OwnerSaveOutcome>{
 let attempted=false;const changed=():OwnerSaveOutcome=>({state:'scope-changed',localBackup:'not-requested',cloudMayHaveCommitted:attempted})
 if(!port.current())return changed()
 const preflight=await preflightOwnerPrimarySave(project,port.staging??true);if(!port.current())return changed()
 if(preflight.state==='invalid')return {state:'invalid',reason:'invalid',localBackup:'not-requested',cloudMayHaveCommitted:false}
 const baseRevision=project.cloudRevision??null
 async function retain(fallback:'pending-local'|'overflow-local'|'review-copy',reason:OwnerCloudFailure):Promise<OwnerSaveOutcome>{
  if(!port.current())return changed();try{if(!port.retainLocal)throw Error('Local checkpoint unavailable');await port.retainLocal(structuredClone(project),true);if(!port.current())return changed();return {state:fallback,reason,localBackup:'confirmed',baseRevision,cloudMayHaveCommitted:attempted}}catch{if(!port.current())return changed();return {state:'backup-failed',fallback,reason,localBackup:'failed',baseRevision,cloudMayHaveCommitted:attempted}}
 }
 if(preflight.state==='capacity')return retain('overflow-local','capacity')
 if(!port.online())return retain('pending-local','offline')
 if(!port.current())return changed();attempted=true
 let result:{revision:string};try{result=await port.saveCloud(structuredClone(project))}catch(error){if(!port.current())return changed();const reason=classifyOwnerCloudFailure(error);return retain(reason==='capacity'?'overflow-local':reason==='conflict'||reason==='invalid'?'review-copy':'pending-local',reason)}
 if(!port.current())return changed()
 // A response mismatch is not a release or backup acknowledgement. Retain exact old base, never auto-update it.
 if(!hash(result?.revision)||result.revision!==preflight.revision)return retain('review-copy','conflict')
 let localBackup:OwnerLocalBackup='not-requested'
 if(port.mirrorConfirmed||preflight.localCheckpointRecommended){try{if(!port.retainLocal)throw Error('Local checkpoint unavailable');await port.retainLocal({...structuredClone(project),cloudRevision:result.revision},false);localBackup='confirmed'}catch{localBackup='failed'}}
 if(!port.current())return changed()
 return {state:'cloud-confirmed',revision:result.revision,localBackup,cloudMayHaveCommitted:true}
}
function content(project:ProjectRecord){const {updatedAt,cloudRevision,...rest}=project;return canonicalJson(rest)}
export type OwnerReplayAdmission={state:'already-confirmed';revision:string}|{state:'eligible'}|{state:'review-copy';reason:'remote-changed'|'remote-deleted'|'identity-invalid'}
/** Reconnect must first read exact remote state. Missing previously confirmed remote is deletion, not a new draft. */
export function admitOwnerPrimaryReplay(project:ProjectRecord,remote:ProjectRecord|null):OwnerReplayAdmission{
 const base=project.cloudRevision??null;if(base!==null&&!hash(base)||remote&&(remote.id!==project.id||!hash(remote.cloudRevision)))return {state:'review-copy',reason:'identity-invalid'}
 if(remote&&content(remote)===content(project))return {state:'already-confirmed',revision:remote.cloudRevision!}
 if(!remote)return base===null?{state:'eligible'}:{state:'review-copy',reason:'remote-deleted'}
 return remote.cloudRevision===base?{state:'eligible'}:{state:'review-copy',reason:'remote-changed'}
}
