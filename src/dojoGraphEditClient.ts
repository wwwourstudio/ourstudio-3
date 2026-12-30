import {copyScope} from './localCopyEdit'
import {verifyDojoGraphResult,verifyDojoGraphRenderer,type GraphEditPlan,type GraphEditResult,type GraphEditExecution} from './dojoGraphEdit'
import {planLocalMatrixGraph,withLocalMatrixLease} from './localMatrixPolicy'
import {runDisposableNeoWorker} from './neoWorkerPool'
import type {Site} from './builderData'
export async function runDojoGraphEdit(site:Site,plan:GraphEditPlan,projectId:string,revision:number,owner:string|null,signal?:AbortSignal){
 const scope=await copyScope(site,projectId,revision,owner),action={scope,site,plan}
 const graph=planLocalMatrixGraph([{id:'scope',deps:[]},{id:'typed-leaf',deps:['scope']},{id:'neo',deps:['typed-leaf']},{id:'independent-renderer',deps:['neo']}],4,new TextEncoder().encode(JSON.stringify(action)).length)
 return withLocalMatrixLease(async()=>{
 const requestId=crypto.randomUUID(),r=await runDisposableNeoWorker<GraphEditResult>({createWorker:()=>new Worker(new URL('./dojoGraphEdit.worker.ts',import.meta.url),{type:'module',name:'Neo graph edit'}),requestId,payload:{requestId,action},deadlineMs:graph.deadlineMs,signal,errorMessage:'The local graph edit is blocked. Your draft is unchanged.',extractResult:data=>data.result as GraphEditResult|undefined})
 if(!await verifyDojoGraphResult(action,r)||!verifyDojoGraphRenderer(site,r.candidate,plan))throw Error('Dojo could not verify the exact rendered edit without changing unrelated elements. Your draft is unchanged.')
 const execution:GraphEditExecution={recipe:'ourstudio.dojo.graph-edit.v1',scope,plan,candidateDigest:r.candidateDigest,resultDigest:r.resultDigest,graphVerified:true,rendererChecked:true,learnedModel:false}
 return {site:r.candidate,execution}
 })
}
