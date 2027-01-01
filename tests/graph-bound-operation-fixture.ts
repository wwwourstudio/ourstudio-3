import {runCandidateDagKernel} from '../src/graphOperationDagKernel'
import {runDisposableNeoWorker} from '../src/neoWorkerPool'
import {digestSource} from '../src/browserSystemSource'
import type {NeoDagPlan} from '../src/neoDependencyDag'
import {createElement} from 'react'
import {createRoot} from 'react-dom/client'
import {MatrixComponentDetails} from '../src/components/MatrixNavigation'
import {buildMatrixGraph,matrixPlanLabel} from '../src/matrixGraph'
import {sourceProjectCompileResult} from '../src/sourceProjectGraph'
import {readGraphOperationProjection} from '../src/graphOperationProjection'
import type {NewModuleCompileReceipt} from '../src/sourceModuleCreation'
import {assertGraphBoundCandidateCurrent} from '../src/graphExecutionAdmission'
import {coordinateGraphBoundCandidates,runGraphBoundOperation} from '../src/runGraphBoundOperation'
import {openOwnerModuleCreationArchive} from '../src/ownerModuleCreationArchive'
import {gitSourceBlob} from '../src/browserSystemSource'
import {EMPTY_MATRIX_DRAFT} from '../src/matrixGraphDraft'
import {parseGraphOperationRequest} from '../src/graphOperationCatalog'
import type {SourceModuleGraph} from '../src/sourceModuleGraph'
import type {ComponentModelIntent} from '../src/componentModelSynthesis'
const owner='fixture-graph-bound-owner',output=document.querySelector('output')!
const prepare=async(input:{graph:SourceModuleGraph;intent:ComponentModelIntent;source:string})=>{
 const {graph,intent,source}=input,path='src/components/Existing.ts',blob=await gitSourceBlob(source),starts:{id:string;role:string}[]=[],signal=new AbortController().signal
 const ports={snapshot:async()=>({revision:graph.revision,tree:graph.tree,files:[{path,blob}]}),file:async()=>({schema:'ourstudio.protected-source-file.v1' as const,revision:graph.revision,tree:graph.tree,path,blob,text:source})}
 const archive=await openOwnerModuleCreationArchive(owner,()=>true),request=parseGraphOperationRequest('I confirm this component view model: '+JSON.stringify(intent))!
 if(request.kind!=='graph-operation-run')throw Error('Exact command failed.')
 try{
 const scope={owner,graph,readDraft:async()=>EMPTY_MATRIX_DRAFT,archive,current:()=>true,signal,onDispatch:(id:string,role:'synthesis'|'artifact')=>starts.push({id,role}),sourcePorts:ports}
 let unavailable=false;try{await runGraphBoundOperation({...request,leaf:'design-27'},scope)}catch{unavailable=true}if(!unavailable||starts.length)throw Error('Unsupported graph operation dispatched.')
 let staleDenied=false,reads=0;try{await runGraphBoundOperation(request,{...scope,readDraft:async()=>({...EMPTY_MATRIX_DRAFT,revision:reads++===0?0:1})})}catch{staleDenied=true}if(!staleDenied||starts.length)throw Error('Stale graph operation dispatched.')
 const coordinated=await coordinateGraphBoundCandidates(request.leaf,new Map([[request.leaf,request.input]]),scope),artifact=coordinated.candidate;if(!artifact?.binding||starts.length!==3||!coordinated.report.complete||!coordinated.rollup||coordinated.report.workerStarts!==1||coordinated.compileRequest?.digest!==artifact.candidateDigest)throw Error('Actual graph-coordinated binding not verified.')
 await assertGraphBoundCandidateCurrent(artifact,{owner,draft:EMPTY_MATRIX_DRAFT,graph});let staleCompile=false,forgedCompile=false;try{await assertGraphBoundCandidateCurrent(artifact,{owner,draft:{...EMPTY_MATRIX_DRAFT,revision:1},graph})}catch{staleCompile=true}try{await assertGraphBoundCandidateCurrent({...artifact,binding:{...artifact.binding,receiptDigest:'0'.repeat(64)}},{owner,draft:EMPTY_MATRIX_DRAFT,graph})}catch{forgedCompile=true}if(!staleCompile||!forgedCompile)throw Error('Graph executable qualification accepted stale or forged evidence.')
 let forgedRejected=false;try{await archive.save({...artifact,binding:{...artifact.binding,ancestorIds:['site-root','design-26']}})}catch{forgedRejected=true}if(!forgedRejected)throw Error('Forged ancestry admitted.')
 const other=await openOwnerModuleCreationArchive('unrelated-owner',()=>true);try{if(await other.read(artifact.candidateDigest))throw Error('Cross-owner receipt read allowed.')}finally{other.close()}
 const history=await openOwnerModuleCreationArchive(owner,()=>true,true);try{const h=await history.history();if(h.records.find(r=>r.digest===artifact.candidateDigest)?.graphOperation?.receiptDigest!==artifact.binding.receiptDigest)throw Error('Read-only history lost scoped binding metadata.');let denied=false;try{await history.save(artifact)}catch{denied=true}if(!denied)throw Error('Read-only history allowed write.')}finally{history.close()}
 sessionStorage.setItem('bound-operation-digest',artifact.candidateDigest);output.textContent='Verified graph operation candidate; not compiled or published.';return {artifact,starts,natural:parseGraphOperationRequest('I want to build a release summary card'),unavailable,staleDenied,forgedRejected,staleCompile,forgedCompile,dagRollup:coordinated.rollup,dagReport:coordinated.report,compileRequest:coordinated.compileRequest}
 }finally{archive.close()}
}
const recover=async()=>{const archive=await openOwnerModuleCreationArchive(owner,()=>true);try{return await archive.read(sessionStorage.getItem('bound-operation-digest')??'')}finally{archive.close()}}
const project=async(input:{graph:SourceModuleGraph;receipt?:NewModuleCompileReceipt;digest?:string;staleMatrix?:boolean;otherOwner?:boolean})=>{if(input.receipt){const a=await openOwnerModuleCreationArchive(owner,()=>true);try{const r=await a.read(input.digest??'');if(!r)throw Error('Exact candidate unavailable.');await a.save({...r,receipt:input.receipt})}finally{a.close()}}return readGraphOperationProjection({owner:input.otherOwner?'unrelated-owner':owner,draft:{...EMPTY_MATRIX_DRAFT,revision:input.staleMatrix?1:0},graph:input.graph,current:()=>true}).catch(()=>[])}
let rendered:ReturnType<typeof createRoot>|undefined
const renderEvidence=async(graph:SourceModuleGraph)=>{const evidence=await project({graph});if(evidence.length!==1)throw Error('Expected exact evidence card.');const compiled=sourceProjectCompileResult(buildMatrixGraph({rendered:[],modules:null,agents:[],tasks:null,conversation:null,candidates:evidence},EMPTY_MATRIX_DRAFT));if(matrixPlanLabel(compiled.nodeMap['design-26'])!=='Planned'||compiled.parentMap[evidence[0].id]!=='design-335')throw Error('Canonical planned node or existing attachment changed.');let host=document.querySelector('#evidence-ui');if(!host){host=document.createElement('div');host.id='evidence-ui';document.body.append(host)}rendered??=createRoot(host);rendered.render(createElement(MatrixComponentDetails,{node:compiled.nodeMap[evidence[0].id],lookup:compiled.nodeMap,onOpen:()=>{},onDetails:id=>{host!.setAttribute('data-opened-id',id)}}));return evidence[0].id}
const runSyntheticDependencyDag=async(fail:boolean)=>{ // Internal fixture only: not registered production graph operations.
 const scope={projectId:'system:ourstudio',baseVersion:2,ownerScope:'a'.repeat(64),pageId:'matrix:fixture',siteDigest:'b'.repeat(64),dojoInstanceId:'dojo-'+'c'.repeat(16),siteNeoInstanceId:'neo-'+'d'.repeat(16)}
 const plan:NeoDagPlan<string>={scope,nodes:[{id:'fixture-final',deps:['fixture-second'],recipe:'fixture.exact-byte.v1',input:'final'},{id:'fixture-first',deps:[],recipe:'fixture.exact-byte.v1',input:'first'},{id:'fixture-second',deps:['fixture-first'],recipe:'fixture.exact-byte.v1',input:'second'},{id:'fixture-unrelated',deps:[],recipe:'fixture.exact-byte.v1',input:'unrelated'}]}
 type N={id:string;code:string;beforeSha256:string;afterSha256:string};const observed:string[]=[],sha=(s:string)=>digestSource('SHA-256',new TextEncoder().encode(s))
 const result=await runCandidateDagKernel<string,N>('fixture-root',plan.nodes.map(n=>n.id),plan,{async run(a,c){const id=a.node.id,before=a.children.map(r=>r.note.code).join(''),replacement=before+a.node.input,beforeSha256=await sha(before);const note=await runDisposableNeoWorker<N>({createWorker:()=>new Worker(new URL('../src/dojoLeafAssignment.worker.ts',import.meta.url),{type:'module'}),requestId:c.executionId,payload:{requestId:c.executionId,id,before,replacement,beforeSha256},deadlineMs:c.deadlineMs,signal:c.signal,errorMessage:'Fixture worker failed',validateProgress:p=>JSON.stringify(p)===JSON.stringify({phase:'started',id}),onProgress:()=>{observed.push(id);c.observeWorkerStart()},extractResult:d=>d.result as N|undefined});return {status:'verified',note}},async verify(a,r){if(r.status!=='verified'||fail&&a.node.id==='fixture-first')return false;const before=a.children.map(c=>c.note.code).join('');return r.note.id===a.node.id&&r.note.code===before+a.node.input&&r.note.beforeSha256===await sha(before)&&r.note.afterSha256===await sha(r.note.code)}},{isCurrent:()=>true})
 return {...result,observed}
}
Object.assign(window,{prepareTypedComponentModel:prepare,recoverTypedComponentModel:recover,projectBoundOperation:project,renderEvidence,runSyntheticDependencyDag})
