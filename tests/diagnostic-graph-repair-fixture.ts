import {compileGraphBoundSourceCandidate} from '../src/graphBoundSourceCompileAdmission'
import {original} from '../src/builderData'
import {EMPTY_MATRIX_DRAFT} from '../src/matrixGraphDraft'
import {admitGraphExecutionClosure} from '../src/graphExecutionAdmission'
import {openOwnerDojoTranscript} from '../src/ownerDojoTranscript'
import {diagnosticRepairIntentFromReceipt,DIAGNOSTIC_REPAIR_TARGET} from '../src/diagnosticRepairOperationDescriptor'
import {runGraphBoundDiagnosticRepair} from '../src/runGraphBoundDiagnosticRepair'
import {verifyDiagnosticRepairGraphBinding} from '../src/diagnosticRepairGraphReceipt'
import type {OwnerSourceDiagnostics} from '../src/ownerSourceDiagnostics'
import type {LeafCandidate,LeafCompileReceipt} from '../src/dojoSourceLeafPlan'
import type {SourceLeafEvent} from '../src/runDojoSourceLeafPlan'
import type {BrowserSourceSnapshot} from '../src/browserSystemSource'
import type {SourceFile} from '../src/protectedSystemProject'
const owner='fixture-owner',current=()=>true,signal=new AbortController().signal
const denied=async(fn:()=>Promise<unknown>)=>{try{await fn();return false}catch{return true}}
async function run(receipt:OwnerSourceDiagnostics,files:SourceFile[]){
 const archive=await openOwnerDojoTranscript(owner,current),events:SourceLeafEvent[]=[],intent=diagnosticRepairIntentFromReceipt(receipt,'source-dir:.')!,request={leaf:DIAGNOSTIC_REPAIR_TARGET,input:intent};let drift=false,ambiguous=false,compileCalls=0
 const sourcePorts={snapshot:async()=>({revision:drift?'f'.repeat(40):receipt.revision,tree:receipt.tree,files:files.map(f=>({path:f.path,blob:f.blob}))}),file:async(_s:BrowserSourceSnapshot,path:string)=>files.find(f=>f.path===path)!}
 const ctx={owner,site:original,current,signal,archive,readDraft:async()=>EMPTY_MATRIX_DRAFT,readDiagnostics:async()=>ambiguous?{...receipt,proposal:undefined}:receipt,admit:admitGraphExecutionClosure,sourcePorts,onEvent:(e:SourceLeafEvent)=>events.push(e)}
 try{
  const wrongScope=await denied(()=>runGraphBoundDiagnosticRepair({...request,input:{...intent,scope:'source-module:src/Other.ts'}},ctx)),staleReviewed=await denied(()=>runGraphBoundDiagnosticRepair(request,{...ctx,expectedMatrixRevision:42})),wrongDigest=await denied(()=>runGraphBoundDiagnosticRepair({...request,input:{...intent,outputDigest:'0'.repeat(64)}},ctx))
  ambiguous=true;const noProposal=await denied(()=>runGraphBoundDiagnosticRepair(request,ctx));ambiguous=false;drift=true;const staleSource=await denied(()=>runGraphBoundDiagnosticRepair(request,ctx));drift=false
  const preDispatch=events.length,record=await runGraphBoundDiagnosticRepair(request,ctx),tampered=structuredClone(record);tampered.repairBinding!.proposal.proof.after='"./Wrong"';const forgedRejected=!await verifyDiagnosticRepairGraphBinding(owner,tampered,tampered.repairBinding)
  const compileScope={...ctx,graph:receipt.moduleGraph!,qualify:async()=>{throw Error('unexpected compiler invocation')}};drift=true;const compileStale=await denied(()=>compileGraphBoundSourceCandidate(record.binding!.candidateDigest,compileScope));drift=false;let staleAfterCalls=0;const compileStaleAfter=await denied(()=>compileGraphBoundSourceCandidate(record.binding!.candidateDigest,{...compileScope,qualify:async(c)=>{staleAfterCalls++;drift=true;return {schema:'ourstudio.source-leaf-compile.v1',revision:c.revision,tree:c.tree,candidateDigest:record.binding!.candidateDigest,status:'clean',outputDigest:'a'.repeat(64),diagnostics:[],total:0,sourceChanged:false}}}));drift=false;const afterStale=await archive.loadCandidateByDigest(record.binding!.candidateDigest)
  const compiled=await runGraphBoundDiagnosticRepair(request,{...ctx,compile:{explicitlyAuthorized:true,qualify:async(c:LeafCandidate)=>{compileCalls++;return await (window as unknown as {qualifyFixture:(c:LeafCandidate)=>Promise<LeafCompileReceipt>}).qualifyFixture(c)}}})
  const readback=await archive.loadCandidateByDigest(record.binding!.candidateDigest)
  return {wrongScope,staleReviewed,wrongDigest,noProposal,staleSource,preDispatch,record,compiled,readback,events,compileCalls,forgedRejected,compileStale,compileStaleAfter,staleAfterCalls,afterStale}
 }finally{archive.close()}
}
async function recover(digest:string){const a=await openOwnerDojoTranscript(owner,current);try{return await a.loadCandidateByDigest(digest)}finally{a.close()}}
Object.assign(window,{runDiagnosticGraphRepair:run,recoverDiagnosticGraphRepair:recover})
