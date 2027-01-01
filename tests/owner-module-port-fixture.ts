import {EMPTY_MATRIX_DRAFT} from '../src/matrixGraphDraft'
import {openOwnerModuleCreationArchive} from '../src/ownerModuleCreationArchive'
import {runGraphAtomicModuleCandidate} from '../src/runGraphAtomicModuleCandidate'
import {parseGraphOperationRequest} from '../src/graphOperationCatalog'
import {assertGraphBoundCandidateCurrent} from '../src/graphExecutionAdmission'
import type {SourceModuleGraph} from '../src/sourceModuleGraph'
const owner='fixture-standalone-module-owner',current=()=>true,signal=new AbortController().signal
async function prepare(input:{graph:SourceModuleGraph;path:string;blob:string;source:string}){
 const {graph,path,blob,source}=input,starts:string[]=[],archive=await openOwnerModuleCreationArchive(owner,current)
 const sourcePorts={snapshot:async()=>({revision:graph.revision,tree:graph.tree,files:[{path,blob}]}),file:async()=>({schema:'ourstudio.protected-source-file.v1' as const,revision:graph.revision,tree:graph.tree,path,blob,text:source})}
 try{const intent={goal:{schema:'ourstudio.component-model-goal.v1',name:'StandaloneModulePortProof',heading:'Standalone module qualification',rows:[{kind:'text',id:'title',field:'name',label:'Name',fallback:'Unknown'},{kind:'state',id:'ready',field:'ready',label:'Status',whenTrue:'Ready',whenFalse:'Pending'}]},importerId:'source-region:'+path+':0'},request=parseGraphOperationRequest('I confirm this component view model: '+JSON.stringify(intent))
 if(request?.kind!=='graph-operation-run')throw Error('Exact typed intent unavailable.')
 const artifact=await runGraphAtomicModuleCandidate(request,{owner,graph,readDraft:async()=>EMPTY_MATRIX_DRAFT,archive,current,signal,sourcePorts,onDispatch:(id,role)=>starts.push(role+':'+id)})
 await assertGraphBoundCandidateCurrent(artifact,{owner,draft:EMPTY_MATRIX_DRAFT,graph});const readback=await archive.read(artifact.candidateDigest);if(readback?.binding?.receiptDigest!==artifact.binding?.receiptDigest)throw Error('Encrypted worker proof missing.')
 return {artifact,starts}
 }finally{archive.close()}
}
Object.assign(window,{prepareStandaloneModule:prepare})
