import {gitHash} from './protectedSystemProject.ts'
import {ownerCiImportPath,validOwnerCiImportProof,type OwnerCiImportProof} from './ownerCiImport.ts'
import type {LeafCandidate,LeafCompileReceipt,ExactLeafEdit} from './dojoSourceLeafPlan.ts'
export type CandidateImportRepairProposal={schema:'ourstudio.candidate-import-repair.v1';candidateDigest:string;compilerOutputDigest:string;candidateManifestDigest:string;path:string;leafId:string;replacementStart:number;candidateBlob:string;candidateFileSha256:string;repairedFileSha256:string;proof:OwnerCiImportProof;neoReceiptId:string;status:'unique-module-verified-not-recompiled'}
const hex=(x:unknown)=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
export function validCandidateImportRepairProposal(raw:unknown,r:Pick<LeafCompileReceipt,'status'|'total'|'diagnostics'|'candidateDigest'|'outputDigest'>):raw is CandidateImportRepairProposal{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).sort().join(',')!=='candidateBlob,candidateDigest,candidateFileSha256,candidateManifestDigest,compilerOutputDigest,leafId,neoReceiptId,path,proof,repairedFileSha256,replacementStart,schema,status')return false
 const p=raw as CandidateImportRepairProposal,d=r.diagnostics[0]
 return p.schema==='ourstudio.candidate-import-repair.v1'&&r.status==='diagnostics'&&r.total===1&&r.diagnostics.length===1&&d.code===2307&&d.repair==='relative-import'&&d.path===p.path&&ownerCiImportPath(p.path)&&typeof p.leafId==='string'&&p.leafId.length<=260&&(p.leafId.startsWith('source-region:'+p.path+':')||p.leafId.startsWith('source-function:'+p.path+':'))&&Number.isSafeInteger(p.replacementStart)&&p.replacementStart>=0&&p.replacementStart<=16000&&gitHash(p.candidateBlob)&&p.candidateDigest===r.candidateDigest&&p.compilerOutputDigest===r.outputDigest&&[p.candidateDigest,p.compilerOutputDigest,p.candidateManifestDigest,p.candidateFileSha256,p.repairedFileSha256,p.neoReceiptId].every(hex)&&validOwnerCiImportProof(p.proof,p.path)&&p.status==='unique-module-verified-not-recompiled'
}
/** Coordinates in the assembled file are relative to all preceding source edits, not baseline line numbers. */
export function translatedCandidateEdits(candidate:LeafCandidate,path:string){let delta=0;return candidate.edits.filter(e=>e.path===path).sort((a,b)=>a.start-b.start).map(edit=>{const start=edit.start+delta,end=start+edit.replacement.length;delta+=edit.replacement.length-(edit.end-edit.start);return {edit,start,end}})}
export function candidateImportReplacement(candidate:LeafCandidate,p:CandidateImportRepairProposal):{edit:ExactLeafEdit;replacement:string}|null{
 const e=candidate.edits.find(e=>e.id===p.leafId&&e.path===p.path);if(!e||p.replacementStart<0||p.replacementStart+p.proof.before.length>e.replacement.length||e.replacement.slice(p.replacementStart,p.replacementStart+p.proof.before.length)!==p.proof.before)return null
 const replacement=e.replacement.slice(0,p.replacementStart)+p.proof.after+e.replacement.slice(p.replacementStart+p.proof.before.length);return replacement!==e.replacement&&replacement.length<=16000?{edit:e,replacement}:null
}
