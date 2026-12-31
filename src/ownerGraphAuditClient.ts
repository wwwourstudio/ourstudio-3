import type {QueueView} from './server/adminWorkQueue'
import {auditScopeDigest,retainGraphAuditReceipt} from './ownerGraphAuditStore'
import {checkWorkerAuditReceipt,finalizeLocalGraphAudit,makeAuditInput,topologyInput,type AuditWorkerReceipt,type LocalGraphAuditReceipt} from './ownerGraphAuditContract'
import {runDisposableNeoWorker} from './neoWorkerPool'

export const GRAPH_AUDIT_EVENT='ourstudio-local-graph-audit-changed'
export type LocalGraphAuditProgress={taskId:string;scopeDigest:string;attempt:string;phase:'neo'|'verifier'|'saving'|'complete'|'error';receipt?:LocalGraphAuditReceipt;message?:string}
const active=new Set<string>()
export async function runOwnerGraphAudit(options:{graph:QueueView;taskId:string;uid:string;current:()=>boolean;readFresh:()=>Promise<QueueView>;signal?:AbortSignal;onProgress?:(p:LocalGraphAuditProgress)=>void}):Promise<LocalGraphAuditReceipt>{
 const {graph,taskId,uid,current,readFresh,signal}=options,scopeDigest=await auditScopeDigest(uid),attempt=crypto.randomUUID(),key=scopeDigest+':'+taskId
 if(active.has(key))throw Error('This graph audit is already running.')
 const run=async()=>{
  const c=new AbortController(),abort=()=>c.abort(),hidden=()=>{if(document.visibilityState!=='visible')abort()}
  const check=()=>{if(c.signal.aborted||!current()||document.visibilityState!=='visible')throw Error('Graph audit stopped before verification.')}
  const emit=(phase:LocalGraphAuditProgress['phase'],receipt?:LocalGraphAuditReceipt,message?:string)=>{const p={taskId,scopeDigest,attempt,phase,...(receipt?{receipt}:{}),...(message?{message}:{})};options.onProgress?.(p);window.dispatchEvent(new CustomEvent(GRAPH_AUDIT_EVENT,{detail:p}))}
  if(signal?.aborted)abort();signal?.addEventListener('abort',abort,{once:true});document.addEventListener('visibilitychange',hidden)
  active.add(key)
  try{
   check();const input=await makeAuditInput(graph,taskId,scopeDigest,attempt)
   const leaf=async(index:0|1,instanceId:string)=>{
    const r=await runDisposableNeoWorker<AuditWorkerReceipt>({createWorker:()=>index===0?new Worker(new URL('./ownerGraphAuditNeo.worker.ts',import.meta.url),{type:'module'}):new Worker(new URL('./ownerGraphAuditVerifier.worker.ts',import.meta.url),{type:'module'}),requestId:instanceId,payload:{requestId:instanceId,input},deadlineMs:10_000,signal:c.signal,errorMessage:'A graph audit worker failed or timed out.',extractResult:data=>data.result as AuditWorkerReceipt|undefined})
    check();if(!await checkWorkerAuditReceipt(input,r,input.leafIds[index],instanceId))throw Error('Worker leaf receipt not bound to this exact task and graph.');return r
   }
   emit('neo');const neo=await leaf(0,attempt+':neo');emit('verifier');const verifier=await leaf(1,attempt+':verify')
   check();const fresh=await readFresh();check();if((await topologyInput(fresh)).graphDigest!==input.graphDigest)throw Error('Dependency graph changed while workers were running. Run a fresh audit.')
   const receipt=await finalizeLocalGraphAudit(input,neo,verifier,new Date().toISOString());check();emit('saving');const saved=await retainGraphAuditReceipt(receipt,fresh,()=>current()&&!c.signal.aborted&&document.visibilityState==='visible');check();emit('complete',saved);return saved
  }catch(e){if(current())emit('error',undefined,e instanceof Error?e.message:'Graph audit failed.');throw e}finally{document.removeEventListener('visibilitychange',hidden);signal?.removeEventListener('abort',abort);active.delete(key);c.abort()}
 }
 // Browser-native lock prevents another tab running the exact same task; on
 // older browsers only this tab's active-set guard applies. No background jobs.
 if(navigator.locks)return navigator.locks.request('ourstudio-graph-audit-'+key,{ifAvailable:true},lock=>{if(!lock)throw Error('This audit is running in another tab.');return run()})
 return run()
}
