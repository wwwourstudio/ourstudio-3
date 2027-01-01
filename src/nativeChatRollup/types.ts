export const MAX_RECORDS=10_000,MAX_INDEX_BYTES=8*1024*1024,MAX_ENTRY_BYTES=16_384,MAX_PAGE_BYTES=96_000,PAGE_SIZE=10,RETAIN_RECENT=24,THRESHOLD=40
export const outcomes=['historical','verified','failed','stopped','running','waiting','review','draft','planned'] as const
export const phases=['request','leaf','assembly','compile'] as const
export const evidenceKinds=['worker','compiler','replayed-build','graph','version','diagnostic'] as const
export const evidenceLabels=['Worker','Compiler','ReplayedBuild','Graph','Version','Diagnostic'] as const
export const operations=['plan','summary','reconstruct'] as const
export type Digest=string
export type RunRef={id:string;phase:typeof phases[number];revision:Digest}
export type Evidence={id:string;digest:Digest;scope:Digest;revision:Digest;kind:typeof evidenceKinds[number]}
export type Meta={ordinal:number;id:string;scope:Digest;originalDigest:Digest;outcome:typeof outcomes[number];run:RunRef|null;revision:Digest;revisionRef:string;evidence:Evidence[]}
export type Original={ordinal:number;id:string;scope:Digest;actor:string;request:string;reply:string;requirements:string[]}
export type Request={explicit:true;operation:typeof operations[number];sourceRevision:string;ownerDigest:Digest;project:'system:ourstudio';archiveRevision:Digest;archiveDigest:Digest;expectedRecords:number;records:Meta[];page:number;indexDigest:Digest|null;originals:Original[]}
export const byteLength=(s:string)=>new TextEncoder().encode(s).byteLength
export const hex=(v:unknown):v is Digest=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)&&!/^0+$/.test(v)
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_.:@/-]{1,200}$/.test(v)
const text=(v:unknown,max:number):v is string=>typeof v==='string'&&byteLength(v)<=max&&new TextDecoder().decode(new TextEncoder().encode(v))===v
const num=(v:unknown,max:number):v is number=>Number.isSafeInteger(v)&&Number(v)>=0&&Number(v)<=max
const obj=(v:unknown):v is Record<string,unknown>=>Boolean(v&&typeof v==='object'&&!Array.isArray(v))
const keys=(v:Record<string,unknown>,names:string)=>Object.keys(v).sort().join(',')===names
const member=<T extends readonly string[]>(values:T,value:unknown):value is T[number]=>typeof value==='string'&&values.includes(value)
const validRun=(v:unknown):v is RunRef=>obj(v)&&keys(v,'id,phase,revision')&&id(v.id)&&member(phases,v.phase)&&hex(v.revision)
const validEvidence=(v:unknown):v is Evidence=>obj(v)&&keys(v,'digest,id,kind,revision,scope')&&id(v.id)&&hex(v.digest)&&hex(v.scope)&&hex(v.revision)&&member(evidenceKinds,v.kind)
const validMeta=(v:unknown):v is Meta=>obj(v)&&keys(v,'evidence,id,ordinal,originalDigest,outcome,revision,revisionRef,run,scope')&&num(v.ordinal,MAX_RECORDS)&&id(v.id)&&hex(v.scope)&&hex(v.originalDigest)&&member(outcomes,v.outcome)&&(v.run===null||validRun(v.run))&&hex(v.revision)&&id(v.revisionRef)&&Array.isArray(v.evidence)&&v.evidence.length<=16&&v.evidence.every(validEvidence)
const validOriginal=(v:unknown):v is Original=>obj(v)&&keys(v,'actor,id,ordinal,reply,request,requirements,scope')&&num(v.ordinal,MAX_RECORDS)&&id(v.id)&&hex(v.scope)&&text(v.actor,120)&&v.actor.length>0&&text(v.request,MAX_ENTRY_BYTES)&&text(v.reply,MAX_ENTRY_BYTES)&&Array.isArray(v.requirements)&&v.requirements.length<=32&&v.requirements.every(s=>text(s,MAX_ENTRY_BYTES))
export function validRequest(v:unknown):v is Request{
 if(!obj(v)||!keys(v,'archiveDigest,archiveRevision,expectedRecords,explicit,indexDigest,operation,originals,ownerDigest,page,project,records,sourceRevision')||v.explicit!==true||!member(operations,v.operation)||typeof v.sourceRevision!=='string'||!/^[a-f0-9]{40}$/.test(v.sourceRevision)||!hex(v.ownerDigest)||v.project!=='system:ourstudio'||!hex(v.archiveRevision)||!hex(v.archiveDigest)||!num(v.expectedRecords,MAX_RECORDS)||!Array.isArray(v.records)||v.records.length!==v.expectedRecords||!v.records.every(validMeta)||!num(v.page,MAX_RECORDS)||!Array.isArray(v.originals)||v.originals.length>PAGE_SIZE||!v.originals.every(validOriginal))return false
 if(v.operation==='plan'?v.indexDigest!==null||v.originals.length!==0:!hex(v.indexDigest))return false
 let charged=0;for(const r of v.records){charged+=192+r.id.length+r.revisionRef.length+(r.run?96+r.run.id.length:0)+r.evidence.reduce((sum,e)=>sum+128+e.id.length,0);if(charged>MAX_INDEX_BYTES)return false}
 let bytes=0;for(const o of v.originals){const n=[o.actor,o.request,o.reply,...o.requirements].reduce((sum,s)=>sum+byteLength(s),0);bytes+=n;if(n>MAX_ENTRY_BYTES||bytes>MAX_PAGE_BYTES)return false}
 return true
}
