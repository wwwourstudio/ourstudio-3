import {createElement} from 'react'
import {createRoot} from 'react-dom/client'
import {MatrixComponentDetails} from '../src/components/MatrixNavigation'
import {buildMatrixGraph,matrixPlanLabel} from '../src/matrixGraph'
import {sourceProjectCompileResult} from '../src/sourceProjectGraph'
import {readGraphOperationProjection} from '../src/graphOperationProjection'
import type {NewModuleCompileReceipt} from '../src/sourceModuleCreation'
import {assertGraphBoundCandidateCurrent} from '../src/graphExecutionAdmission'
import {runGraphBoundOperation} from '../src/runGraphBoundOperation'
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
 const artifact=await runGraphBoundOperation(request,scope);if(!artifact.binding||starts.length!==3)throw Error('Binding not verified.')
 await assertGraphBoundCandidateCurrent(artifact,{owner,draft:EMPTY_MATRIX_DRAFT,graph});let staleCompile=false,forgedCompile=false;try{await assertGraphBoundCandidateCurrent(artifact,{owner,draft:{...EMPTY_MATRIX_DRAFT,revision:1},graph})}catch{staleCompile=true}try{await assertGraphBoundCandidateCurrent({...artifact,binding:{...artifact.binding,receiptDigest:'0'.repeat(64)}},{owner,draft:EMPTY_MATRIX_DRAFT,graph})}catch{forgedCompile=true}if(!staleCompile||!forgedCompile)throw Error('Graph executable qualification accepted stale or forged evidence.')
 let forgedRejected=false;try{await archive.save({...artifact,binding:{...artifact.binding,ancestorIds:['site-root','design-26']}})}catch{forgedRejected=true}if(!forgedRejected)throw Error('Forged ancestry admitted.')
 const other=await openOwnerModuleCreationArchive('unrelated-owner',()=>true);try{if(await other.read(artifact.candidateDigest))throw Error('Cross-owner receipt read allowed.')}finally{other.close()}
 const history=await openOwnerModuleCreationArchive(owner,()=>true,true);try{const h=await history.history();if(h.records.find(r=>r.digest===artifact.candidateDigest)?.graphOperation?.receiptDigest!==artifact.binding.receiptDigest)throw Error('Read-only history lost scoped binding metadata.');let denied=false;try{await history.save(artifact)}catch{denied=true}if(!denied)throw Error('Read-only history allowed write.')}finally{history.close()}
 sessionStorage.setItem('bound-operation-digest',artifact.candidateDigest);output.textContent='Verified graph operation candidate; not compiled or published.';return {artifact,starts,natural:parseGraphOperationRequest('I want to build a release summary card'),unavailable,staleDenied,forgedRejected,staleCompile,forgedCompile}
 }finally{archive.close()}
}
const recover=async()=>{const archive=await openOwnerModuleCreationArchive(owner,()=>true);try{return await archive.read(sessionStorage.getItem('bound-operation-digest')??'')}finally{archive.close()}}
const project=async(input:{graph:SourceModuleGraph;receipt?:NewModuleCompileReceipt;digest?:string;staleMatrix?:boolean;otherOwner?:boolean})=>{if(input.receipt){const a=await openOwnerModuleCreationArchive(owner,()=>true);try{const r=await a.read(input.digest??'');if(!r)throw Error('Exact candidate unavailable.');await a.save({...r,receipt:input.receipt})}finally{a.close()}}return readGraphOperationProjection({owner:input.otherOwner?'unrelated-owner':owner,draft:{...EMPTY_MATRIX_DRAFT,revision:input.staleMatrix?1:0},graph:input.graph,current:()=>true}).catch(()=>[])}
let rendered:ReturnType<typeof createRoot>|undefined
const renderEvidence=async(graph:SourceModuleGraph)=>{const evidence=await project({graph});if(evidence.length!==1)throw Error('Expected exact evidence card.');const compiled=sourceProjectCompileResult(buildMatrixGraph({rendered:[],modules:null,agents:[],tasks:null,conversation:null,candidates:evidence},EMPTY_MATRIX_DRAFT));if(matrixPlanLabel(compiled.nodeMap['design-26'])!=='Planned'||compiled.parentMap[evidence[0].id]!=='design-335')throw Error('Canonical planned node or existing attachment changed.');let host=document.querySelector('#evidence-ui');if(!host){host=document.createElement('div');host.id='evidence-ui';document.body.append(host)}rendered??=createRoot(host);rendered.render(createElement(MatrixComponentDetails,{node:compiled.nodeMap[evidence[0].id],lookup:compiled.nodeMap,onOpen:()=>{},onDetails:id=>{host!.setAttribute('data-opened-id',id)}}));return evidence[0].id}
Object.assign(window,{prepareTypedComponentModel:prepare,recoverTypedComponentModel:recover,projectBoundOperation:project,renderEvidence})
