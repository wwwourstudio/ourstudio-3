import {validCandidateImportRepairProposal,validCandidateMissingIdentifierProposal,type CandidateImportRepairProposal,type CandidateMissingIdentifierProposal} from './candidateImportRepairContract'
import {allowedSystemSource,gitHash,SYSTEM_PROJECT_REPO} from './protectedSystemProject'
import type {SourceModuleGraph} from './sourceModuleGraph'
import {sourceFunctionById} from './sourceModuleGraph'
export type LeafEditIntent={id:string;code:string}
export type ExactLeafEdit={id:string;path:string;blob:string;start:number;end:number;beforeSha256:string;replacement:string}
type LeafCandidatePayload={revision:string;tree:string;edits:ExactLeafEdit[]}
export type LeafCandidate=LeafCandidatePayload&({schema:'ourstudio.source-leaf-candidate.v1'}|{schema:'ourstudio.source-leaf-candidate.v2';repository:typeof SYSTEM_PROJECT_REPO;ownerScope:string})
export const SOURCE_LEAF_BATCH_SIZE=12
export const SOURCE_LEAF_PLAN_LIMIT=48
export const SOURCE_LEAF_COMMAND_LIMIT=192000
export const SOURCE_LEAF_CANDIDATE_BYTES=240000
const hex=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const code=(v:unknown):v is string=>typeof v==='string'&&v.length<=16000&&!v.includes('\0')
const leafId=(v:unknown):v is string=>typeof v==='string'&&/^source-(?:function|region):src\/[A-Za-z0-9_./-]+:[0-9]+$/.test(v)&&v.length<=260
export function parseSourceLeafIntent(text:string):{edits:LeafEditIntent[]}|null{
 const input=text.trim().replace(/^dojo[,!:]\s*/i,''),prefix=input.match(/^edit source leaves?\s*[:\n]\s*([\s\S]+)$/i);if(!prefix)return null
 try{const raw=JSON.parse(prefix[1]);const edits=Array.isArray(raw?.edits)?raw.edits:null;if(!edits||!edits.length||edits.length>SOURCE_LEAF_PLAN_LIMIT||edits.some((x:LeafEditIntent)=>!x||Object.keys(x).sort().join()!=='code,id'||!leafId(x.id)||!code(x.code))||new Set(edits.map((e:LeafEditIntent)=>e.id)).size!==edits.length||Object.keys(raw).join()!=='edits'||new TextEncoder().encode(JSON.stringify(raw)).length>SOURCE_LEAF_COMMAND_LIMIT)return null;return {edits}}catch{return null}
}
export function validLeafCandidate(x:unknown):x is LeafCandidate{
 if(!x||typeof x!=='object'||Array.isArray(x))return false
 const c=x as LeafCandidate;if(!['ourstudio.source-leaf-candidate.v1','ourstudio.source-leaf-candidate.v2'].includes(c.schema)||!gitHash(c.revision)||!gitHash(c.tree)||!Array.isArray(c.edits)||!c.edits.length)return false
 const multi=c.schema==='ourstudio.source-leaf-candidate.v2';if(multi?(c.repository!==SYSTEM_PROJECT_REPO||!hex(c.ownerScope)||c.edits.length>SOURCE_LEAF_PLAN_LIMIT):c.edits.length>SOURCE_LEAF_BATCH_SIZE)return false
 const keys=Object.keys(c).sort().join(',');if(keys!==(multi?'edits,ownerScope,repository,revision,schema,tree':'edits,revision,schema,tree'))return false
 if(c.edits.some(e=>!e||Object.keys(e).sort().join()!=='beforeSha256,blob,end,id,path,replacement,start'||!leafId(e.id)||!allowedSystemSource(e.path)||!/^src\/.+\.tsx?$/.test(e.path)||!gitHash(e.blob)||!Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<0||e.end<=e.start||e.end>512000||!hex(e.beforeSha256)||!code(e.replacement)||e.id!==('source-'+(e.id.startsWith('source-region:')?'region':'function')+':'+e.path+':'+e.start)))return false
 const sorted=c.edits.slice().sort((a,b)=>a.path.localeCompare(b.path)||a.start-b.start);return new Set(c.edits.map(e=>e.id)).size===c.edits.length&&sorted.every((e,i)=>i===0||e.path!==sorted[i-1].path||e.start>=sorted[i-1].end)&&(multi?new TextEncoder().encode(JSON.stringify(c)).length<=SOURCE_LEAF_CANDIDATE_BYTES:JSON.stringify(c).length<=60000)
}
export function bindLeafPlan(graph:SourceModuleGraph,intents:LeafEditIntent[],ownerScope?:string):LeafCandidate|null{
 const edits:ExactLeafEdit[]=[]
 for(const intent of intents){const f=sourceFunctionById(graph,intent.id);if(!f)return null;edits.push({id:intent.id,path:f.path,blob:f.blob,start:f.start,end:f.end,beforeSha256:f.sha256,replacement:intent.code})}
 const candidate:LeafCandidate=ownerScope?{schema:'ourstudio.source-leaf-candidate.v2',repository:SYSTEM_PROJECT_REPO,ownerScope,revision:graph.revision,tree:graph.tree,edits}:{schema:'ourstudio.source-leaf-candidate.v1',revision:graph.revision,tree:graph.tree,edits};return validLeafCandidate(candidate)?candidate:null
}
/** Preserve the deployed v1 protocol for existing small plans. Multi-batch plans
 * require an explicitly upgraded owner-scoped v2 compiler; never retry as partial v1. */
export function bindOwnerLeafPlan(graph:SourceModuleGraph,intents:LeafEditIntent[],ownerScope:string):LeafCandidate|null{return bindLeafPlan(graph,intents,intents.length>SOURCE_LEAF_BATCH_SIZE?ownerScope:undefined)}
export type CandidateProductionBuild={schema:'ourstudio.candidate-production-build.v1';candidateDigest:string;compilerOutputDigest:string;manifestDigest:string;toolVersion:string;outputDigest:string;publishAuthorized:false}&({status:'verified';exitCode:0;artifactDigest:string;files:number;bytes:number}|{status:'failed';exitCode:number})
export function validCandidateProductionBuild(x:unknown,r:Pick<LeafCompileReceipt,'candidateDigest'|'outputDigest'|'status'>):x is CandidateProductionBuild{if(!x||typeof x!=='object'||r.status!=='clean')return false;const b=x as CandidateProductionBuild,keys=Object.keys(b).sort().join(',');if(b.schema!=='ourstudio.candidate-production-build.v1'||b.candidateDigest!==r.candidateDigest||b.compilerOutputDigest!==r.outputDigest||!hex(b.manifestDigest)||!hex(b.outputDigest)||!/^\d+\.\d+\.\d+$/.test(b.toolVersion)||b.publishAuthorized!==false)return false;return b.status==='verified'?keys==='artifactDigest,bytes,candidateDigest,compilerOutputDigest,exitCode,files,manifestDigest,outputDigest,publishAuthorized,schema,status,toolVersion'&&b.exitCode===0&&hex(b.artifactDigest)&&Number.isSafeInteger(b.files)&&b.files>=2&&b.files<=10000&&Number.isSafeInteger(b.bytes)&&b.bytes>0&&b.bytes<=128000000:b.status==='failed'&&keys==='candidateDigest,compilerOutputDigest,exitCode,manifestDigest,outputDigest,publishAuthorized,schema,status,toolVersion'&&Number.isSafeInteger(b.exitCode)&&b.exitCode>0&&b.exitCode<256}
export type LeafCompileReceipt={schema:'ourstudio.source-leaf-compile.v1';revision:string;tree:string;candidateDigest:string;status:'clean'|'diagnostics';outputDigest:string;diagnostics:{path:string;line:number;column:number;code:number;repair:'relative-import'|'review'}[];total:number;sourceChanged:false;productionBuild?:CandidateProductionBuild;candidateRepair?:CandidateImportRepairProposal;candidateMissingIdentifier?:CandidateMissingIdentifierProposal}
export function validLeafCompileReceipt(x:unknown):x is LeafCompileReceipt{if(!x||typeof x!=='object')return false;const r=x as LeafCompileReceipt;return r.schema==='ourstudio.source-leaf-compile.v1'&&gitHash(r.revision)&&gitHash(r.tree)&&hex(r.candidateDigest)&&hex(r.outputDigest)&&['clean','diagnostics'].includes(r.status)&&Number.isSafeInteger(r.total)&&r.total>=0&&r.total<=10000&&r.status===(r.total===0?'clean':'diagnostics')&&Array.isArray(r.diagnostics)&&r.diagnostics.length===Math.min(r.total,12)&&r.diagnostics.every(d=>d&&typeof d.path==='string'&&Number.isSafeInteger(d.line)&&Number.isSafeInteger(d.column)&&Number.isSafeInteger(d.code))&&r.sourceChanged===false&&(r.productionBuild===undefined||validCandidateProductionBuild(r.productionBuild,r))&&(r.candidateRepair===undefined||validCandidateImportRepairProposal(r.candidateRepair,r))&&(r.candidateMissingIdentifier===undefined||r.candidateRepair===undefined&&validCandidateMissingIdentifierProposal(r.candidateMissingIdentifier,r))}
export const leafCandidateIdentity=(c:LeafCandidate)=>JSON.stringify([c.schema,...(c.schema==='ourstudio.source-leaf-candidate.v2'?[c.repository,c.ownerScope]:[]),c.revision,c.tree,c.edits.map(e=>[e.id,e.path,e.blob,e.start,e.end,e.beforeSha256,e.replacement])])
