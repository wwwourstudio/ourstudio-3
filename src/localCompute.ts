import {literalNameProposal,verifyLocalName,type NameAction,type NameEdit,type NameResult} from './localNameEdit'
import {verifyNameRenderer} from './previewNameEdit'
import {runScopedLeafGraph,LeafGraphBlocked} from './localCopyGraph'
import {literalStyleProposal,verifyLocalStyle,type StyleAction,type StyleEdit,type StyleResult} from './localStyleEdit'
import {verifyStyleRenderer} from './previewStyleEdit'
import {COPY_GRAPH_NODES,runCopyGraph} from './localCopyGraph'
import {copyScope,type CopyAction,type CopyResult,type CopyEdit} from './localCopyEdit'
import {generalNewSiteScope} from './generalDojoIntent'
import {verifyInitialPreviewPair} from './initialPreviewVerifier'
import {canonicalJson} from './releaseProtocol'
import type {InitialPreviewPair} from './initialPreviewGraph'
import {originalLocalPrompt} from './promptBrief'
import {describePlannedGraph,type LocalBuildPlan,type LocalApproval,type GraphNodeProgress,type PlanningGraphNode,type GraphCompileResult,type LocalBuildReceipt} from "./graphSiteCompiler"
import {verifyWebsiteAction} from "./browserVerifier.mjs"
import type {Site,SelectedElement} from "./builderData"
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
export type PreviewJob={requestId:string;action:{op:'preview';prompt:string;projectId:string;baseVersion:number}}
export type CopyJob={requestId:string;action:CopyAction}
export type StyleJob={requestId:string;action:StyleAction}
export type NameJob={requestId:string;action:NameAction}
export type LocalJob = {requestId:string;action:Action}|PreviewJob|CopyJob|StyleJob|NameJob
export type LocalPreviewExecution={policy:'matrix.local-admission.v1';device:'local-cpu';leaseScope:'same-origin'|'tab-only';requestId:string;projectId:string;baseVersion:number;resultDigest:string;elapsedMs:number;verified:true}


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

/** The same canonical Neo worker, bounded preview-only operation. Matrix sees
 * topology/bytes, not the prompt. The owning Dojo independently checks the
 * returned proposal before the exact current project can accept it. */
export async function runLocalInitialPreview(prompt:string,projectId:string,baseVersion:number):Promise<{result:InitialPreviewPair;execution:LocalPreviewExecution}|null>{
 const original=originalLocalPrompt(prompt.trim())
 if(!generalNewSiteScope(original))return null
 if(!/^proj-[a-z0-9-]{4,80}$/.test(projectId)||!Number.isSafeInteger(baseVersion)||baseVersion<0)throw Error('Invalid local preview scope.')
 const action={op:'preview' as const,prompt:original,projectId,baseVersion}
 const allocation=planLocalMatrixGraph([{id:'intent',deps:[]},{id:'palette',deps:['intent']},{id:'composition-a',deps:['intent','palette']},{id:'composition-b',deps:['intent','palette']},{id:'pair-verification',deps:['composition-a','composition-b']}],5,new TextEncoder().encode(JSON.stringify(action)).length)
 const start=performance.now()
 return withLocalMatrixLease(async leaseScope=>{
  const requestId=crypto.randomUUID(),worker=new Worker(new URL('./neoWebsite.worker.ts',import.meta.url),{type:'module',name:'Neo website'}),{port1,port2}=new MessageChannel()
  let timer:number|undefined
  try{
   const result=await new Promise<InitialPreviewPair>((resolve,reject)=>{
    const fail=()=>reject(Error('Local Neo could not complete the provisional preview. Your brief is preserved.'))
    timer=window.setTimeout(fail,allocation.deadlineMs);worker.onerror=fail;port1.onmessageerror=fail
    port1.onmessage=({data})=>{if(data?.requestId!==requestId||data.blocked||!data.result)return fail();resolve(data.result)}
    worker.postMessage({requestId,action} satisfies PreviewJob,[port2])
   })
   if(!verifyInitialPreviewPair(original,result))throw Error('The provisional Neo result failed independent verification.')
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonicalJson([result.a.site,result.b.site])))),x=>x.toString(16).padStart(2,'0')).join('')
   return {result,execution:{policy:allocation.policy,device:allocation.device,leaseScope,requestId,projectId,baseVersion,resultDigest:digest,elapsedMs:Math.round(performance.now()-start),verified:true}}
  }finally{window.clearTimeout(timer);worker.terminate();port1.close()}
 })
}

/** Explicit literal edit, not a learned editor. Same local Matrix lease and disposable Neo. */
export async function runLocalCopyEdit(site:Site,selection:SelectedElement[],prompt:string,expected:CopyEdit,projectId:string,baseVersion:number,owner:string|null){
 const scope=await copyScope(site,projectId,baseVersion,owner)
 const action:CopyAction={op:'copy',scope,site,selection,prompt}
 const allocation=planLocalMatrixGraph(COPY_GRAPH_NODES,4,new TextEncoder().encode(JSON.stringify(action)).length)
 const start=performance.now()
 return withLocalMatrixLease(async leaseScope=>{
  const requestId=crypto.randomUUID()
  const {result,evidence}=await runCopyGraph(action,expected,owner,async()=>{
   const worker=new Worker(new URL('./neoWebsite.worker.ts',import.meta.url),{type:'module',name:'Neo website'}),{port1,port2}=new MessageChannel()
   let timer:number|undefined
   try{return await new Promise<CopyResult>((resolve,reject)=>{
    const fail=()=>reject(Error('Local Neo could not check this exact text edit. Your draft is unchanged.'))
    timer=window.setTimeout(fail,allocation.deadlineMs);worker.onerror=fail;port1.onmessageerror=fail
    port1.onmessage=({data})=>{if(data?.requestId!==requestId||data.blocked||!data.result)return fail();resolve(data.result)}
    worker.postMessage({requestId,action} satisfies CopyJob,[port2])
   })}finally{window.clearTimeout(timer);worker.terminate();port1.close()}
  })
  return {edit:result.edit,execution:{policy:allocation.policy,device:allocation.device,leaseScope,operation:'copy' as const,requestId,...scope,resultDigest:result.resultDigest,elapsedMs:Math.round(performance.now()-start),verified:true as const,graph:evidence}}
 })
}

export const STYLE_GRAPH_RECIPE='ourstudio.dojo.color-graph.v1' as const
export const STYLE_GRAPH_NODES=[{id:'scope',deps:[]},{id:'literal-color',deps:['scope']},{id:'neo-style',deps:['literal-color']},{id:'independent-render-check',deps:['scope','literal-color','neo-style']}] as const
export async function runLocalStyleEdit(site:Site,selection:SelectedElement[],prompt:string,expected:StyleEdit,projectId:string,baseVersion:number,owner:string|null){
 const scope=await copyScope(site,projectId,baseVersion,owner),action:StyleAction={op:'style',scope,site,selection,prompt}
 const allocation=planLocalMatrixGraph(STYLE_GRAPH_NODES,4,new TextEncoder().encode(JSON.stringify(action)).length),start=performance.now()
 try{return await withLocalMatrixLease(async leaseScope=>{
  const requestId=crypto.randomUUID()
  const {result,evidence}=await runScopedLeafGraph(action,expected,owner,STYLE_GRAPH_RECIPE,STYLE_GRAPH_NODES,
   (a,e)=>JSON.stringify(literalStyleProposal(a.site,a.selection,a.prompt))===JSON.stringify(e)&&verifyStyleRenderer(a.site,e),async()=>{
    const worker=new Worker(new URL('./neoWebsite.worker.ts',import.meta.url),{type:'module',name:'Neo website'}),{port1,port2}=new MessageChannel();let timer:number|undefined
    try{return await new Promise<StyleResult>((resolve,reject)=>{
     const fail=()=>reject(Error('Local Neo could not check this exact color edit. Your draft is unchanged.'))
     timer=window.setTimeout(fail,allocation.deadlineMs);worker.onerror=fail;port1.onmessageerror=fail
     port1.onmessage=({data})=>{if(data?.requestId!==requestId||data.blocked||!data.result)return fail();resolve(data.result)}
     worker.postMessage({requestId,action} satisfies StyleJob,[port2])
    })}finally{window.clearTimeout(timer);worker.terminate();port1.close()}
   },async(a,e,r)=>await verifyLocalStyle(a,e,r)&&verifyStyleRenderer(a.site,r.edit))
  return {edit:result.edit,execution:{policy:allocation.policy,device:allocation.device,leaseScope,operation:'style' as const,requestId,...scope,resultDigest:result.resultDigest,elapsedMs:Math.round(performance.now()-start),verified:true as const,graph:evidence}}
 })}catch(e){if(e instanceof LeafGraphBlocked)throw Error('Local color graph is blocked. Your draft is unchanged.');throw e}
}

export const NAME_GRAPH_RECIPE='ourstudio.dojo.name-graph.v1' as const
const NAME_GRAPH_NODES=[{id:'scope',deps:[]},{id:'literal-name',deps:['scope']},{id:'neo-name',deps:['literal-name']},{id:'independent-render-check',deps:['scope','literal-name','neo-name']}] as const
export async function runLocalNameEdit(site:Site,projectName:string,selection:SelectedElement[],prompt:string,expected:NameEdit,projectId:string,baseVersion:number,owner:string|null){
 const scope=await copyScope(site,projectId,baseVersion,owner),action:NameAction={op:'name',scope,site,projectName,selection,prompt}
 const allocation=planLocalMatrixGraph(NAME_GRAPH_NODES,4,new TextEncoder().encode(JSON.stringify(action)).length),start=performance.now()
 try{return await withLocalMatrixLease(async leaseScope=>{
  const requestId=crypto.randomUUID()
  const {result,evidence}=await runScopedLeafGraph(action,expected,owner,NAME_GRAPH_RECIPE,NAME_GRAPH_NODES,
   (a,e)=>JSON.stringify(literalNameProposal(a.site,a.projectName,a.selection,a.prompt))===JSON.stringify(e)&&verifyNameRenderer(a.site,e),async()=>{
    const worker=new Worker(new URL('./neoWebsite.worker.ts',import.meta.url),{type:'module',name:'Neo website'}),{port1,port2}=new MessageChannel();let timer:number|undefined
    try{return await new Promise<NameResult>((resolve,reject)=>{
     const fail=()=>reject(Error('Local Neo could not check this exact name edit. Your draft is unchanged.'))
     timer=window.setTimeout(fail,allocation.deadlineMs);worker.onerror=fail;port1.onmessageerror=fail
     port1.onmessage=({data})=>{if(data?.requestId!==requestId||data.blocked||!data.result)return fail();resolve(data.result)}
     worker.postMessage({requestId,action} satisfies NameJob,[port2])
    })}finally{window.clearTimeout(timer);worker.terminate();port1.close()}
   },async(a,e,r)=>await verifyLocalName(a,e,r)&&verifyNameRenderer(a.site,r.edit))
  return {edit:result.edit,execution:{policy:allocation.policy,device:allocation.device,leaseScope,operation:'name' as const,requestId,...scope,resultDigest:result.resultDigest,elapsedMs:Math.round(performance.now()-start),verified:true as const,graph:evidence}}
 })}catch(e){if(e instanceof LeafGraphBlocked)throw Error('Local name graph is blocked. Your draft is unchanged.');throw e}
}
