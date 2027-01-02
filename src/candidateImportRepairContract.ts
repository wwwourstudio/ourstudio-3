import {gitHash} from './protectedSystemProject.ts'
import {ownerCiImportPath,ownerCiImportTargets,validOwnerCiImportProof,type OwnerCiImportProof} from './ownerCiImport.ts'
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

/** Candidate-local TS2304 repair is only an independently qualified named
 * direct-import proposal. The original failed candidate remains unchanged;
 * a separate exact owner review is required before dispatch. */
export type CandidateMissingIdentifierProposal={schema:'ourstudio.candidate-missing-identifier.v1';candidateDigest:string;compilerOutputDigest:string;path:string;leafId:string;symbol:string;targetPath:string;targetBlob:string;exportStart:number;exportEnd:number;exportSha256:string;candidateBlob:string;candidateFileSha256:string;repairedFileSha256:string;replacementStart:number;addition:string;compilerGraphId:string;compilerSha256:string;status:'whole-project-typechecked-awaiting-explicit-review'}
export function namedMissingIdentifierImport(addition:unknown):{symbol:string;literal:string}|null{
 if(typeof addition!=='string'||addition.length>512)return null
 const m=/^import[ \t]+\{[ \t]*([A-Za-z_$][A-Za-z0-9_$]*)[ \t]*\}[ \t]+from[ \t]+(['"])(\.\.?\/[A-Za-z0-9_.\/-]+)\2;?[ \t]*(?:\r?\n){1,2}$/.exec(addition)
 return m?{symbol:m[1],literal:m[2]+m[3]+m[2]}:null
}
export function validCandidateMissingIdentifierProposal(raw:unknown,r:Pick<LeafCompileReceipt,'status'|'total'|'diagnostics'|'candidateDigest'|'outputDigest'>):raw is CandidateMissingIdentifierProposal{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).sort().join(',')!=='addition,candidateBlob,candidateDigest,candidateFileSha256,compilerGraphId,compilerOutputDigest,compilerSha256,exportEnd,exportSha256,exportStart,leafId,path,repairedFileSha256,replacementStart,schema,status,symbol,targetBlob,targetPath')return false
 const p=raw as CandidateMissingIdentifierProposal,d=r.diagnostics[0],parsed=namedMissingIdentifierImport(p.addition)
 return p.schema==='ourstudio.candidate-missing-identifier.v1'&&r.status==='diagnostics'&&r.total===1&&r.diagnostics.length===1&&d.code===2304&&d.repair==='review'&&d.path===p.path&&ownerCiImportPath(p.path)&&typeof p.leafId==='string'&&p.leafId.length<=260&&(p.leafId.startsWith('source-region:'+p.path+':')||p.leafId.startsWith('source-function:'+p.path+':'))&&!!parsed&&parsed.symbol===p.symbol&&ownerCiImportPath(p.targetPath)&&p.targetPath!==p.path&&ownerCiImportTargets(p.path,parsed.literal).includes(p.targetPath)&&gitHash(p.targetBlob)&&Number.isSafeInteger(p.exportStart)&&p.exportStart>=0&&Number.isSafeInteger(p.exportEnd)&&p.exportEnd>p.exportStart&&p.exportEnd<=512000&&Number.isSafeInteger(p.replacementStart)&&p.replacementStart>=0&&p.replacementStart<=16000&&gitHash(p.candidateBlob)&&p.candidateDigest===r.candidateDigest&&p.compilerOutputDigest===r.outputDigest&&[p.candidateDigest,p.compilerOutputDigest,p.exportSha256,p.candidateFileSha256,p.repairedFileSha256,p.compilerGraphId,p.compilerSha256].every(hex)&&p.status==='whole-project-typechecked-awaiting-explicit-review'
}
/** The first bounded lane amends one previously authorized atomic edit only.
 * It cannot infer a second range, mutate an assembled candidate, or add an
 * import to a different file. This returns inert reviewed bytes, not execution. */
export function candidateMissingIdentifierReplacement(candidate:LeafCandidate,p:CandidateMissingIdentifierProposal):{edit:ExactLeafEdit;replacement:string}|null{
 if(candidate.edits.length!==1)return null;const e=candidate.edits[0];if(e.id!==p.leafId||e.path!==p.path||p.targetPath===e.path||!namedMissingIdentifierImport(p.addition)||p.replacementStart<0||p.replacementStart>e.replacement.length)return null
 const replacement=e.replacement.slice(0,p.replacementStart)+p.addition+e.replacement.slice(p.replacementStart);return replacement!==e.replacement&&replacement.length<=16000?{edit:e,replacement}:null
}
