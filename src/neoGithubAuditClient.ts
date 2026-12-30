import {type AuditIntent,type AuditTask,type GithubAuditReceipt,type AuditSnapshot,type AuditReport,validAuditIntent,validAuditSnapshot,validAuditReport,verifyGithubAuditReceipt} from './neoGithubAudit'
import {planLocalMatrixGraph,withLocalMatrixLease} from './localMatrixPolicy'
import {runDisposableNeoWorker} from './neoWorkerPool'
export async function runGithubAudit(intent:AuditIntent,signal?:AbortSignal){
 if(!validAuditIntent(intent))throw Error('Enter an exact public owner/repository.')
 const allocation=planLocalMatrixGraph([{id:'snapshot',deps:[]},{id:'ci-0',deps:['snapshot']},{id:'ci-1',deps:['snapshot']},{id:'ci-2',deps:['snapshot']},{id:'ci-3',deps:['snapshot']},{id:'recheck',deps:['ci-0','ci-1','ci-2','ci-3']},{id:'verify',deps:['recheck']}],8,new TextEncoder().encode(JSON.stringify(intent)).length)
 const run=<T>(task:AuditTask)=>{const requestId=crypto.randomUUID();return runDisposableNeoWorker<T>({createWorker:()=>new Worker(new URL('./neoGithubAudit.worker.ts',import.meta.url),{type:'module',name:'Neo GitHub metadata leaf'}),requestId,payload:{requestId,task},deadlineMs:allocation.deadlineMs,signal,errorMessage:'GitHub metadata unavailable. No change was made.',extractResult:d=>d.result as T|undefined})}
 return withLocalMatrixLease(async()=>{
  const snapshot=await run<AuditSnapshot>({kind:'snapshot',intent});if(!validAuditSnapshot(intent,snapshot))throw Error('Invalid GitHub snapshot.')
  const reports:AuditReport[]=[]
  for(const pin of snapshot.pins){const r=await run<AuditReport>({kind:'ci',intent,pin});if(!validAuditReport(pin,r))throw Error('Invalid exact-head workflow evidence.');reports.push(r)}
  let stable=false
  try{const after=await run<AuditSnapshot>({kind:'snapshot',intent});stable=validAuditSnapshot(intent,after)&&JSON.stringify(snapshot)===JSON.stringify(after)}catch{stable=false}
  if(signal?.aborted)throw Error('Operation cancelled.')
  const result:GithubAuditReceipt={schema:'dojo.neo.github-audit.v1',intent,observedAt:new Date().toISOString(),snapshot,reports,stable,siteChanged:false,githubChanged:false}
  if(!verifyGithubAuditReceipt(intent,result))throw Error('Dojo could not validate the GitHub audit.')
  return result
 })
}
