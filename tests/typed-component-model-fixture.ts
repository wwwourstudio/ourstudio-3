import {runNeoComponentModel} from '../src/runNeoComponentModel'
import {openOwnerModuleCreationArchive} from '../src/ownerModuleCreationArchive'
import {gitSourceBlob} from '../src/browserSystemSource'
import type {SourceModuleGraph} from '../src/sourceModuleGraph'
import type {ComponentModelIntent} from '../src/componentModelSynthesis'
const owner='fixture-component-model-owner',output=document.querySelector('output')!
const prepare=async(input:{graph:SourceModuleGraph;intent:ComponentModelIntent;source:string})=>{
 const {graph,intent,source}=input,path='src/components/Existing.ts',blob=await gitSourceBlob(source)
 const ports={snapshot:async()=>({revision:graph.revision,tree:graph.tree,files:[{path,blob}]}),file:async()=>({schema:'ourstudio.protected-source-file.v1' as const,revision:graph.revision,tree:graph.tree,path,blob,text:source})}
 const starts:{id:string;role:string}[]=[],signal=new AbortController().signal
 const artifact=await runNeoComponentModel(owner,graph,intent,()=>true,signal,(id,role)=>starts.push({id,role}),ports)
 const archive=await openOwnerModuleCreationArchive(owner,()=>true)
 try{
  await archive.save(artifact);const checked=await archive.read(artifact.candidateDigest)
  if(!checked?.synthesis||checked.synthesis.receiptDigest!==artifact.synthesis.receiptDigest)throw Error('Typed synthesis evidence not retained.')
  let forgedRejected=false;try{await archive.save({...artifact,synthesis:{...artifact.synthesis,contentDigest:'0'.repeat(64)}})}catch{forgedRejected=true}
  if(!forgedRejected)throw Error('Forged synthesis evidence admitted.')
  const other=await openOwnerModuleCreationArchive('unrelated-owner',()=>true);try{if(await other.read(artifact.candidateDigest))throw Error('Cross-owner synthesis read allowed.')}finally{other.close()}
  sessionStorage.setItem('typed-model-digest',artifact.candidateDigest)
  output.textContent='Verified source candidate; not compiled or published.';return {artifact,starts}
 }finally{archive.close()}
}
const recover=async()=>{const archive=await openOwnerModuleCreationArchive(owner,()=>true);try{return await archive.read(sessionStorage.getItem('typed-model-digest')??'')}finally{archive.close()}}
Object.assign(window,{prepareTypedComponentModel:prepare,recoverTypedComponentModel:recover})
