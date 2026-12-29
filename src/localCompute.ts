import {describePlannedGraph,type LocalBuildPlan,type LocalApproval,type GraphNodeProgress,type PlanningGraphNode,type GraphCompileResult,type LocalBuildReceipt} from "./graphSiteCompiler"
import {verifyWebsiteAction} from "./browserVerifier.mjs"
import type {Site} from "./builderData"

// Deterministic admission for a single foreground CPU. No device inventory,
// upload, delegation or permission to run anything outside the pinned compiler.
export function allocateLocalGraph(nodes:PlanningGraphNode[],budget:number) {
  if (!Number.isSafeInteger(budget)||budget<1||!nodes.length||nodes.length>budget)
    throw Error('This graph exceeds the local node budget.')
  const assigned=new Set<string>()
  for(const node of nodes) {
    if (assigned.has(node.id)||node.deps.some(id=>!assigned.has(id))) throw Error('Invalid dependency order.')
    assigned.add(node.id)
  }
  return {device:'local-cpu' as const,concurrency:1,budget,checks:nodes.map(n=>n.id)}
}

type Action = {plan:LocalBuildPlan;approval:LocalApproval} & (
  | {op:'build';site:null;leaf:null;previous:null}
  | {op:'repair';site:Site;leaf:'about-body'|'footer-tagline';previous:LocalBuildReceipt}
)
export type LocalJob = {requestId:string;action:Action}
const active = new Set<string>()

// Dojo owns the project lock and checks the complete result before the
// editor can use it. Only the approved graph goes to this disposable Neo.
async function dispatch(action:Action, progress?:(event:GraphNodeProgress)=>void) {
  const {plan,approval}=action
  const start=performance.now()
  if(!approval.explicit||approval.planSeal!==plan.seal) throw Error('Approve the current plan first.')
  const nodes=await describePlannedGraph(plan,approval.projectId,approval.baseVersion)
  const allocation=allocateLocalGraph(nodes,8)
  if(new TextEncoder().encode(JSON.stringify(action)).length>131072) throw Error('This action exceeds the local worker input budget.')
  if(active.has(plan.projectId)) throw Error('A local action is already running for this site.')
  const requestId=crypto.randomUUID()
  const worker=new Worker(new URL('./neoWebsite.worker.ts',import.meta.url),{type:'module',name:'Neo website'})
  const {port1,port2}=new MessageChannel()
  active.add(plan.projectId)
  let timer:number|undefined
  try {
    const result=await new Promise<GraphCompileResult>((resolve,reject)=>{
      const fail=()=>reject(Error('Local Neo could not complete this action. Your draft is unchanged.'))
      timer=window.setTimeout(fail,15000)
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
    return {result,execution:{...allocation,operation:action.op,requestId,projectId:plan.projectId,
      baseVersion:plan.baseVersion,planSeal:plan.seal,siteDigest:result.receipt.siteDigest,
      elapsedMs:Math.round(performance.now()-start)}}
  } finally {
    window.clearTimeout(timer)
    worker.terminate()
    port1.close()
    active.delete(plan.projectId)
  }
}

export function runLocalGraph(plan:LocalBuildPlan,approval:LocalApproval,progress:(event:GraphNodeProgress)=>void) {
  return dispatch({op:'build',plan,approval,site:null,leaf:null,previous:null},progress)
}

export function runLocalRepair(site:Site,plan:LocalBuildPlan,approval:LocalApproval,leaf:'about-body'|'footer-tagline',previous:LocalBuildReceipt){
  return dispatch({op:'repair',plan,approval,site,leaf,previous})
}
