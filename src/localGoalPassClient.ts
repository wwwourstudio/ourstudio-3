import {goalPassScope,verifyGoalPass,type GoalPass,type GoalPassResult} from './localGoalPass'
import type {Site} from './builderData'
import {planLocalMatrixGraph,withLocalMatrixLease} from './localMatrixPolicy'
import {runDisposableNeoWorker} from './neoWorkerPool'
export async function runLocalGoalPass(site:Site,plan:GoalPass,projectId:string,version:number,owner:string|null){
 const scope=await goalPassScope(site,projectId,version,owner),action={scope,site,plan}
 const allocation=planLocalMatrixGraph([{id:'scope',deps:[]},{id:'signed-submap',deps:['scope']},{id:'neo-pass',deps:['signed-submap']},{id:'independent-check',deps:['neo-pass']}],4,new TextEncoder().encode(JSON.stringify(action)).length)
 return withLocalMatrixLease(async()=>{const requestId=crypto.randomUUID();const result=await runDisposableNeoWorker<GoalPassResult>({createWorker:()=>new Worker(new URL('./localGoalPass.worker.ts',import.meta.url),{type:'module',name:'Neo scoped goal pass'}),requestId,payload:{requestId,action},deadlineMs:allocation.deadlineMs,errorMessage:'Local Neo could not complete the verified goal. Your draft is unchanged.',extractResult:data=>data.result as GoalPassResult|undefined});if(!await verifyGoalPass(action,result))throw Error('Independent goal verification failed. Your draft is unchanged.');return result})
}
