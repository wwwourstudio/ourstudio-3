import {validResearchIntent,verifyResearchReceipt,type ResearchIntent,type ResearchReceipt} from './neoResearch'
import {planLocalMatrixGraph,withLocalMatrixLease} from './localMatrixPolicy'
import {runDisposableNeoWorker} from './neoWorkerPool'
/** Dojo queries Neo with an explicit public search phrase. No site payload. */
export async function runDojoResearch(intent:ResearchIntent,signal?:AbortSignal){
 if(!validResearchIntent(intent))throw Error('Enter a public research topic.')
 const nodes=[{id:'scope',deps:[] as string[]},...intent.providers.map(id=>({id,deps:['scope']})),{id:'source-notes',deps:[...intent.providers]},{id:'independent-check',deps:['source-notes']}]
 const allocation=planLocalMatrixGraph(nodes,8,new TextEncoder().encode(JSON.stringify(intent)).length)
 return withLocalMatrixLease(async()=>{const requestId=crypto.randomUUID();const result=await runDisposableNeoWorker<ResearchReceipt>({createWorker:()=>new Worker(new URL('./neoResearch.worker.ts',import.meta.url),{type:'module',name:'Neo public research'}),requestId,payload:{requestId,intent},deadlineMs:allocation.deadlineMs,signal,errorMessage:'Online research could not complete. Your draft is unchanged.',extractResult:data=>data.result as ResearchReceipt|undefined});if(!verifyResearchReceipt(intent,result))throw Error('Dojo could not validate the returned source records.');return result})
}
