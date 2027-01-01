import {original} from '../src/builderData'
import {readBrowserSourceSnapshot,readBrowserSourceFile} from '../src/browserSystemSource'
import {EMPTY_MATRIX_DRAFT,type MatrixDraft} from '../src/matrixGraphDraft'
import type {SourceModuleGraph} from '../src/sourceModuleGraph'
import {SOURCE_LEAF_OPERATION_DESCRIPTOR, type SourceLeafOperationIntent} from '../src/sourceLeafOperationDescriptor'
import {runGraphBoundSourceLeafOperation,assertSourceLeafGraphBoundCandidateCurrent} from '../src/runGraphBoundSourceLeafOperation'
import {verifySourceLeafGraphBinding} from '../src/sourceLeafGraphOperationReceipt'
import {openOwnerDojoTranscript} from '../src/ownerDojoTranscript'
import {admitGraphExecutionClosure} from '../src/graphExecutionAdmission'
import type {SourceLeafEvent} from '../src/runDojoSourceLeafPlan'

const owner='fixture-owner',signal=new AbortController().signal
const valid=()=>true
const deny=async(fn:()=>Promise<unknown>)=>{try{await fn();return false}catch{return true}}
async function run(input:{graph:SourceModuleGraph;intent:SourceLeafOperationIntent;source:string;blob:string;path:string}){
 const {graph,intent,source,blob,path}=input,events:SourceLeafEvent[]=[],reads:string[]=[]
 const bytes=new TextEncoder().encode(source);let binary='';for(const c of bytes)binary+=String.fromCharCode(c)
 const canonical='https://api.github.com/repos/wwwourstudio/ourstudio-3'
 let drift=false
 const fetcher:typeof fetch=async(raw,init)=>{
  const u=new URL(typeof raw==='string'?raw:raw instanceof URL?raw.href:raw.url)
  if(!u.href.startsWith(canonical)||init?.method&&init.method!=='GET')throw Error('Unexpected source port request.')
  reads.push(u.pathname)
  const p=u.pathname.replace('/repos/wwwourstudio/ourstudio-3','')
  const revision=drift?'f'.repeat(40):graph.revision
  let body:unknown
  if(p==='/git/ref/heads/main')body={ref:'refs/heads/main',object:{type:'commit',sha:revision}}
  else if(p==='/git/commits/'+revision)body={sha:revision,tree:{sha:graph.tree}}
  else if(p==='/git/trees/'+graph.tree)body={sha:graph.tree,truncated:false,tree:[{path,mode:'100644',type:'blob',sha:blob,size:bytes.length}]}
  else if(p==='/git/blobs/'+blob)body={sha:blob,encoding:'base64',size:bytes.length,content:btoa(binary)}
  else throw Error('Unexpected source port path '+p)
  return new Response(JSON.stringify(body),{status:200,headers:{'content-type':'application/json'}})
 }
 const ports={snapshot:(s:AbortSignal)=>readBrowserSourceSnapshot(s,fetcher),file:(snap:Awaited<ReturnType<typeof readBrowserSourceSnapshot>>,p:string,s:AbortSignal)=>readBrowserSourceFile(snap,p,s,fetcher)}
 const archive=await openOwnerDojoTranscript(owner,valid)
 const ctx={owner,site:original,graph,readDraft:async()=>EMPTY_MATRIX_DRAFT,archive,current:valid,signal,admit:admitGraphExecutionClosure,sourcePorts:ports,onEvent:(e:SourceLeafEvent)=>events.push(e)}
 try{
  const request={leaf:SOURCE_LEAF_OPERATION_DESCRIPTOR.leaf,input:intent}
  const invalid=await deny(()=>runGraphBoundSourceLeafOperation({...request,input:{...intent,edits:[...intent.edits,...intent.edits]}},ctx))
  const wrong=await deny(()=>runGraphBoundSourceLeafOperation({...request,leaf:'design-26'},ctx))
  const staleReviewed=await deny(()=>runGraphBoundSourceLeafOperation(request,{...ctx,expectedMatrixRevision:99}))
  const staleGraph=await deny(()=>runGraphBoundSourceLeafOperation(request,{...ctx,readDraft:async()=>({...EMPTY_MATRIX_DRAFT,overrides:[{id:request.leaf,label:'Altered scope',purpose:'Altered',inputs:[],outputs:[],checks:[]}]})}))
  drift=true;const staleSource=await deny(()=>runGraphBoundSourceLeafOperation(request,ctx));drift=false
  const preDispatch=events.length
  const record=await runGraphBoundSourceLeafOperation(request,ctx)
  const tampered=structuredClone(record);tampered.binding!.worker.receipt.note.code+='// altered'
  const forgedRejected=!await verifySourceLeafGraphBinding(owner,tampered,tampered.binding)
  const stale=await deny(()=>assertSourceLeafGraphBoundCandidateCurrent(record,{...ctx,readDraft:async()=>({...EMPTY_MATRIX_DRAFT,revision:1} as MatrixDraft)}))
  // Existing compiler/save lane may retain the exact binding; cannot strip evidence.
  await archive.saveCandidate({candidate:record.candidate,before:record.before})
  const preserved=await archive.loadCandidateByDigest(record.binding!.candidateDigest)
  const other=await openOwnerDojoTranscript('fixture-other',valid)
  let ownerIsolated=false;try{ownerIsolated=await other.loadCandidateByDigest(record.binding!.candidateDigest)===null}finally{other.close()}
  return {record,events,reads,invalid,wrong,staleReviewed,staleGraph,staleSource,preDispatch,forgedRejected,stale,preserved,ownerIsolated}
 }finally{archive.close()}
}
async function recover(digest:string){const a=await openOwnerDojoTranscript(owner,valid);try{return await a.loadCandidateByDigest(digest)}finally{a.close()}}
Object.assign(window,{runSourceLeafOperation:run,recoverSourceLeafOperation:recover})
async function runGraphHandoff(input:{graph:SourceModuleGraph;source:string;blob:string;path:string;receipt:import('../src/dojoSourceLeafPlan').LeafCompileReceipt}){
 const {graph,source,blob,path,receipt}=input,archive=await openOwnerDojoTranscript(owner,valid)
 const {reviewGraphSourceHandoff,confirmGraphSourceHandoff}=await import('../src/graphBoundSourceHandoff')
 try{
  const record=await archive.loadCandidateByDigest(receipt.candidateDigest);if(!record)throw Error('Missing graph-bound candidate')
  await archive.saveCandidate({...record,receipt})
  const sourcePorts={snapshot:async()=>({revision:graph.revision,tree:graph.tree,files:[{path,blob}]} as Awaited<ReturnType<typeof readBrowserSourceSnapshot>>),file:async()=>({schema:'ourstudio.protected-source-file.v1' as const,revision:graph.revision,tree:graph.tree,path,blob,text:source})}
  const ctx={owner,site:original,graph,readDraft:async()=>EMPTY_MATRIX_DRAFT,archive,current:valid,signal,admit:admitGraphExecutionClosure,sourcePorts}
  const review=await reviewGraphSourceHandoff(receipt.candidateDigest,ctx)
  const dispatch=(r:typeof review)=>(window as unknown as {fixtureDispatch:(r:typeof review)=>Promise<import('../src/server/githubOwnerCi').OwnerCiRun|null>}).fixtureDispatch(r)
  const forged=await deny(()=>confirmGraphSourceHandoff({...review,afterFileDigest:'a'.repeat(64)},ctx,dispatch))
  const stale=await deny(()=>confirmGraphSourceHandoff(review,{...ctx,readDraft:async()=>({...EMPTY_MATRIX_DRAFT,revision:1})},dispatch))
  const run=await confirmGraphSourceHandoff(review,ctx,dispatch)
  return {review,run,forged,stale}
 }finally{archive.close()}
}
Object.assign(window,{runGraphHandoff})
