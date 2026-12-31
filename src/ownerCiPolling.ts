import type {OwnerCiRun} from './server/githubOwnerCi'
export const OWNER_CI_POLL_LIMITS=Object.freeze({maxElapsedMs:90_000,maxReads:8,initialDelayMs:3000,maxDelayMs:15_000,maxConsecutiveUnavailable:2})
type PollState=Pick<OwnerCiRun,'state'|'candidateBranch'>
export type OwnerCiPollResult<R extends PollState>={run:R;reads:number;reason:'terminal'|'deadline'|'read-limit'|'unavailable'|'stopped'}
type Options<R extends PollState>={
 signal:AbortSignal;isCurrent:()=>boolean;read:(run:R,signal:AbortSignal)=>Promise<R|null>;onUpdate:(run:R)=>void
 now?:()=>number;sleep?:(ms:number,signal:AbortSignal)=>Promise<void>;deadlineMs?:number
}
export function ownerCiTerminal(run:PollState){return run.state==='candidate-branch-verified'||run.state==='checks-failed'||run.state==='checks-passed'&&!run.candidateBranch}
export function ownerCiPollDelay(attempt:number){return Math.min(OWNER_CI_POLL_LIMITS.maxDelayMs,OWNER_CI_POLL_LIMITS.initialDelayMs*2**Math.min(Math.max(0,attempt),4))}
export function abortableOwnerCiDelay(ms:number,signal:AbortSignal):Promise<void>{
 return new Promise((resolve,reject)=>{
  if(signal.aborted){reject(signal.reason);return}
  const cleanup=()=>{clearTimeout(timer);signal.removeEventListener('abort',stop)}
  const stop=()=>{cleanup();reject(signal.reason)}
  const timer=setTimeout(()=>{cleanup();resolve()},ms)
  signal.addEventListener('abort',stop,{once:true})
 })
}
// Also bound a callback that stalls before it reaches the abortable fetch
// (for example owner-token retrieval). Late results are never rendered.
function awaitPoll<T>(work:()=>Promise<T>,signal:AbortSignal):Promise<T>{
 return new Promise((resolve,reject)=>{
  if(signal.aborted){reject(signal.reason);return}
  const cleanup=()=>signal.removeEventListener('abort',stop),stop=()=>{cleanup();reject(signal.reason)}
  signal.addEventListener('abort',stop,{once:true})
  Promise.resolve().then(()=>{signal.throwIfAborted();return work()}).then(value=>{cleanup();resolve(value)},error=>{cleanup();reject(error)})
 })
}
/** One bounded foreground poll session. No dispatch, persistent timer, or
 * automatic restart. The elapsed budget includes network waits. */
export async function pollOwnerCiRun<R extends PollState>(initial:R,o:Options<R>):Promise<OwnerCiPollResult<R>>{
 const now=o.now??(()=>performance.now()),sleep=o.sleep??abortableOwnerCiDelay,budget=Math.max(1,Math.min(OWNER_CI_POLL_LIMITS.maxElapsedMs,o.deadlineMs??OWNER_CI_POLL_LIMITS.maxElapsedMs))
 const deadline=now()+budget,deadlineAbort=new AbortController(),signal=AbortSignal.any([o.signal,deadlineAbort.signal])
 const timer=setTimeout(()=>deadlineAbort.abort(),budget)
 let run=initial,reads=0,unavailable=0
 const result=(reason:OwnerCiPollResult<R>['reason'])=>({run,reads,reason})
 const stopped=()=>o.signal.aborted||!o.isCurrent()
 try{
  if(stopped())return result('stopped')
  o.onUpdate(run)
  if(ownerCiTerminal(run))return result('terminal')
  while(reads<OWNER_CI_POLL_LIMITS.maxReads){
   if(stopped())return result('stopped')
   const remaining=deadline-now()
   if(remaining<=0||signal.aborted)return result('deadline')
   await awaitPoll(()=>sleep(Math.min(remaining,ownerCiPollDelay(reads)),signal),signal)
   if(stopped())return result('stopped')
   if(now()>=deadline||signal.aborted)return result('deadline')
   reads++;const next=await awaitPoll(()=>o.read(run,signal),signal)
   if(stopped())return result('stopped')
   if(now()>=deadline||signal.aborted)return result('deadline')
   if(next){unavailable=0;run=next;o.onUpdate(run);if(ownerCiTerminal(run))return result('terminal')}
   else if(++unavailable>=OWNER_CI_POLL_LIMITS.maxConsecutiveUnavailable)return result('unavailable')
  }
  return result('read-limit')
 }catch{return result(stopped()?'stopped':signal.aborted||now()>=deadline?'deadline':'unavailable')}
 finally{clearTimeout(timer)}
}
