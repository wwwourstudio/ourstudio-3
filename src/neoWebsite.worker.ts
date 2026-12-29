// One job and one private reply channel per worker. There is no fetch,
// provider, shell, general chat or user-script execution interface.
import {compileApprovedGraph,repairApprovedGraphLeaf} from './graphSiteCompiler'
import type {LocalJob} from './localCompute'

self.onmessage = async (event:MessageEvent<LocalJob>)=>{
  const {requestId,action}=event.data
  const port=event.ports[0]
  if(!port)return
  try {
    const {op,plan,approval,site,leaf,previous}=action
    const result=op==='build'
      ?await compileApprovedGraph(plan,approval,undefined,progress=>port.postMessage({requestId,progress}))
      :await repairApprovedGraphLeaf(site,plan,approval,leaf,previous)
    port.postMessage({requestId,result})
  } catch {
    port.postMessage({requestId,blocked:true})
  } finally {port.close()}
}
