import {runNeoDependencyDag,type NeoDagAdapter,type NeoDagPlan,type NeoDagReport,type NeoDagOptions} from './neoDependencyDag'
import {canonicalJson,sha256} from './releaseProtocol'
export type CandidateDagRollup={schema:'ourstudio.graph-operation-dag-rollup.v1';target:string;planDigest:string;requiredIds:string[];leafReceipts:{id:string;digest:string}[];digest:string;status:'leaf-candidates-verified';compileAuthorized:false;publishAuthorized:false}
export type CandidateDagRun<Note>={report:NeoDagReport<Note>;rollup:CandidateDagRollup|null;stoppedAt:string|null;blockedBy:Record<string,string[]>}
/** Reuse the real qualified scheduler. Stop admitting further work after the
 * first failure. Serial admission is intentional so no new unrelated job races the
 * failure. Independent scheduler outcomes remain unchanged; blocked paths are a
 * separate derived summary, never fabricated worker receipts. */
export async function runCandidateDagKernel<Input,Note>(target:string,requiredIds:readonly string[],plan:NeoDagPlan<Input>,adapter:NeoDagAdapter<Input,Note>,options:Pick<NeoDagOptions<Note>,'isCurrent'|'signal'|'onOutcome'|'onWorkerStart'>):Promise<CandidateDagRun<Note>>{
 const stop=new AbortController(),cancel=()=>stop.abort();options.signal?.addEventListener('abort',cancel,{once:true});if(options.signal?.aborted)cancel()
 let stoppedAt:string|null=null
 try{
  const report=await runNeoDependencyDag(plan,adapter,{concurrency:1,isCurrent:options.isCurrent,signal:stop.signal,onWorkerStart:options.onWorkerStart,onOutcome:o=>{if(o.status==='failed'&&!stoppedAt){stoppedAt=o.nodeId;stop.abort()}try{options.onOutcome?.(o)}catch{/* observation only */}}})
  const by=new Map(plan.nodes.map(n=>[n.id,n])),blockedBy:Record<string,string[]>={}
  const depends=(id:string,targetId:string,seen=new Set<string>()):boolean=>{if(seen.has(id))return false;seen.add(id);return (by.get(id)?.deps??[]).some(d=>d===targetId||depends(d,targetId,seen))}
  if(stoppedAt)for(const n of plan.nodes)if(n.id!==stoppedAt&&depends(n.id,stoppedAt))blockedBy[n.id]=[stoppedAt]
  let rollup:CandidateDagRollup|null=null
  if(report.complete&&options.isCurrent()&&!stop.signal.aborted){const leafReceipts=report.outcomes.flatMap(o=>o.status==='verified'||o.status==='reused'?[{id:o.nodeId,digest:o.receipt.digest}]:[])
   if(leafReceipts.length!==plan.nodes.length)throw Error('Required leaf evidence missing.')
   const body={schema:'ourstudio.graph-operation-dag-rollup.v1' as const,target,planDigest:report.planDigest,requiredIds:[...requiredIds],leafReceipts,status:'leaf-candidates-verified' as const,compileAuthorized:false as const,publishAuthorized:false as const};rollup={...body,digest:await sha256(canonicalJson(body))}
  }
  return {report,rollup,stoppedAt,blockedBy}
 }finally{options.signal?.removeEventListener('abort',cancel)}
}
