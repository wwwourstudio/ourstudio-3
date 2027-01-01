import type {Site} from './builderData'
import {readBrowserSourceSnapshot,readBrowserSourceFile,gitSourceBlob} from './browserSystemSource'
import {canonicalJson,sha256} from './releaseProtocol'
import {matrixDraftRows,validateMatrixDraft,matrixScope,type MatrixDraft} from './matrixGraphDraft'
import {bindSourceDiagnosticRepair,type OwnerSourceDiagnostics} from './ownerSourceDiagnostics'
import {ownerCiImportTargets} from './ownerCiImport'
import {type LeafCompileReceipt,type LeafCandidate} from './dojoSourceLeafPlan'
import type {StoredLeafCandidate} from './ownerDojoTranscript'
import type {SourceLeafEvent} from './runDojoSourceLeafPlan'
import {SOURCE_LEAF_OPERATION_TARGET,SOURCE_LEAF_OPERATION_INPUT} from './sourceLeafOperationDescriptor'
import {runGraphBoundSourceLeafOperation,assertSourceLeafGraphBoundCandidateCurrent} from './runGraphBoundSourceLeafOperation'
import {DIAGNOSTIC_REPAIR_TARGET,DIAGNOSTIC_REPAIR_OPERATION,validDiagnosticRepairIntent,diagnosticRepairIntentFromReceipt} from './diagnosticRepairOperationDescriptor'
import {diagnosticRepairAncestry,makeDiagnosticRepairGraphBinding,verifyDiagnosticRepairGraphBinding} from './diagnosticRepairGraphReceipt'

type Archive={saveCandidate:(r:StoredLeafCandidate)=>Promise<void>;loadCandidateByDigest:(d:string)=>Promise<StoredLeafCandidate|null>}
type Scope={owner:string;site:Site;readDraft:()=>Promise<MatrixDraft>;current:()=>boolean;signal:AbortSignal;expectedMatrixRevision?:number;archive:Archive;admit:(d:MatrixDraft,t:string,i:ReadonlyMap<string,unknown>)=>{target:string;admitted:boolean;requiredIds:readonly string[];operations:readonly {leaf:string;id:string}[]};readDiagnostics:(s:AbortSignal)=>Promise<OwnerSourceDiagnostics>;sourcePorts?:{snapshot:typeof readBrowserSourceSnapshot;file:typeof readBrowserSourceFile};onEvent?:(e:SourceLeafEvent)=>void;compile?:{explicitlyAuthorized:true;qualify:(c:LeafCandidate,s:AbortSignal)=>Promise<LeafCompileReceipt>}}
/** Real trusted owner-local diagnostic port, exact single import repair only. No generic repair or release authority. */
export async function runGraphBoundDiagnosticRepair(request:{leaf:string;input:unknown},ctx:Scope){
 const check=()=>{if(!ctx.owner||!ctx.current()||ctx.signal.aborted)throw Error('Owner or repair scope changed. No repair adopted.')};check()
 if(request.leaf!==DIAGNOSTIC_REPAIR_TARGET||!validDiagnosticRepairIntent(request.input))throw Error('An exact pinned TS2307 repair request is required. No worker assigned.')
 const intent=structuredClone(request.input),draft=await ctx.readDraft(),matrixDigest=await sha256(JSON.stringify(draft));check()
 if(ctx.expectedMatrixRevision!==undefined&&draft.revision!==ctx.expectedMatrixRevision||!validateMatrixDraft(draft)||matrixScope(DIAGNOSTIC_REPAIR_TARGET,draft)!=='protected'||draft.overrides.some(r=>r.id===DIAGNOSTIC_REPAIR_TARGET))throw Error('Reviewed Matrix repair scope changed. No worker assigned.')
 const rows=matrixDraftRows(draft),leaf=rows.find(r=>r[0]===DIAGNOSTIC_REPAIR_TARGET),parents=new Map(rows.flatMap(r=>r[3].map(id=>[id,r[0]] as const))),ancestors:string[]=[];if(!leaf||leaf[3].length||leaf[4]||leaf[5].length)throw Error('Exact repair leaf no longer atomic.');for(let id:string|undefined=leaf[0];id;id=parents.get(id))ancestors.unshift(id)
 if(canonicalJson(ancestors)!==canonicalJson(await diagnosticRepairAncestry()))throw Error('Canonical repair ancestry changed.')
 const a=ctx.admit(draft,request.leaf,new Map([[request.leaf,intent]]));if(!a.admitted||a.target!==request.leaf||a.requiredIds.length!==1||a.requiredIds[0]!==request.leaf||a.operations.length!==1||a.operations[0].id!==DIAGNOSTIC_REPAIR_OPERATION||a.operations[0].leaf!==request.leaf)throw Error('Executable repair graph admission blocked. No worker assigned.')
 const pinned=async()=>{check();const current=await ctx.readDraft();check();if(current.revision!==draft.revision||await sha256(JSON.stringify(current))!==matrixDigest)throw Error('Matrix repair revision changed. Replan the exact repair.')}
 // Never accept a prompt-supplied compiler proposal; re-read authenticated evidence.
 const receipt=await ctx.readDiagnostics(ctx.signal);await pinned();const actual=diagnosticRepairIntentFromReceipt(receipt,intent.scope)
 if(!actual||canonicalJson(actual)!==canonicalJson(intent)||!receipt.proposal||!receipt.moduleGraph)throw Error('No matching unique current compiler repair. Review the exact diagnostic; no worker assigned.')
 const proposal=receipt.proposal,graph=receipt.moduleGraph,ports=ctx.sourcePorts??{snapshot:readBrowserSourceSnapshot,file:readBrowserSourceFile},snap=await ports.snapshot(ctx.signal);await pinned();if(snap.revision!==intent.revision||snap.tree!==intent.tree)throw Error('Compiler source revision changed. Re-audit exact source.')
 const targetMatches=snap.files.filter(f=>ownerCiImportTargets(proposal.path,proposal.proof.after).includes(f.path));if(targetMatches.length!==1||targetMatches[0].path!==proposal.proof.targetPath||targetMatches[0].blob!==proposal.proof.targetBlob)throw Error('Repair target is absent or ambiguous. No worker assigned.')
 const file=await ports.file(snap,proposal.path,ctx.signal),target=await ports.file(snap,proposal.proof.targetPath,ctx.signal);await pinned();if(file.blob!==proposal.blob||await gitSourceBlob(file.text)!==file.blob||target.path!==proposal.proof.targetPath||target.blob!==proposal.proof.targetBlob||await gitSourceBlob(target.text)!==target.blob)throw Error('Exact repair source or target blob unavailable.')
 const edit=await bindSourceDiagnosticRepair(receipt,intent.scope,file);if(!edit)throw Error('Diagnostic does not resolve inside exact selected source scope. No worker assigned.')
 // Stage the child candidate in memory; persist the parent and child together, never adopt partial repair evidence.
 let staged:StoredLeafCandidate|undefined
 const archive={loadCandidateByDigest:async(d:string)=>staged?.binding?.candidateDigest===d?staged:ctx.archive.loadCandidateByDigest(d),saveCandidate:async(r:StoredLeafCandidate)=>{staged=r}}
 const sourceScope={...ctx,graph,archive,expectedMatrixRevision:draft.revision},child=await runGraphBoundSourceLeafOperation({leaf:SOURCE_LEAF_OPERATION_TARGET,input:{schema:SOURCE_LEAF_OPERATION_INPUT,edits:[edit]}},sourceScope)
 await pinned();if(!child.binding)throw Error('Verified source candidate unavailable.');const candidateDigest=child.binding.candidateDigest,repaired={...child,repairBinding:await makeDiagnosticRepairGraphBinding(ctx.owner,child,intent,proposal,ancestors)}
 if(child.repairBinding&&child.repairBinding.receiptDigest!==repaired.repairBinding.receiptDigest)throw Error('Conflicting existing graph repair receipt. Preserve prior evidence.')
 await assertSourceLeafGraphBoundCandidateCurrent(repaired,sourceScope);await pinned();await ctx.archive.saveCandidate(repaired);await pinned()
 let saved=await ctx.archive.loadCandidateByDigest(candidateDigest);if(!saved||saved.repairBinding?.receiptDigest!==repaired.repairBinding.receiptDigest||!await verifyDiagnosticRepairGraphBinding(ctx.owner,saved,saved.repairBinding))throw Error('Encrypted repair readback differs.')
 if(ctx.compile?.explicitlyAuthorized===true)saved=await import('./graphBoundSourceCompileAdmission').then(m=>m.compileGraphBoundSourceCandidate(candidateDigest,{...sourceScope,archive:ctx.archive,qualify:ctx.compile!.qualify}))
 await pinned();if(!saved)throw Error('Encrypted repair candidate unavailable.');return saved
}
