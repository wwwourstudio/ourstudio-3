import {composeOwnerBlog,verifyBoundBlogResult,type BoundBlogAction,type BoundBlogResult} from './localBoundBlog'
import {verifyBoundBlogRenderer} from './previewBoundBlog'
import {runScopedLeafGraph} from './localCopyGraph'
import type {BlogInstallParams} from './project-graph/site-blog-contract'
import {goalPassScope,verifyGoalPass,type GoalPass,type GoalPassResult} from './localGoalPass'
import type {Site} from './builderData'
import {planLocalMatrixGraph,withLocalMatrixLease} from './localMatrixPolicy'
import {runDisposableNeoWorker} from './neoWorkerPool'
function dispatchGoalWorker<T>(action:import('./localGoalPass').GoalPassAction|BoundBlogAction,requestId:string,deadlineMs:number,signal?:AbortSignal,onDispatch?:(id:string)=>void){
 return runDisposableNeoWorker<T>({createWorker:()=>{const worker=new Worker(new URL('./localGoalPass.worker.ts',import.meta.url),{type:'module',name:'Neo scoped goal pass'});try{onDispatch?.(requestId)}catch{};return worker},requestId,payload:{requestId,action},deadlineMs,signal,errorMessage:'Local Neo could not complete the verified goal. Your draft is unchanged.',extractResult:data=>data.result as T|undefined})
}
export async function runLocalGoalPass(site:Site,plan:GoalPass,projectId:string,version:number,owner:string|null){
 const scope=await goalPassScope(site,projectId,version,owner),action={scope,site,plan}
 const allocation=planLocalMatrixGraph([{id:'scope',deps:[]},{id:'signed-submap',deps:['scope']},{id:'neo-pass',deps:['signed-submap']},{id:'independent-check',deps:['neo-pass']}],4,new TextEncoder().encode(JSON.stringify(action)).length)
 return withLocalMatrixLease(async()=>{const requestId=crypto.randomUUID();const result=await dispatchGoalWorker<GoalPassResult>(action,requestId,allocation.deadlineMs);if(!await verifyGoalPass(action,result))throw Error('Independent goal verification failed. Your draft is unchanged.');return result})
}

export const BLOG_GRAPH_RECIPE='ourstudio.dojo.bound-owner-blog.v1' as const
export const BLOG_GRAPH_NODES=[{id:'scope',deps:[]},{id:'feature-plan',deps:['scope']},{id:'neo-blog',deps:['feature-plan']},{id:'independent-render-check',deps:['scope','feature-plan','neo-blog']}] as const
export async function runBoundBlogInstall(site:Site,params:BlogInstallParams,projectId:string,revision:number,owner:string|null,signal:AbortSignal,onDispatch?:(id:string)=>void){
 const scope=await goalPassScope(site,projectId,revision,owner),action:BoundBlogAction={kind:'bound-blog',scope,site,params},allocation=planLocalMatrixGraph(BLOG_GRAPH_NODES,4,new TextEncoder().encode(JSON.stringify(action)).length)
 return withLocalMatrixLease(async()=>{
  const requestId=crypto.randomUUID(),{result,evidence}=await runScopedLeafGraph(action,params,owner,BLOG_GRAPH_RECIPE,BLOG_GRAPH_NODES,
   (a,expected)=>JSON.stringify(a.params)===JSON.stringify(expected)&&verifyBoundBlogRenderer(composeOwnerBlog(a.site,expected),expected),
   ()=>dispatchGoalWorker<BoundBlogResult>(action,requestId,allocation.deadlineMs,signal,onDispatch),
   async(a,p,r)=>await verifyBoundBlogResult(a,r)&&verifyBoundBlogRenderer(r.candidate,p))
  return {result,evidence,requestId,policy:allocation.policy}
 })
}
