import {Worker} from 'node:worker_threads'
import {readFileSync} from 'node:fs'
import {AXIOM_SOURCE_PIN} from '../dojoCapabilities.ts'
import {createHash} from 'node:crypto'
import {applyScopedSourceChange,validSourceChange,type SourceChange} from '../protectedSystemProject.ts'
import {bindAxiomInstancePair} from '../axiomSiteInstance.ts'
import {SYSTEM_PROJECT_ID} from '../protectedSystemProject.ts'
import type {AnyProtectedSourcePort} from './protectedGitSource.ts'
import type {DojoSourceReceipt} from '../dojoSourceContract.ts'
const digest=(x:string|Buffer)=>createHash('sha256').update(x).digest('hex')
const workerUrl=new URL('./neoSourceLeaf.worker.mjs',import.meta.url)
type WorkerResult={ok:true;jobId:string;candidate:string;beforeSha256:string;afterSha256:string;compiledSha256:string}|{ok:false}
export async function sourceWorkerBinding(owner:string){const pair=await bindAxiomInstancePair('ourstudio-host','owner-'+digest(owner),SYSTEM_PROJECT_ID);return {dojoId:pair.dojoInstanceId,neoId:pair.neoInstanceId}}
const active=new WeakSet<AnyProtectedSourcePort>()
function executeNeo(jobId:string,path:string,source:string,before:string,after:string,onStarted?:()=>void):Promise<WorkerResult>{
 return new Promise(resolve=>{
  const worker=new Worker(workerUrl,{execArgv:[],env:{PATH:process.platform==='win32'?'':'/usr/bin:/bin'},workerData:{jobId,path,source,before,after},resourceLimits:{maxOldGenerationSizeMb:64,maxYoungGenerationSizeMb:16,stackSizeMb:4}})
  try{onStarted?.()}catch{void worker.terminate();resolve({ok:false});return}
  let done=false;const finish=(r:WorkerResult)=>{if(done)return;done=true;clearTimeout(timer);void worker.terminate();resolve(r)}
  const timer=setTimeout(()=>finish({ok:false}),10_000)
  worker.once('message',(r:WorkerResult)=>finish(r));worker.once('error',()=>finish({ok:false}));worker.once('exit',()=>finish({ok:false}))
 })
}
/** Dojo assigns a single exact source dependency to a real deterministic Neo thread.
 * Independent readback verifies scope; compiler qualification is module-level only. */
export async function planDojoSourceLeaf(port:AnyProtectedSourcePort,owner:string,change:SourceChange,onDispatch?:(neoId:string)=>void,nativeVerify?:(input:{jobId:string;base:string;candidate:string;baseSha256:string;candidateSha256:string})=>Promise<void>):Promise<DojoSourceReceipt|null>{
 if(!validSourceChange(change)||active.has(port))return null
 active.add(port);try{
 const file=await port.file(change.revision,change.path);if(!file||file.tree!==change.tree||file.blob!==change.blob)return null
 const expected=applyScopedSourceChange(file.text,change);if(expected===null)return null
 const pair=await sourceWorkerBinding(owner),workerSha256=digest(readFileSync(workerUrl)),jobId=digest(JSON.stringify({axiomSourcePin:AXIOM_SOURCE_PIN,workerSha256,dojo:pair.dojoId,neo:pair.neoId,change}))
 const execution=await executeNeo(jobId,file.path,file.text,change.before,change.after,()=>onDispatch?.(pair.neoId))
 if(!execution.ok||execution.jobId!==jobId||execution.candidate!==expected||execution.beforeSha256!==digest(file.text)||execution.afterSha256!==digest(expected)||!/^[0-9a-f]{64}$/.test(execution.compiledSha256))return null
 if(nativeVerify)try{await nativeVerify({jobId,base:file.text,candidate:expected,baseSha256:execution.beforeSha256,candidateSha256:execution.afterSha256})}catch{return null}
 const project=await port.project();if(digest(readFileSync(workerUrl))!==workerSha256||project.revision!==file.revision||project.tree!==file.tree||!project.files.some(f=>f.path===file.path&&f.blob===file.blob))return null
 const body={schema:'ourstudio.dojo-source-leaf.v1' as const,dojoId:pair.dojoId,neoId:pair.neoId,jobId,axiomSourcePin:AXIOM_SOURCE_PIN,workerSha256,implementation:'ourstudio-deterministic-source-adapter' as const,canonicalSourceModel:'unavailable' as const,revision:file.revision,tree:file.tree,path:file.path,blob:file.blob,beforeSha256:execution.beforeSha256,afterSha256:execution.afterSha256,compiledSha256:execution.compiledSha256,compiler:'esbuild-module-transform' as const,graph:[{id:'dojo:plan',actor:'Dojo',status:'complete'},{id:'neo:source-leaf',actor:'Neo adapter',status:'complete'},{id:'axiom:source-code-model',actor:'Axiom',status:'unavailable'},{id:'verify:literal-and-digest',actor:'Verifier',status:'complete'},{id:'check:module-transform',actor:'Compiler',status:'complete'},{id:'check:whole-project',actor:'Compiler',status:'unavailable'},{id:'owner:proposal',actor:'Owner',status:'pending'}] as DojoSourceReceipt['graph'],status:'checked-not-applied' as const}
 return {...body,id:digest(JSON.stringify(body))}
 }finally{active.delete(port)}
}
