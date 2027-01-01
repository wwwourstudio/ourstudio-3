import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {leafCandidateIdentity,type LeafCandidate,type LeafCompileReceipt} from '../dojoSourceLeafPlan.ts'
import {candidateImportReplacement,translatedCandidateEdits,validCandidateImportRepairProposal,type CandidateImportRepairProposal} from '../candidateImportRepairContract.ts'
import {proposeLocalDiagnosticImport,verifyExactLocalSource,type ExactSourceManifest} from './localSourceDiagnostics.ts'
import {canonicalJson} from '../releaseProtocol.ts'
const sha=(s:string)=>createHash('sha256').update(s).digest('hex')
/** At most one unique TS2307 literal wholly within an already authorized candidate replacement. No source mutation. */
export async function proposeCandidateImportRepair(root:string,manifest:ExactSourceManifest,candidate:LeafCandidate,receipt:LeafCompileReceipt,signal:AbortSignal):Promise<CandidateImportRepairProposal|null>{
 if(signal.aborted||receipt.status!=='diagnostics'||receipt.total!==1||receipt.diagnostics[0]?.code!==2307||receipt.diagnostics[0].repair!=='relative-import'||receipt.candidateDigest!==sha(leafCandidateIdentity(candidate))||!verifyExactLocalSource(root,manifest))return null
 const diagnostic=receipt.diagnostics[0],ranges=translatedCandidateEdits(candidate,diagnostic.path);if(!ranges.length)return null
 const text=readFileSync(join(root,diagnostic.path),'utf8'),lines=text.split('\n');if(diagnostic.line>lines.length||diagnostic.column>lines[diagnostic.line-1].length+1)return null
 const offset=lines.slice(0,diagnostic.line-1).reduce((n,s)=>n+s.length+1,0)+diagnostic.column-1;if(!ranges.some(r=>offset>=r.start&&offset<r.end))return null
 const proposal=await proposeLocalDiagnosticImport(root,manifest,diagnostic,'candidate-repair:'+receipt.candidateDigest);if(!proposal||signal.aborted||!verifyExactLocalSource(root,manifest))return null
 const start=text.indexOf(proposal.proof.before),end=start+proposal.proof.before.length,matching=ranges.filter(r=>start>=r.start&&end<=r.end&&offset>=start&&offset<end);if(start<0||text.indexOf(proposal.proof.before,start+1)>=0||matching.length!==1)return null
 const range=matching[0],repair:CandidateImportRepairProposal={schema:'ourstudio.candidate-import-repair.v1',candidateDigest:receipt.candidateDigest,compilerOutputDigest:receipt.outputDigest,candidateManifestDigest:sha(canonicalJson(manifest)),path:proposal.path,leafId:range.edit.id,replacementStart:start-range.start,candidateBlob:proposal.blob,candidateFileSha256:sha(text),repairedFileSha256:proposal.candidateSha256,proof:proposal.proof,neoReceiptId:proposal.neoReceiptId,status:'unique-module-verified-not-recompiled'}
 return validCandidateImportRepairProposal(repair,receipt)&&candidateImportReplacement(candidate,repair)?repair:null
}
