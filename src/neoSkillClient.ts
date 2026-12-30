import {runParallelNeoPool,runDisposableNeoWorker} from './neoWorkerPool'
import {withLocalMatrixLease} from './localMatrixPolicy'
import {planSkillGraph,retainSkillReceipt,type SkillRequest} from './neoSkillRegistry'
import {verifySkillResult} from './neoSkillVerifier'
/** Actual disposable Neo browser workers, each gets only its numeric leaf. Dojo verifies
 * independently, collapses typed outputs and retains the pinned result receipt. */
export async function runDojoSkillGraph(requests:readonly SkillRequest[],scopeDigest:string,signal?:AbortSignal){
 if(!/^[a-f0-9]{64}$/.test(scopeDigest))throw Error('Current site scope digest required.')
 const graph=planSkillGraph(requests)
 const inputs=requests.map(request=>({instanceId:crypto.randomUUID(),input:structuredClone(request)}))
 return withLocalMatrixLease(async()=>{
  const batch=await runParallelNeoPool(inputs,{signal,deadlineMs:15000,runInstance:async(item,{signal})=>{
   const result=await runDisposableNeoWorker<unknown>({createWorker:()=>new Worker(new URL('./neoSkill.worker.ts',import.meta.url),{type:'module',name:'Neo original skill'}),requestId:item.instanceId,payload:{requestId:item.instanceId,request:item.input},deadlineMs:8000,signal,errorMessage:'Skill execution did not complete.',extractResult:x=>x.result})
   if(!verifySkillResult(item.input,result))throw Error('Independent skill verification failed.')
   return {result,receipt:await retainSkillReceipt(scopeDigest,item.instanceId,item.input,result)}
  }})
  return {graph,...batch,siteChanged:false as const}
 })
}
import {validPublicRepo,verifyDiscoveryNote,type SkillDiscoveryNote} from './neoSkillDiscovery'
export async function discoverDojoSkill(repository:string,signal?:AbortSignal){
 if(!validPublicRepo(repository))throw Error('Enter one public GitHub owner/repository.')
 return withLocalMatrixLease(async()=>{
  const requestId=crypto.randomUUID()
  const result=await runDisposableNeoWorker<SkillDiscoveryNote>({createWorker:()=>new Worker(new URL('./neoSkillDiscovery.worker.ts',import.meta.url),{type:'module',name:'Neo skill reference scout'}),requestId,payload:{requestId,repository},deadlineMs:15000,signal,errorMessage:'Public repository unavailable.',extractResult:x=>x.result as SkillDiscoveryNote|undefined})
  if(!verifyDiscoveryNote(repository,result))throw Error('Dojo rejected mismatched repository metadata.')
  return result
 })
}
