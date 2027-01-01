import {copyScope} from './localCopyEdit'
import {applyDojoGraphEdit,verifyDojoGraphResult,verifyDojoGraphRenderer,type GraphEditPlan,type GraphEditResult,type GraphEditExecution} from './dojoGraphEdit'
import {runScopedLeafGraph} from './localCopyGraph'
import {planLocalMatrixGraph,withLocalMatrixLease} from './localMatrixPolicy'
import {runDisposableNeoWorker} from './neoWorkerPool'
import type {Site} from './builderData'
const dispatchGraphEdit=(action:import('./dojoGraphEdit').GraphEditAction,requestId:string,deadlineMs:number,signal?:AbortSignal,onDispatch?:(id:string)=>void)=>runDisposableNeoWorker<GraphEditResult>({
 createWorker:()=>{const worker=new Worker(new URL('./dojoGraphEdit.worker.ts',import.meta.url),{type:'module',name:'Neo graph edit'});try{onDispatch?.(requestId)}catch{};return worker},
 requestId,payload:{requestId,action},deadlineMs,signal,errorMessage:'The local graph edit is blocked. Your draft is unchanged.',extractResult:data=>data.result as GraphEditResult|undefined
})
export async function runDojoGraphEdit(site:Site,plan:GraphEditPlan,projectId:string,revision:number,owner:string|null,signal?:AbortSignal){
 const scope=await copyScope(site,projectId,revision,owner),action={scope,site,plan}
 const graph=planLocalMatrixGraph([{id:'scope',deps:[]},{id:'typed-leaf',deps:['scope']},{id:'neo',deps:['typed-leaf']},{id:'independent-renderer',deps:['neo']}],4,new TextEncoder().encode(JSON.stringify(action)).length)
 return withLocalMatrixLease(async()=>{
 const requestId=crypto.randomUUID(),r=await dispatchGraphEdit(action,requestId,graph.deadlineMs,signal)
 if(!await verifyDojoGraphResult(action,r)||!verifyDojoGraphRenderer(site,r.candidate,plan))throw Error('Dojo could not verify the exact rendered edit without changing unrelated elements. Your draft is unchanged.')
 const execution:GraphEditExecution={recipe:'ourstudio.dojo.graph-edit.v1',scope,plan,candidateDigest:r.candidateDigest,resultDigest:r.resultDigest,graphVerified:true,rendererChecked:true,learnedModel:false}
 return {site:r.candidate,execution}
 })
}

export const STRUCTURE_GRAPH_RECIPE='ourstudio.dojo.bound-structure-graph.v1' as const
export const STRUCTURE_GRAPH_NODES=[{id:'scope',deps:[]},{id:'structure-plan',deps:['scope']},{id:'neo-structure',deps:['structure-plan']},{id:'independent-render-check',deps:['scope','structure-plan','neo-structure']}] as const
/** Use the real existing graph worker, with four explicit prerequisite receipts. */
export async function runBoundStructureEdit(site:Site,plan:Extract<GraphEditPlan,{kind:'structure'}>,projectId:string,revision:number,owner:string|null,signal:AbortSignal,onDispatch?:(id:string)=>void){
 const scope=await copyScope(site,projectId,revision,owner),action={scope,site,plan},allocation=planLocalMatrixGraph(STRUCTURE_GRAPH_NODES,4,new TextEncoder().encode(JSON.stringify(action)).length)
 return withLocalMatrixLease(async()=>{
  const requestId=crypto.randomUUID()
  const {result,evidence}=await runScopedLeafGraph(action,plan,owner,STRUCTURE_GRAPH_RECIPE,STRUCTURE_GRAPH_NODES,
   (a,expected)=>JSON.stringify(a.plan)===JSON.stringify(expected)&&verifyDojoGraphRenderer(a.site,applyDojoGraphEdit(a.site,expected),expected),
   ()=>dispatchGraphEdit(action,requestId,allocation.deadlineMs,signal,onDispatch),
   async(a,_e,r)=>await verifyDojoGraphResult(a,r)&&verifyDojoGraphRenderer(a.site,r.candidate,a.plan))
  return {result,evidence,requestId,policy:allocation.policy}
 })
}
