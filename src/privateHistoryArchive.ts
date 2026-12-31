// Review-only rollover planning and restore. No cloud writes or eviction.
import type {ProjectRecord} from './projectStorage'
import {canonicalJson,sha256} from './releaseProtocol'
import {preflightOwnerPrimarySave} from './ownerPrimarySave'
import {PRIVATE_MAX_VERSIONS,PRIVATE_MAX_MESSAGES} from './privateProjectLimits'

const SCHEMA='ourstudio-private-history-archive-v1' as const
const hash=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
const bytes=(s:string)=>new TextEncoder().encode(s).byteLength
export const HISTORY_ARCHIVE_MAX_BYTES=120_000_000
const ACTIVE_VERSION_TARGET=80,ACTIVE_MESSAGE_TARGET=80
// Prerequisite recipe, not a dispatch or completion receipt.
const archiveGraph=()=>[
 {id:'validate-source',dependsOn:[]},
 {id:'plan-bounded-window',dependsOn:['validate-source']},
 {id:'encrypt-owner-browser-archive',dependsOn:['validate-source']},
 {id:'restore-browser-archive',dependsOn:['encrypt-owner-browser-archive']},
 {id:'enroll-independent-owner-destination',dependsOn:['validate-source']},
 {id:'write-independent-owner-archive',dependsOn:['enroll-independent-owner-destination']},
 {id:'restore-independent-owner-archive',dependsOn:['write-independent-owner-archive']},
 {id:'verify-two-independent-restores',dependsOn:['restore-browser-archive','restore-independent-owner-archive']},
 {id:'owner-review-and-authorize-rollover',dependsOn:['verify-two-independent-restores','plan-bounded-window']},
 {id:'confirm-exact-firebase-base',dependsOn:['owner-review-and-authorize-rollover']},
 {id:'publish-bounded-pointer-and-readback',dependsOn:['confirm-exact-firebase-base']},
]
export type HistoryArchivePlan={
 schema:typeof SCHEMA;ownerScopeDigest:string;projectId:string;baseRevision:string|null
 sourceDigest:string;candidateDigest:string;retainedVersionIndices:number[];retainedMessageIndices:number[]
 sourceVersions:number;sourceMessages:number;sourceCurrent:number
 candidateManifestDigest:string;dependencies:ReturnType<typeof archiveGraph>;source:ProjectRecord;digest:string
}
export type HistoryArchiveRestore={source:ProjectRecord;candidateForReview:ProjectRecord;digest:string;promotionAllowed:false}
function scopeValid(scope:string,projectId:string){
 if(!hash(scope)||!/^proj-[a-z0-9-]{4,80}$/.test(projectId))throw Error('Invalid private history scope.')
}
function selectVersions(length:number,current:number){
 const count=Math.min(length,ACTIVE_VERSION_TARGET,PRIVATE_MAX_VERSIONS)
 const indices=Array.from({length:count},(_,i)=>length-count+i)
 if(!indices.includes(current)){indices[0]=current;indices.sort((a,b)=>a-b)}
 return indices
}
function selectMessages(length:number){
 const count=Math.min(length,ACTIVE_MESSAGE_TARGET,PRIVATE_MAX_MESSAGES)
 return Array.from({length:count},(_,i)=>length-count+i)
}
async function derive(project:ProjectRecord,ownerScopeDigest:string){
 scopeValid(ownerScopeDigest,project.id)
 const source=structuredClone(project),initial=await preflightOwnerPrimarySave(source)
 if(initial.state==='invalid')throw Error('Invalid private history source.')
 const retainedVersionIndices=selectVersions(source.versions.length,source.current),retainedMessageIndices=selectMessages(source.messages.length)
 if(retainedVersionIndices.length===source.versions.length&&retainedMessageIndices.length===source.messages.length)throw Error('No bounded history rollover is available; retain the draft intact.')
 const candidateForReview={...source,versions:retainedVersionIndices.map(i=>source.versions[i]),current:retainedVersionIndices.indexOf(source.current),messages:retainedMessageIndices.map(i=>source.messages[i])}
 const preflight=await preflightOwnerPrimarySave(candidateForReview)
 if(preflight.state!=='eligible')throw Error('Proposed active window still exceeds the configured cloud budget; retain the draft intact.')
 const sourceText=canonicalJson(source)
 if(bytes(sourceText)>HISTORY_ARCHIVE_MAX_BYTES)throw Error('Private history archive exceeds the device budget.')
 const body={schema:SCHEMA,ownerScopeDigest,projectId:source.id,baseRevision:source.cloudRevision??null,
  sourceDigest:await sha256(sourceText),candidateDigest:await sha256(canonicalJson(candidateForReview)),
  retainedVersionIndices,retainedMessageIndices,sourceVersions:source.versions.length,sourceMessages:source.messages.length,
  sourceCurrent:source.current,candidateManifestDigest:preflight.revision,dependencies:archiveGraph(),source}
 const serialized=canonicalJson(body)
 if(bytes(serialized)>HISTORY_ARCHIVE_MAX_BYTES)throw Error('Private history archive exceeds the device budget.')
 return {plan:{...body,digest:await sha256(serialized)} satisfies HistoryArchivePlan,candidateForReview}
}
export async function prepareHistoryArchive(project:ProjectRecord,ownerScopeDigest:string):Promise<HistoryArchivePlan>{
 return (await derive(project,ownerScopeDigest)).plan
}
/** Independently recompute the full archive and proposal. No write authorization. */
export async function restoreHistoryArchive(raw:unknown,ownerScopeDigest:string,projectId:string):Promise<HistoryArchiveRestore>{
 scopeValid(ownerScopeDigest,projectId)
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid private history archive.')
 const p=raw as HistoryArchivePlan
 if(p.schema!==SCHEMA||p.ownerScopeDigest!==ownerScopeDigest||p.projectId!==projectId||p.source?.id!==projectId||!hash(p.digest))throw Error('Private history archive scope mismatch.')
 const exact=await derive(p.source,ownerScopeDigest)
 if(canonicalJson(exact.plan)!==canonicalJson(p))throw Error('Private history archive integrity mismatch.')
 return {source:structuredClone(exact.plan.source),candidateForReview:structuredClone(exact.candidateForReview),digest:exact.plan.digest,promotionAllowed:false}
}
/** Explicit owner-controlled transfer only. This portable file is not encrypted. */
export function exportHistoryArchive(plan:HistoryArchivePlan):string{return canonicalJson(plan)}
export async function readHistoryArchiveFile(text:string,ownerScopeDigest:string,projectId:string){
 if(bytes(text)>HISTORY_ARCHIVE_MAX_BYTES+1024)throw Error('Private history archive exceeds the device budget.')
 return restoreHistoryArchive(JSON.parse(text),ownerScopeDigest,projectId)
}
