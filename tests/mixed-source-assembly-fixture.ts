import {original} from '../src/builderData'
import {EMPTY_MATRIX_DRAFT} from '../src/matrixGraphDraft'
import {runGraphAtomicModuleCandidate} from '../src/runGraphAtomicModuleCandidate'
import {runGraphBoundSourceLeafOperation} from '../src/runGraphBoundSourceLeafOperation'
import {parseGraphOperationRequest} from '../src/graphOperationCatalog'
import {admitGraphExecutionClosure} from '../src/graphExecutionAdmission'
import {SOURCE_LEAF_OPERATION_TARGET,SOURCE_LEAF_OPERATION_INPUT} from '../src/sourceLeafOperationDescriptor'
import {reviewMixedSourceAssembly} from '../src/mixedSourceAssembly'
import {openOwnerModuleCreationArchive} from '../src/ownerModuleCreationArchive'
import {openOwnerDojoTranscript} from '../src/ownerDojoTranscript'
import type {SourceModuleGraph} from '../src/sourceModuleGraph'
const owner='fixture-mixed-assembly-owner',current=()=>true,signal=new AbortController().signal
async function run(input:{graph:SourceModuleGraph;files:{path:string;blob:string;text:string}[];sourceId:string;replacement:string;importerId:string}){
 const {graph,files}=input,sourcePorts={snapshot:async()=>({revision:graph.revision,tree:graph.tree,files:files.map(({path,blob})=>({path,blob}))}),file:async(s:{revision:string;tree:string},path:string)=>{const f=files.find(f=>f.path===path);if(!f)throw Error('Unknown path');return {schema:'ourstudio.protected-source-file.v1' as const,revision:s.revision,tree:s.tree,...f}}}
 const moduleArchive=await openOwnerModuleCreationArchive(owner,current),sourceArchive=await openOwnerDojoTranscript(owner,current),starts:string[]=[]
 const scope={owner,site:original,graph,readDraft:async()=>EMPTY_MATRIX_DRAFT,current,signal,sourcePorts}
 try{
  const intent={goal:{schema:'ourstudio.component-model-goal.v1',name:'MixedCompileFixtureModel',heading:'Mixed candidate summary',rows:[{kind:'text',id:'title',field:'name',label:'Change',fallback:'Untitled'},{kind:'count',id:'issues',field:'issues',label:'Issues',fallback:'Unknown'}]},importerId:input.importerId},request=parseGraphOperationRequest('I confirm this component view model: '+JSON.stringify(intent))
  if(request?.kind!=='graph-operation-run')throw Error('Exact component command unavailable')
  const module=await runGraphAtomicModuleCandidate(request,{...scope,archive:moduleArchive,onDispatch:(id,role)=>starts.push(role+':'+id)})
  const source=await runGraphBoundSourceLeafOperation({leaf:SOURCE_LEAF_OPERATION_TARGET,input:{schema:SOURCE_LEAF_OPERATION_INPUT,edits:[{id:input.sourceId,code:input.replacement}]}},{...scope,archive:sourceArchive,admit:admitGraphExecutionClosure,onEvent:e=>{if(e.state==='running')starts.push('replacement')}})
  const raw={schema:'ourstudio.mixed-source-assembly-input.v1' as const,module,source},review=await reviewMixedSourceAssembly(raw,scope)
  let wrongOwner=false,stale=false,forged=false;try{await reviewMixedSourceAssembly(raw,{...scope,owner:'wrong'})}catch{wrongOwner=true};try{await reviewMixedSourceAssembly(raw,{...scope,readDraft:async()=>({...EMPTY_MATRIX_DRAFT,revision:1})})}catch{stale=true};try{await reviewMixedSourceAssembly({...raw,source:{...source,binding:{...source.binding!,receiptDigest:'0'.repeat(64)}}},scope)}catch{forged=true}
  return {review,starts,wrongOwner,stale,forged}
 }finally{moduleArchive.close();sourceArchive.close()}
}
Object.assign(window,{prepareMixedSource:run})

import {createElement} from 'react'
import {createRoot} from 'react-dom/client'
import {MixedSourceReviewCard} from '../src/components/MixedSourceReviewCard'
import {isMixedSourceRequest} from '../src/mixedSourceIntent'
import type {MixedSourceAssembly,MixedSourceCompileReceipt} from '../src/mixedSourceAssembly'
function showMixedReview(review:MixedSourceAssembly){const host=document.createElement('div');document.body.append(host);const sourceDigest=review.input.source.binding!.candidateDigest,moduleDigest=review.input.module.candidateDigest;createRoot(host).render(createElement(MixedSourceReviewCard,{current:()=>true,active:true,busy:false,audited:true,onAudit:()=>{},onCancel:()=>{},load:async()=>({source:[{digest:sourceDigest,path:review.input.source.candidate.edits[0].path}],module:[{digest:moduleDigest,path:review.created.path}]}),prepare:async(a,b)=>{if(a!==sourceDigest||b!==moduleDigest)throw Error('Wrong fixture choices');return review},compile:async(a,b,r)=>{if(a!==sourceDigest||b!==moduleDigest||r.digest!==review.digest)throw Error('Wrong reviewed digest');return (window as unknown as {compileMixedNative:(r:MixedSourceAssembly)=>Promise<MixedSourceCompileReceipt>}).compileMixedNative(r)}}));return isMixedSourceRequest('Combine the new module and existing source replacement')}
Object.assign(window,{showMixedReview})
