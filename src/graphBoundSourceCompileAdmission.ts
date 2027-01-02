import {assertCurrentCandidateRepairLineage} from './candidateRepairLink'
import {assertCandidateRepairGraphAdmission} from './candidateRepairGraphAdmission'
import {readBrowserSourceSnapshot,readBrowserSourceFile,gitSourceBlob} from './browserSystemSource'
import {canonicalJson,sha256} from './releaseProtocol'
import {validLeafCompileReceipt,type LeafCompileReceipt,type LeafCandidate} from './dojoSourceLeafPlan'
import {assertSourceLeafGraphBoundCandidateCurrent} from './runGraphBoundSourceLeafOperation'
import {verifyDiagnosticRepairGraphBinding} from './diagnosticRepairGraphReceipt'
import {DIAGNOSTIC_REPAIR_OPERATION,DIAGNOSTIC_REPAIR_TARGET} from './diagnosticRepairOperationDescriptor'
import type {StoredLeafCandidate} from './ownerDojoTranscript'
type Scope=Parameters<typeof assertSourceLeafGraphBoundCandidateCurrent>[1]&{archive:{loadCandidateByDigest:(d:string)=>Promise<StoredLeafCandidate|null>;saveCandidate:(r:StoredLeafCandidate)=>Promise<void>};sourcePorts?:{snapshot:typeof readBrowserSourceSnapshot;file:typeof readBrowserSourceFile};qualify:(c:LeafCandidate,s:AbortSignal)=>Promise<LeafCompileReceipt>}
/** Exact candidate-only compile path. Never invoke compiler on an unresolved branch or unbound draft. */
export async function compileGraphBoundSourceCandidate(candidateDigest:string,ctx:Scope){
 if(!/^[a-f0-9]{64}$/.test(candidateDigest))throw Error('Exact reviewed candidate digest required.')
 const check=()=>{if(!ctx.current()||ctx.signal.aborted)throw Error('Owner or compiler scope changed. No compiler result adopted.')};check()
 const first=await ctx.archive.loadCandidateByDigest(candidateDigest);if(first?.assemblyBinding)return import('./runGraphBoundSourceAssembly').then(m=>m.compileGraphBoundSourceAssembly(candidateDigest,ctx));if(!first?.binding||first.binding.candidateDigest!==candidateDigest)throw Error('Exact graph-bound encrypted candidate unavailable. No compiler assigned.')
 const binding=first.binding,repair=first.repairBinding,ports=ctx.sourcePorts??{snapshot:readBrowserSourceSnapshot,file:readBrowserSourceFile}
 const verify=async()=>{check();const record=await ctx.archive.loadCandidateByDigest(candidateDigest);if(!record?.binding||record.binding.receiptDigest!==binding.receiptDigest||record.repairBinding?.receiptDigest!==repair?.receiptDigest||record.candidateRepairLink?.receiptDigest!==first.candidateRepairLink?.receiptDigest||canonicalJson(record.candidate)!==canonicalJson(first.candidate))throw Error('Exact archived candidate or graph receipt changed.');await assertSourceLeafGraphBoundCandidateCurrent(record,ctx)
  const draft=await ctx.readDraft();if(draft.revision!==binding.matrixRevision||await sha256(JSON.stringify(draft))!==binding.matrixDigest)throw Error('Matrix revision changed. Replan before compilation.')
  if(record.candidateRepairLink){await assertCandidateRepairGraphAdmission(draft,record.candidateRepairLink.originalCompiler.candidateDigest,ctx.admit);await assertCurrentCandidateRepairLineage(ctx.owner,record,ctx.archive)}
  if(repair){if(!await verifyDiagnosticRepairGraphBinding(ctx.owner,record,repair))throw Error('Exact diagnostic repair receipt unavailable.');const a=ctx.admit(draft,DIAGNOSTIC_REPAIR_TARGET,new Map([[DIAGNOSTIC_REPAIR_TARGET,repair.intent]]));if(!a.admitted||a.target!==DIAGNOSTIC_REPAIR_TARGET||a.requiredIds.length!==1||a.requiredIds[0]!==DIAGNOSTIC_REPAIR_TARGET||a.operations.length!==1||a.operations[0].id!==DIAGNOSTIC_REPAIR_OPERATION)throw Error('Exact diagnostic repair graph is not qualified.')}
  const snap=await ports.snapshot(ctx.signal);if(snap.revision!==binding.sourceRevision||snap.tree!==binding.sourceTree)throw Error('Pinned source revision changed. Re-audit before compilation.')
  for(const e of record.candidate.edits){const f=await ports.file(snap,e.path,ctx.signal);if(f.path!==e.path||f.revision!==snap.revision||f.tree!==snap.tree||f.blob!==e.blob||await gitSourceBlob(f.text)!==e.blob||f.text.slice(e.start,e.end)!==record.before[e.id])throw Error('Exact source bytes changed. Re-audit before compilation.')}
  const latest=await ctx.readDraft();if(latest.revision!==binding.matrixRevision||await sha256(JSON.stringify(latest))!==binding.matrixDigest)throw Error('Matrix revision changed during source readback.');check();return record}
 const validReceipt=(receipt:unknown):receipt is LeafCompileReceipt=>validLeafCompileReceipt(receipt)&&receipt.candidateDigest===candidateDigest&&receipt.revision===binding.sourceRevision&&receipt.tree===binding.sourceTree
 const exact=await verify();if(exact.receipt){if(!validReceipt(exact.receipt))throw Error('Archived compiler receipt does not bind the exact source graph candidate.');return exact}
 const receipt=await ctx.qualify(exact.candidate,ctx.signal);await verify();if(!validReceipt(receipt))throw Error('Compiler receipt does not bind the exact source graph candidate.')
 await ctx.archive.saveCandidate({...exact,receipt});const saved=await verify();if(!validReceipt(saved.receipt)||canonicalJson(saved.receipt)!==canonicalJson(receipt))throw Error('Exact compiler receipt checkpoint readback differs.');return saved
}
