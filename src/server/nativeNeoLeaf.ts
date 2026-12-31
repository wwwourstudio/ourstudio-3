import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {lstat,readFile,realpath,mkdtemp,writeFile,rm} from 'node:fs/promises'
import {isAbsolute,resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
const sha=(v:string|Buffer)=>createHash('sha256').update(v).digest('hex')
const hex=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9:_-]{1,128}$/.test(v)
const obj=(v:unknown):v is Record<string,unknown>=>Boolean(v&&typeof v==='object'&&!Array.isArray(v))
const keys=(v:Record<string,unknown>,names:string)=>Object.keys(v).sort().join(',')===names
const finiteState=(v:unknown):v is number[]=>Array.isArray(v)&&v.length===6&&v.every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1)
const limit=(v:unknown,n:number):v is string=>typeof v==='string'&&!v.includes('\0')&&Buffer.byteLength(v)<=n&&Buffer.from(v,'utf8').toString('utf8')===v
const CANONICAL='c2cbb6109e4cbb66a634839ea9ac7df28638344c'
export const NATIVE_NEO_CAPABILITIES=['canonical-teacher-plan','exact-source-replacement'] as const
type Scope={taskId:string;leafId:string;attemptId:string;sourceRevision:string}
type NativeSpec={executable:string;sha256:string}
type RunOptions={isCurrent:()=>boolean;signal:AbortSignal}
type TeacherInput={kind:'canonical-teacher-plan';state:number[]}
type SourceInput={kind:'exact-source-replacement';base:string;candidate:string;before:string;after:string;baseSha256:string;candidateSha256:string}
export type NativeNeoRequest=TeacherInput|SourceInput
export type NativeNeoReceipt={schema:'ourstudio.native-neo-leaf.v1';scope:Scope;kind:NativeNeoRequest['kind'];implementationSha256:string;inputSha256:string;outputSha256:string;output:Record<string,unknown>;productionAuthorized:false;receiptSha256:string}
const scopeOk=(s:unknown):s is Scope=>obj(s)&&keys(s,'attemptId,leafId,sourceRevision,taskId')&&id(s.taskId)&&id(s.leafId)&&id(s.attemptId)&&typeof s.sourceRevision==='string'&&/^[a-f0-9]{40,64}$/.test(s.sourceRevision)
const current=(o:RunOptions)=>!o.signal.aborted&&o.isCurrent()
function refuse():never{throw Error('Local native Neo leaf unavailable or verification refused.')}
async function inspect(s:NativeSpec){
 if(!isAbsolute(s.executable)||resolve(s.executable)!==s.executable||!hex(s.sha256)||await realpath(s.executable)!==s.executable)refuse()
 const f=await lstat(s.executable)
 if(!f.isFile()||f.isSymbolicLink()||(f.mode&0o022)!==0||(f.mode&0o100)===0||f.size<1||f.size>64*1024*1024||typeof process.getuid==='function'&&f.uid!==process.getuid())refuse()
 if(sha(await readFile(s.executable))!==s.sha256)refuse()
}
async function invoke(s:NativeSpec,args:string[],dir:string,o:RunOptions):Promise<Record<string,unknown>>{
 if(!current(o))refuse();await inspect(s);if(!current(o))refuse()
 const out=await new Promise<string>((ok,bad)=>{
  let complete=false,output='',errors=0
  const child=spawn(s.executable,args,{cwd:dir,env:{PATH:'/usr/bin:/bin',LANG:'C',LC_ALL:'C'},shell:false,stdio:['ignore','pipe','pipe'],windowsHide:true})
  const finish=(success:boolean)=>{if(complete)return;complete=true;clearTimeout(timer);clearInterval(poll);o.signal.removeEventListener('abort',abort);if(!success){child.kill('SIGKILL');bad(Error('Native leaf refused.'))}else ok(output)}
  const abort=()=>finish(false)
  const timer=setTimeout(abort,10_000)
  const poll=setInterval(()=>{if(!current(o))abort()},50)
  o.signal.addEventListener('abort',abort,{once:true})
  if(!current(o))abort()
  child.stdout.on('data',(b:Buffer)=>{output+=b.toString('utf8');if(Buffer.byteLength(output)>16_384)abort()})
  child.stderr.on('data',(b:Buffer)=>{errors+=b.length;if(errors>16_384)abort()})
  child.once('error',abort);child.once('close',(code,signal)=>finish(code===0&&!signal))
 })
 await inspect(s);if(!current(o))refuse()
 const lines=out.trim().split('\n'),results=lines.filter(l=>l.startsWith('RESULT '));if(results.length!==1||lines.some(l=>!l.startsWith('RESULT ')&&!/^adapter="[^"]{1,128}"; backend=Metal$/.test(l)))refuse()
 let value:unknown;try{value=JSON.parse(results[0].slice(7))}catch{return refuse()}if(!obj(value))refuse();return value
}
function teacherOutput(result:Record<string,unknown>,state:number[]){
 if(!keys(result,'action,authority,backend,dispatches,maxFullError,maxLayerError,measured_state,predicted_states,productionAuthorized,scores,sourceCommit,status,subject')||
 result.status!=='proposal'||result.authority!=='proposal-only'||result.productionAuthorized!==false||result.sourceCommit!==CANONICAL||result.backend!=='native-rust-wgpu-metal'||result.dispatches!==7||
 !finiteState(result.measured_state)||result.measured_state.some((v,i)=>v!==state[i])||!Array.isArray(result.predicted_states)||result.predicted_states.length!==3||result.predicted_states.some(a=>!Array.isArray(a)||a.length!==6||a.some(n=>typeof n!=='number'||!Number.isFinite(n)))||
 !Array.isArray(result.scores)||result.scores.length!==3||result.scores.some(n=>typeof n!=='number'||!Number.isFinite(n))||
 !Number.isInteger(result.action)||Number(result.action)<0||Number(result.action)>2||result.subject!==['Nat','Int','Bool'][Number(result.action)]||
 [result.maxFullError,result.maxLayerError].some(e=>typeof e!=='number'||!Number.isFinite(e)||e<0||e>2e-5))refuse()
 const predictions=result.predicted_states as number[][],scores=result.scores as number[]
 const clip=(n:number)=>Math.max(0,Math.min(1,n))
 const expected=predictions.map(p=>p.slice(0,3).reduce((a,b)=>a+clip(b),0)/3+p.slice(3).reduce((a,b)=>a+clip(b),0)/12)
 if(expected.some((v,i)=>Math.abs(v-scores[i])>1e-10)||scores.reduce((i,n,j)=>n>scores[i]?j:i,0)!==result.action)refuse()
}
function sourceScope(input:SourceInput){
 if(!limit(input.base,262144)||!limit(input.candidate,262144)||!limit(input.before,4096)||!limit(input.after,4096)||!input.before||input.before===input.after||!hex(input.baseSha256)||!hex(input.candidateSha256)||sha(input.base)!==input.baseSha256||sha(input.candidate)!==input.candidateSha256)refuse()
 const old=Buffer.from(input.base),needle=Buffer.from(input.before),pos=old.indexOf(needle)
 if(pos<0||old.indexOf(needle,pos+1)>=0||!Buffer.concat([old.subarray(0,pos),Buffer.from(input.after),old.subarray(pos+needle.length)]).equals(Buffer.from(input.candidate)))refuse()
 return pos
}
/** Explicit operator-only adapter. No authority issuance, network, background job, shell,
 * source write, compile, publication or learned website model. Use only from the existing
 * authenticated, scoped local request with an AbortSignal tied to its lifetime. */
export function createNativeNeoLeaf(spec:NativeSpec){
 let busy=false
 const pin=Object.freeze({...spec})
 return {async run(scope:Scope,request:NativeNeoRequest,options:RunOptions):Promise<NativeNeoReceipt>{
  if(busy||!scopeOk(scope)||!obj(request)||!current(options))refuse()
  const s={...scope};busy=true;let dir:string|undefined
  try{
   let result:Record<string,unknown>,inputSha256:string
   if(request.kind==='canonical-teacher-plan'&&keys(request,'kind,state')&&finiteState(request.state)){
    const state=[...request.state];inputSha256=sha(JSON.stringify({kind:request.kind,state}))
    dir=await realpath(await mkdtemp(join(tmpdir(),'ourstudio-native-neo-')))
    result=await invoke(pin,['--state',...state.map(String)],dir,options);teacherOutput(result,state)
   }else if(request.kind==='exact-source-replacement'&&keys(request,'after,base,baseSha256,before,candidate,candidateSha256,kind')){
    const input={...request},pos=sourceScope(input)
    inputSha256=sha(JSON.stringify({kind:input.kind,baseSha256:input.baseSha256,candidateSha256:input.candidateSha256,beforeSha256:sha(input.before),afterSha256:sha(input.after)}))
    dir=await realpath(await mkdtemp(join(tmpdir(),'ourstudio-native-neo-')))
    const files=['base','candidate','before','after'].map(x=>join(dir!,x))
    await Promise.all([input.base,input.candidate,input.before,input.after].map((v,i)=>writeFile(files[i],v,{mode:0o600,flag:'wx'})))
    result=await invoke(pin,['--verify-exact-replacement',...files,input.baseSha256,input.candidateSha256],dir,options)
    if(!keys(result,'afterSha256,authority,backend,baseSha256,beforeSha256,candidateSha256,changedByteOffset,occurrenceCount,productionAuthorized,status')||result.status!=='exact-change-checked'||result.authority!=='candidate-only'||result.productionAuthorized!==false||result.backend!=='native-rust-cpu'||result.occurrenceCount!==1||result.changedByteOffset!==pos||result.baseSha256!==input.baseSha256||result.candidateSha256!==input.candidateSha256||result.beforeSha256!==sha(input.before)||result.afterSha256!==sha(input.after))refuse()
   }else return refuse()
   if(!current(options))refuse()
   const outputSha256=sha(JSON.stringify(result))
   const body={schema:'ourstudio.native-neo-leaf.v1' as const,scope:s,kind:request.kind,implementationSha256:pin.sha256,inputSha256,outputSha256,output:result,productionAuthorized:false as const}
   return {...body,receiptSha256:sha(JSON.stringify(body))}
  }finally{if(dir)await rm(dir,{recursive:true,force:true});busy=false}
 }}
}
