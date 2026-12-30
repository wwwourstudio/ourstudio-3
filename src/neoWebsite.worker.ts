import {proposeLocalName} from './localNameEdit'
import {proposeLocalStyle} from './localStyleEdit'
import {proposeLocalCopy} from './localCopyEdit'
import {composeInitialPreviewPair} from './initialPreviewGraph'
// One job and one private reply channel per worker. There is no fetch,
// provider, shell, general chat or user-script execution interface.
import {compileLocalMultiPageGraph,repairLocalMultiPageGraphLeaf} from './graphSiteCompiler'
import type {LocalJob} from './localCompute'

self.onmessage = async (event:MessageEvent<LocalJob>)=>{
  const {requestId,action}=event.data
  const port=event.ports[0]
  if(!port)return
  try {
    if(action.op==='preview'){
      if(!/^proj-[a-z0-9-]{4,80}$/.test(action.projectId)||!Number.isSafeInteger(action.baseVersion)||action.baseVersion<0)throw Error('Invalid preview scope')
      const result=composeInitialPreviewPair(action.prompt)
      if(!result)throw Error('Unsupported preview request')
      port.postMessage({requestId,result});return
    }
    if(action.op==='name'){port.postMessage({requestId,result:await proposeLocalName(action)});return}
    if(action.op==='style'){port.postMessage({requestId,result:await proposeLocalStyle(action)});return}
    if(action.op==='copy'){port.postMessage({requestId,result:await proposeLocalCopy(action)});return}
    const {op,plan,approval,site,leaf,previous}=action
    const result=op==='build'
      ?await compileLocalMultiPageGraph(plan,approval,undefined,progress=>port.postMessage({requestId,progress}))
      :await repairLocalMultiPageGraphLeaf(site,plan,approval,leaf,previous)
    port.postMessage({requestId,result})
  } catch {
    port.postMessage({requestId,blocked:true})
  } finally {port.close()}
}
