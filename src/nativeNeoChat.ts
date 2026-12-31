const URL='http://127.0.0.1:8797/api/admin/native-neo/teacher'
const command=/^(?:please\s+)?(?:run\s+)?native\s+gpu\s+teacher\b/i
const exact=/^(?:please\s+)?(?:run\s+)?native\s+gpu\s+teacher\s*:\s*(.+)$/i
const decimal=/^(?:0(?:\.\d+)?|1(?:\.0+)?|\.\d+)$/
const hex=(x:unknown,n=64):x is string=>typeof x==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(x)
const obj=(x:unknown):x is Record<string,unknown>=>Boolean(x&&typeof x==='object'&&!Array.isArray(x))
const keys=(x:Record<string,unknown>,s:string)=>Object.keys(x).sort().join(',')===s
const hash=async(x:unknown)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x)))),v=>v.toString(16).padStart(2,'0')).join('')
export function nativeNeoTeacherIntent(text:string):{kind:'other'}|{kind:'clarify'}|{kind:'run';state:number[]}{
 const t=text.trim();if(!command.test(t))return {kind:'other'}
 const m=exact.exec(t);if(!m)return {kind:'clarify'}
 const fields=m[1].split(',').map(s=>s.trim());if(fields.length!==6||fields.some(s=>!decimal.test(s)||s.length>18))return {kind:'clarify'}
 const state=fields.map(Number);return state.every(x=>Number.isFinite(x)&&x>=0&&x<=1)?{kind:'run',state}:{kind:'clarify'}
}
export const nativeNeoTeacherHelp='Supply six measured student-state values from 0 to 1: “Native GPU teacher: value1, value2, value3, value4, value5, value6”. This runs the frozen Axiom teacher proposal, not a website build.'
export type NativeNeoChatResult={subject:string;action:number;dispatches:7;receiptSha256:string;maxFullError:number}
export async function runNativeNeoTeacher(state:number[],options:{getToken:()=>Promise<string>;isCurrent:()=>boolean;signal:AbortSignal}):Promise<NativeNeoChatResult>{
 if(location.origin!=='https://ourstudio.world'||document.visibilityState!=='visible'||!navigator.userActivation?.isActive||!options.isCurrent()||options.signal.aborted||state.length!==6||state.some(x=>!Number.isFinite(x)||x<0||x>1))throw Error('An active, signed-in OurStudio session is required.')
 const abort=new AbortController(),stop=()=>abort.abort(),visibility=()=>{if(document.visibilityState!=='visible')stop()}
 options.signal.addEventListener('abort',stop,{once:true});document.addEventListener('visibilitychange',visibility)
 const timeout=setTimeout(stop,40_000)
 const current=()=>!abort.signal.aborted&&options.isCurrent()&&document.visibilityState==='visible'
 try{
  const token=await options.getToken();if(!current())throw Error('Local GPU request stopped.')
  const request=async(path:string,body?:unknown)=>{const res=await fetch(URL+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)}),credentials:'omit',redirect:'error',cache:'no-store',signal:abort.signal})
   if(!res.ok)throw Error('The owner-local GPU proposal service is unavailable. No work was reported complete.')
   const raw:unknown=await res.json();if(!current())throw Error('Local GPU request stopped.');return raw
  }
  const status=await request('/status');if(!obj(status)||!keys(status,'available,revision')||status.available!==true||!hex(status.revision,40))throw Error('Exact local GPU revision unavailable.')
  const data=await request('',{explicit:true,revision:status.revision,state})
  if(!obj(data)||!keys(data,'implementationSha256,inputSha256,kind,output,outputSha256,productionAuthorized,receiptSha256,schema,scope')||data.schema!=='ourstudio.native-neo-leaf.v1'||data.kind!=='canonical-teacher-plan'||data.productionAuthorized!==false||!hex(data.implementationSha256)||!hex(data.inputSha256)||!hex(data.outputSha256)||!hex(data.receiptSha256)||!obj(data.scope)||!keys(data.scope,'attemptId,leafId,sourceRevision,taskId')||data.scope.taskId!=='training:axiom:teacher-plan'||data.scope.leafId!=='neo:canonical-teacher-plan'||data.scope.sourceRevision!==status.revision||typeof data.scope.attemptId!=='string'||!/^[a-f0-9-]{36}$/.test(data.scope.attemptId)||!obj(data.output))throw Error('Native GPU receipt refused.')
  const out=data.output
  if(out.status!=='proposal'||out.authority!=='proposal-only'||out.productionAuthorized!==false||out.backend!=='native-rust-wgpu-metal'||out.sourceCommit!=='c2cbb6109e4cbb66a634839ea9ac7df28638344c'||out.dispatches!==7||!Array.isArray(out.measured_state)||out.measured_state.length!==6||out.measured_state.some((x,i)=>x!==state[i])||!Number.isInteger(out.action)||Number(out.action)<0||Number(out.action)>2||out.subject!==['Nat','Int','Bool'][Number(out.action)]||typeof out.maxFullError!=='number'||!Number.isFinite(out.maxFullError)||out.maxFullError<0||out.maxFullError>2e-5)throw Error('Native GPU proposal refused.')
  const {receiptSha256,...body}=data
  if(await hash({kind:data.kind,state})!==data.inputSha256||await hash(out)!==data.outputSha256||await hash(body)!==receiptSha256||!current())throw Error('Native GPU receipt changed or request stopped.')
  return {subject:out.subject as string,action:Number(out.action),dispatches:7,receiptSha256,maxFullError:out.maxFullError}
 }catch(e){if(e instanceof TypeError)throw Error('Local GPU connection unavailable. If Chrome asks, allow local network access and retry; otherwise start the owner-local native Neo service.');throw e}
 finally{clearTimeout(timeout);options.signal.removeEventListener('abort',stop);document.removeEventListener('visibilitychange',visibility)}
}
