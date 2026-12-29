import {describePlannedGraph,type LocalBuildPlan,type LocalApproval,type GraphNodeProgress,type PlanningGraphNode,type GraphCompileResult,type LocalBuildReceipt} from "./graphSiteCompiler"
import {verifyWebsiteAction} from "./browserVerifier.mjs"
import type {Site} from "./builderData"
import {planLocalMatrixGraph,withLocalMatrixLease} from "./localMatrixPolicy"

// Compatibility entry point for topology-only policy checks. Actual dispatch
// passes the exact serialized byte budget to the same planner before admission.
export function allocateLocalGraph(nodes:PlanningGraphNode[],budget:number) {
  return planLocalMatrixGraph(nodes,budget,0)
}

type Action = {plan:LocalBuildPlan;approval:LocalApproval} & (
  | {op:'build';site:null;leaf:null;previous:null}
  | {op:'repair';site:Site;leaf:'about-body'|'footer-tagline';previous:LocalBuildReceipt}
)
export type LocalJob = {requestId:string;action:Action}

// Dojo owns the project lock and checks the complete result before the
// editor can use it. Only the approved graph goes to this disposable Neo.
async function dispatch(action:Action, progress?:(event:GraphNodeProgress)=>void) {
  const {plan,approval}=action
  const start=performance.now()
  if(!approval.explicit||approval.planSeal!==plan.seal) throw Error('Approve the current plan first.')
  const nodes=await describePlannedGraph(plan,approval.projectId,approval.baseVersion)
  const bytes=new TextEncoder().encode(JSON.stringify(action)).length
  const allocation=planLocalMatrixGraph(nodes,8,bytes)
  return withLocalMatrixLease(async leaseScope=>{
    const requestId=crypto.randomUUID()
    const worker=new Worker(new URL('./neoWebsite.worker.ts',import.meta.url),{type:'module',name:'Neo website'})
    const {port1,port2}=new MessageChannel()
    let timer:number|undefined
    try {
      const result=await new Promise<GraphCompileResult>((resolve,reject)=>{
        const fail=()=>reject(Error('Local Neo could not complete this action. Your draft is unchanged.'))
        timer=window.setTimeout(fail,allocation.deadlineMs)
        worker.onerror=fail
        port1.onmessageerror=fail
        port1.onmessage=({data})=>{
          if(data?.requestId!==requestId||data.blocked) return fail()
          if(data.progress){
            if(!allocation.checks.includes(data.progress.id))return fail()
            progress?.(data.progress)
          } else resolve(data.result)
        }
        worker.postMessage({requestId,action} satisfies LocalJob,[port2])
      })
      if(!await verifyWebsiteAction(action,result))throw Error('Local Neo verification failed. Your draft is unchanged.')
      return {result,execution:{...allocation,leaseScope,operation:action.op,requestId,projectId:plan.projectId,
        baseVersion:plan.baseVersion,planSeal:plan.seal,siteDigest:result.receipt.siteDigest,
        elapsedMs:Math.round(performance.now()-start)}}
    } finally {
      window.clearTimeout(timer)
      worker.terminate()
      port1.close()
    }
  })
}

export function runLocalGraph(plan:LocalBuildPlan,approval:LocalApproval,progress:(event:GraphNodeProgress)=>void) {
  return dispatch({op:'build',plan,approval,site:null,leaf:null,previous:null},progress)
}

export function runLocalRepair(site:Site,plan:LocalBuildPlan,approval:LocalApproval,leaf:'about-body'|'footer-tagline',previous:LocalBuildReceipt){
  return dispatch({op:'repair',plan,approval,site,leaf,previous})
}
