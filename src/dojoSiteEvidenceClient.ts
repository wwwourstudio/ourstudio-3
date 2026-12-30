import {runDisposableNeoWorker} from './neoWorkerPool'
import {withLocalMatrixLease} from './localMatrixPolicy'
import {verifySiteEvidence,type SiteEvidenceSnapshot,type SiteEvidenceResult} from './dojoEvidenceQuestion'
export async function runDojoSiteEvidence(question:string,snapshot:SiteEvidenceSnapshot,selection:string[],signal?:AbortSignal){
 return withLocalMatrixLease(async()=>{
 const requestId=crypto.randomUUID()
 const result=await runDisposableNeoWorker<unknown>({createWorker:()=>new Worker(new URL('./dojoSiteEvidence.worker.ts',import.meta.url),{type:'module',name:'Neo local graph evidence'}),requestId,payload:{requestId,question,snapshot,selection},deadlineMs:8000,signal,errorMessage:'Dependency neo.site-graph.lookup unavailable.',extractResult:x=>x.result})
 if(!verifySiteEvidence(question,snapshot,selection,result))throw Error('Dependency neo.site-graph.verification failed.')
 return result as SiteEvidenceResult
 })
}
