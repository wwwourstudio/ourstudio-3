import {original} from '../src/builderData'
import {EMPTY_MATRIX_DRAFT} from '../src/matrixGraphDraft'
import {admitGraphExecutionClosure} from '../src/graphExecutionAdmission'
import {openOwnerDojoTranscript} from '../src/ownerDojoTranscript'
import {runGraphBoundSourceLeafOperation} from '../src/runGraphBoundSourceLeafOperation'
import {SOURCE_LEAF_OPERATION_TARGET,SOURCE_LEAF_OPERATION_INPUT} from '../src/sourceLeafOperationDescriptor'
import {SOURCE_ASSEMBLY_TARGET,SOURCE_ASSEMBLY_INPUT} from '../src/sourceAssemblyOperationDescriptor'
import {runGraphBoundSourceAssembly} from '../src/runGraphBoundSourceAssembly'
import {compileGraphBoundSourceCandidate} from '../src/graphBoundSourceCompileAdmission'
import {verifySourceAssemblyBinding} from '../src/sourceAssemblyReceipt'
import type {SourceLeafEvent} from '../src/runDojoSourceLeafPlan'
import type {SourceModuleGraph} from '../src/sourceModuleGraph'
import type {LeafCandidate,LeafCompileReceipt,LeafEditIntent} from '../src/dojoSourceLeafPlan'
import type {BrowserSourceSnapshot} from '../src/browserSystemSource'
import type {SourceFile} from '../src/protectedSystemProject'
const owner='fixture-owner',current=()=>true,signal=new AbortController().signal
const denied=async(fn:()=>Promise<unknown>)=>{try{await fn();return false}catch{return true}}
async function run(graph:SourceModuleGraph,files:SourceFile[],edits:LeafEditIntent[]){
 const archive=await openOwnerDojoTranscript(owner,current),events:SourceLeafEvent[]=[];let drift=false,compileCalls=0
 const sourcePorts={snapshot:async()=>({revision:drift?'f'.repeat(40):graph.revision,tree:graph.tree,files:files.map(f=>({path:f.path,blob:f.blob}))}),file:async(_s:BrowserSourceSnapshot,path:string)=>files.find(f=>f.path===path)!}
 const ctx={owner,site:original,graph,current,signal,archive,readDraft:async()=>EMPTY_MATRIX_DRAFT,admit:admitGraphExecutionClosure,sourcePorts,onEvent:(e:SourceLeafEvent)=>events.push(e)}
 try{
  const child=async(edit:LeafEditIntent)=>runGraphBoundSourceLeafOperation({leaf:SOURCE_LEAF_OPERATION_TARGET,input:{schema:SOURCE_LEAF_OPERATION_INPUT,edits:[edit]}},ctx)
  const first=await child(edits[0]),second=await child(edits[1]),overlap=await child({...edits[0],code:edits[0].code.replace('one','other')});const part=(r:typeof first)=>({kind:'source-leaf' as const,digest:r.binding!.candidateDigest}),parts=[part(first),part(second)]
  const request={leaf:SOURCE_ASSEMBLY_TARGET,input:{schema:SOURCE_ASSEMBLY_INPUT,children:parts}}
  const duplicate=await denied(()=>runGraphBoundSourceAssembly({...request,input:{...request.input,children:[parts[0],parts[0]]}},ctx)),collision=await denied(()=>runGraphBoundSourceAssembly({...request,input:{...request.input,children:[parts[0],part(overlap)]}},ctx)),mixed=await denied(()=>runGraphBoundSourceAssembly({...request,input:{...request.input,children:[parts[0],{kind:'new-module',digest:parts[1].digest}]}},ctx)),staleReviewed=await denied(()=>runGraphBoundSourceAssembly(request,{...ctx,expectedMatrixRevision:42})),wrongOwner=await denied(()=>runGraphBoundSourceAssembly(request,{...ctx,owner:'other-owner'}))
  drift=true;const staleSource=await denied(()=>runGraphBoundSourceAssembly(request,ctx));drift=false
  const record=await runGraphBoundSourceAssembly(request,ctx),reversed=await runGraphBoundSourceAssembly({...request,input:{...request.input,children:[...parts].reverse()}},ctx),digest=record.assemblyBinding!.candidateDigest,tampered=structuredClone(record);tampered.assemblyBinding!.children[0].binding.worker.receipt.note.code+='// forged';const forgedRejected=!await verifySourceAssemblyBinding(owner,tampered,tampered.assemblyBinding)
  const beforeCompile={...ctx,qualify:async()=>{throw Error('Unexpected compiler invocation')}};drift=true;const compileStale=await denied(()=>compileGraphBoundSourceCandidate(digest,beforeCompile));drift=false
  let staleAfterCalls=0;const compileStaleAfter=await denied(()=>compileGraphBoundSourceCandidate(digest,{...beforeCompile,qualify:async(c)=>{staleAfterCalls++;drift=true;return {schema:'ourstudio.source-leaf-compile.v1',revision:c.revision,tree:c.tree,candidateDigest:digest,status:'clean',outputDigest:'a'.repeat(64),diagnostics:[],total:0,sourceChanged:false}}}));drift=false;const afterStale=await archive.loadCandidateByDigest(digest)
  const compiled=await compileGraphBoundSourceCandidate(digest,{...ctx,qualify:async(c:LeafCandidate)=>{compileCalls++;return await (window as unknown as {qualifyFixture:(c:LeafCandidate)=>Promise<LeafCompileReceipt>}).qualifyFixture(c)}})
  return {record,reversed,compiled,afterStale,duplicate,collision,mixed,staleReviewed,wrongOwner,staleSource,forgedRejected,compileStale,compileStaleAfter,staleAfterCalls,compileCalls,events,first,second,readback:await archive.loadCandidateByDigest(digest)}
 }finally{archive.close()}
}
async function recover(digest:string){const archive=await openOwnerDojoTranscript(owner,current);try{return await archive.loadCandidateByDigest(digest)}finally{archive.close()}}
Object.assign(window,{runSourceAssembly:run,recoverSourceAssembly:recover})
