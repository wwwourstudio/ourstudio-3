import {validOwnerRevocationRequest,readOwnerRevocationReceipt,type OwnerRevocationRequest} from './ownerRevocationContract'
import {validMixedSourceCompileReceipt,type MixedSourceAssembly} from './mixedSourceAssembly'
import {validCompiledHomeRequest,readCompiledHomePreview,type CompiledHomePreviewRequest} from './compiledHomePreviewContract'
import {validNewModuleCandidate,validNewModuleReceipt,newModuleIdentity,type NewModuleCandidate} from './sourceModuleCreation'
import {digestSource} from './browserSystemSource'
import {validLeafCandidate,validLeafCompileReceipt,leafCandidateIdentity,type LeafCandidate} from './dojoSourceLeafPlan'
import {validSourceLocatorResult,validSourceLocatorRequest,sourceLocatorIdentity,type SourceLocatorRequest,type SourceLocatorResult} from './dojoSourceLabelRequest'
import {gitHash} from './protectedSystemProject'
import {validSourceDiagnostics,type OwnerSourceDiagnostics} from './ownerSourceDiagnostics'
import type {User} from 'firebase/auth'
import {auth} from './firebase'
import {ownerCiImportRecipe,ownerCiStaticRecipe,ownerCiClassRecipe,matchingOwnerCiRecipe,ownerCiRequestIdentity,validOwnerCiDispatchRequest,type OwnerCiDispatchRequest} from './ownerSourceCi'
import {ownerCiImportPath} from './ownerCiImport'
import type {SourceLabelRequest} from './dojoSourceLabelRequest'
import {sourcePublishId,readExactSourcePublish,validOwnerSourcePublishRequest,ownerSourcePublishReservationQuery,readExactSourcePublishAbsence,type OwnerSourcePublishReservationRead,type OwnerSourcePublishRequest,type OwnerSourcePublishRun} from './ownerSourcePublish'
import type {OwnerCiRun} from './server/githubOwnerCi'
const endpoint='http://127.0.0.1:8796/api/admin/source-ci'
const validStates=['reserved','accepted-not-confirmed','queued','running','checks-passed','checks-failed','candidate-branch-verified','unknown']
function requestFromRun(x:OwnerCiRun):OwnerCiDispatchRequest|null{const r={recipe:x.recipe,base:x.base,...(x.label!==undefined?{label:x.label}:{}),...(x.path!==undefined?{path:x.path}:{}),...(x.candidateBranch!==undefined?{candidateBranch:x.candidateBranch}:{})};return validOwnerCiDispatchRequest(r)?r:null}
async function exactRequestId(r:OwnerCiDispatchRequest){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ownerCiRequestIdentity(r)));return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')}
function readRun(raw:unknown,base:string,requestId?:string):OwnerCiRun|null{if(!raw||typeof raw!=='object')return null;const x=raw as OwnerCiRun;if(x.schema!=='ourstudio.owner-ci-run.v1'||!requestFromRun(x)||x.base!==base||!/^[a-f0-9]{64}$/.test(x.requestId)||requestId&&x.requestId!==requestId||!validStates.includes(x.state))return null;if(x.candidateBranch!==undefined&&x.candidateBranch!==true)return null;if(x.state==='candidate-branch-verified'?(x.candidateBranch!==true||x.branch!=='dojo/source-'+x.requestId.slice(0,32)||typeof x.commit!=='string'||!/^[a-f0-9]{40}$/.test(x.commit)):x.branch!==undefined||x.commit!==undefined)return null;const proved=['queued','running','checks-passed','checks-failed','candidate-branch-verified'].includes(x.state);if(proved?(!Number.isSafeInteger(x.runId)||Number(x.runId)<=0||x.url!=='https://github.com/wwwourstudio/ourstudio-3/actions/runs/'+x.runId):x.runId!==undefined||x.url!==undefined)return null;return x}
async function request(user:User,path:string,init:RequestInit,signal?:AbortSignal){if(typeof location==='undefined'||location.origin!=='https://ourstudio.world'||auth.currentUser!==user||!user.emailVerified||signal?.aborted)throw Error('Owner session unavailable.');const claims=await user.getIdTokenResult();if(auth.currentUser!==user||claims.claims.platformAdmin!==true||signal?.aborted)throw Error('Owner session unavailable.');const bounded=signal?AbortSignal.any([signal,AbortSignal.timeout(55000)]):AbortSignal.timeout(55000);const result=await fetch(endpoint+path,{...init,headers:{Authorization:'Bearer '+claims.token,...(init.body?{'Content-Type':'application/json'}:{})},cache:'no-store',credentials:'omit',mode:'cors',redirect:'error',signal:bounded});if(auth.currentUser!==user||signal?.aborted)throw Error('Owner session changed.');return result}
// Recover only the deterministic exact reservation after uncertain dispatch. No POST.
export async function pendingOwnerCiRun(label:SourceLabelRequest,base:string):Promise<OwnerCiRun|null>{const body={recipe:label.kind==='className'?ownerCiClassRecipe:ownerCiStaticRecipe,base,label,candidateBranch:true as const};return validOwnerCiDispatchRequest(body)?{schema:'ourstudio.owner-ci-run.v1',...body,requestId:await exactRequestId(body),state:'unknown'}:null}
export async function pendingOwnerCiImportRun(path:string,base:string):Promise<OwnerCiRun|null>{const body={recipe:ownerCiImportRecipe,base,path,candidateBranch:true as const};return validOwnerCiDispatchRequest(body)?{schema:'ourstudio.owner-ci-run.v1',...body,requestId:await exactRequestId(body),state:'unknown'}:null}
/** Only exact typed recipe triggers one dispatch. No fallback to Mac pairing or raw prompt submission. */
async function dispatchExact(user:User,selection:{recipe:typeof ownerCiStaticRecipe|typeof ownerCiClassRecipe;label:SourceLabelRequest}|{recipe:typeof ownerCiImportRecipe;path:string},signal?:AbortSignal,explicitCandidateBranch?:true,expectedBase?:string):Promise<OwnerCiRun|null>{let status:Response;try{status=await request(user,'',{method:'GET'},signal)}catch{return null}if(!status.ok)return null;const x=await status.json(),body={...selection,base:x.base,...(explicitCandidateBranch===true?{candidateBranch:true as const}:{})};if(x.enabled!==true||!validOwnerCiDispatchRequest(body))return null;if(expectedBase!==undefined&&body.base!==expectedBase)throw Error('Main changed. Refresh source and prepare the candidate again.');const rid=await exactRequestId(body),response=await request(user,'',{method:'POST',body:JSON.stringify(body)},signal);if(response.status!==202)throw Error('Source dispatch not confirmed. Do not retry automatically.');const result=readRun(await response.json(),body.base,rid),bound=result&&requestFromRun(result);if(!result||!bound||ownerCiRequestIdentity(bound)!==ownerCiRequestIdentity(body))throw Error('Source dispatch readback not confirmed. Do not retry automatically.');return result}
export async function dispatchOwnerCi(user:User,label:SourceLabelRequest,signal?:AbortSignal,explicitCandidateBranch?:true,expectedBase?:string){return matchingOwnerCiRecipe(label)?dispatchExact(user,{recipe:label.kind==='className'?ownerCiClassRecipe:ownerCiStaticRecipe,label},signal,explicitCandidateBranch,expectedBase):null}
export async function dispatchOwnerCiImport(user:User,path:string,signal?:AbortSignal,explicitCandidateBranch?:true,expectedBase?:string){return ownerCiImportPath(path)?dispatchExact(user,{recipe:ownerCiImportRecipe,path},signal,explicitCandidateBranch,expectedBase):null}
export async function readOwnerCiRun(user:User,run:OwnerCiRun,signal?:AbortSignal){if(!readRun(run,run.base))return null;const bound=requestFromRun(run);if(!bound||await exactRequestId(bound)!==run.requestId)return null;const response=await request(user,'/run?base='+encodeURIComponent(run.base)+'&requestId='+encodeURIComponent(run.requestId),{method:'GET'},signal);if(!response.ok)return null;const result=readRun(await response.json(),run.base,run.requestId),current=result&&requestFromRun(result);return result&&current&&ownerCiRequestIdentity(current)===ownerCiRequestIdentity(bound)?result:null}

export async function checkOwnerSourcePublish(user:User,r:OwnerSourcePublishRequest,signal:AbortSignal):Promise<OwnerSourcePublishRun|null>{
 const response=await request(user,'/publish?publishId='+await sourcePublishId(r),{method:'GET'},signal);if(response.status===404)return null;if(!response.ok)throw Error('Source publish status unavailable.');const result=await readExactSourcePublish(await response.json(),r);if(!result)throw Error('Source publication readback not confirmed.');return result
}
export async function publishOwnerSource(user:User,r:OwnerSourcePublishRequest,signal:AbortSignal,beforeDispatch?:()=>Promise<void>):Promise<OwnerSourcePublishRun>{
 if(!validOwnerSourcePublishRequest(r))throw Error('Exact candidate required.');const existing=await checkOwnerSourcePublish(user,r,signal);if(existing)return existing
 if(beforeDispatch)await beforeDispatch();if(signal.aborted)throw Error('Publication scope changed. No publication requested.')
 const response=await request(user,'/publish',{method:'POST',body:JSON.stringify(r)},signal);if(response.status!==202)throw Error('Source publication not confirmed; check existing progress.');const result=await readExactSourcePublish(await response.json(),r);if(!result)throw Error('Source publication not confirmed; check existing progress.');return result
}

export async function runOwnerSourceDiagnostics(user:User,signal:AbortSignal):Promise<OwnerSourceDiagnostics>{const response=await request(user,'/diagnostics',{method:'GET'},signal);if(!response.ok){if(response.status===409){const {sourceAuditFailureMessage}=await import('./ownerSourceDiagnostics'),raw=await response.json().catch(()=>null);if(auth.currentUser!==user||signal.aborted)throw Error('Owner session changed.');throw Error(sourceAuditFailureMessage(raw)??'Source audit blocked · The local runner did not provide a recognized failure stage. No source changed.')}if(response.status===429)throw Error('Source audit already running or in its cooldown. No source changed.');throw Error('The owner-local source diagnostic runner is unavailable. No source changed.');}const result=await response.json();if(!validSourceDiagnostics(result))throw Error('Invalid source diagnostic receipt. No source changed.');return result}

export async function readOwnerSourceMain(user:User,signal:AbortSignal):Promise<string>{const response=await request(user,'',{method:'GET'},signal);if(!response.ok)throw Error('The local source runner is not available.');const x=await response.json();if(x?.enabled!==true||!gitHash(x.base))throw Error('Exact GitHub main could not be verified.');return x.base}

export async function locateOwnerSource(user:User,query:SourceLocatorRequest,signal:AbortSignal):Promise<SourceLocatorResult>{if(!validSourceLocatorRequest(query))throw Error('Exact quoted static label or class required.');const response=await request(user,'/locate',{method:'POST',body:JSON.stringify(query)},signal);if(!response.ok)throw Error('Exact local source lookup unavailable. No source changed.');const result=await response.json(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(sourceLocatorIdentity(query)))),x=>x.toString(16).padStart(2,'0')).join('');if(!validSourceLocatorResult(result)||result.requestId!==hash)throw Error('Source lookup receipt not verified.');return result}

export async function qualifyOwnerSourceLeaves(user:User,candidate:LeafCandidate,signal:AbortSignal){
 if(!validLeafCandidate(candidate)||candidate.schema==='ourstudio.source-leaf-candidate.v2'&&candidate.ownerScope!==Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(user.uid))),n=>n.toString(16).padStart(2,'0')).join(''))throw Error('Exact owner-scoped source leaf candidate required.')
 let response:Response;try{response=await request(user,'/qualify-leaves',{method:'POST',body:JSON.stringify(candidate)},signal)}catch(error){if(!signal.aborted&&error instanceof DOMException&&error.name==='TimeoutError')throw Error('Exact candidate compiler request timed out after 55 seconds. No verified compiler receipt received. Keep the candidate blocked; retry the exact candidate only when the compiler is ready.');throw error}if(!response.ok)throw Error(candidate.schema==='ourstudio.source-leaf-candidate.v2'&&response.status===400?'Multi-batch local compiler support is unavailable or the complete candidate was rejected. No partial compilation or source change.':'Local exact leaf qualification unavailable; no source changed.')
 const r=await response.json(),id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(leafCandidateIdentity(candidate)))),n=>n.toString(16).padStart(2,'0')).join('')
 if(!validLeafCompileReceipt(r)||r.revision!==candidate.revision||r.tree!==candidate.tree||r.candidateDigest!==id)throw Error('Compiler receipt not bound to this exact candidate.')
 return r
}

export async function qualifyOwnerModuleCreation(user:User,candidate:NewModuleCandidate,reviewDigest:string,signal:AbortSignal){
 const sha=(s:string)=>digestSource('SHA-256',new TextEncoder().encode(s))
 if(!validNewModuleCandidate(candidate)||candidate.ownerScope!==await sha(user.uid)||reviewDigest!==await sha(newModuleIdentity(candidate)))throw Error('Exact reviewed module candidate required.')
 const response=await request(user,'/qualify-module',{method:'POST',body:JSON.stringify({candidate,reviewDigest,explicit:true})},signal)
 if(!response.ok)throw Error('Owner-local module compiler unavailable or rejected this exact candidate. No source changed.')
 const r=await response.json()
 if(!validNewModuleReceipt(r,candidate,reviewDigest))throw Error('Module compiler receipt not bound to the reviewed candidate.')
 return r
}

/** Explicit owner-local static preview only; no fallback or source publication. */
export async function previewOwnerCompiledHome(user:User,input:CompiledHomePreviewRequest,signal:AbortSignal){if(!await validCompiledHomeRequest(user.uid,input))throw Error('Exact graph-bound clean Home candidate required.');const response=await request(user,'/preview-home',{method:'POST',body:JSON.stringify(input)},signal);if(!response.ok)throw Error(response.status===409?'No qualified exact Home visual change. No source changed.':'Exact owner-local compiled Home preview unavailable. No source changed.');const artifact=await readCompiledHomePreview(await response.json(),input);if(!artifact)throw Error('Compiled preview receipt not bound to exact candidate.');return artifact}

/** Explicit reviewed exact mixed candidate, existing authorized owner loopback only. */
export async function qualifyOwnerMixedSource(user:User,assembly:MixedSourceAssembly,signal:AbortSignal){const response=await request(user,'/qualify-mixed',{method:'POST',body:JSON.stringify({explicit:true,reviewDigest:assembly.digest,assembly})},signal);if(!response.ok)throw Error(response.status===409?'Exact mixed candidate could not qualify. No source changed.':'Owner-local mixed compiler is unavailable or not enabled. No source changed.');const receipt=await response.json();if(!validMixedSourceCompileReceipt(receipt,assembly))throw Error('Mixed compiler receipt did not match exact reviewed candidate.');return receipt}

/** Optional read-only paged source endpoint; never fall back to a giant v1 diagnostic payload. */
export async function openOwnerSourceInventory(user:User,signal:AbortSignal,current:()=>boolean){
 const boundedJson=async(response:Response,max:number)=>{if(!response.body)throw Error('Source inventory body unavailable.');const reader=response.body.getReader(),parts:Uint8Array[]=[];let size=0;try{for(;;){const r=await reader.read();if(r.done)break;size+=r.value.byteLength;if(size>max)throw Error('Source inventory exceeds bounded response capacity.');parts.push(r.value)}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}const bytes=new Uint8Array(size);let n=0;for(const p of parts){bytes.set(p,n);n+=p.length}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}
 const response=await request(user,'/inventory-index',{method:'GET'},signal);if(!response.ok)throw Error(response.status===403||response.status===404?'Paged source inventory is not enabled in the authorized local runtime.':'Exact owner source inventory is unavailable or busy.');const envelope=await boundedJson(response,12_001_000);if(!envelope||envelope.schema!=='ourstudio.owner-source-inventory-index.v1'||!Number.isSafeInteger(envelope.expiresAt)||envelope.expiresAt<=Date.now()||envelope.expiresAt>Date.now()+125000||!current()||signal.aborted)throw Error('Pinned source inventory envelope expired or unavailable.')
 const m=await import('./browserSourceInventoryPager'),pager=await m.openBrowserSourceInventoryPager(envelope.index,envelope.pin,async(pageRequest,s)=>{const p=await request(user,'/inventory-page',{method:'POST',body:JSON.stringify(pageRequest)},s);if(!p.ok)throw Error('Exact source inventory page unavailable or expired. Open a fresh inventory.');return boundedJson(p,100_000)},{current:()=>current()&&!signal.aborted&&Date.now()<envelope.expiresAt,maxResidentPages:8,maxInflight:2});return {...pager,expiresAt:envelope.expiresAt}
}

export async function synthesizeOwnerSourceStyle(user:User,query:import('./sourceStyleSynthesis').SourceStyleQuery,signal:AbortSignal){const {validSourceStyleQuery,validSourceStyleReceipt}=await import('./sourceStyleSynthesis');if(!validSourceStyleQuery(query))throw Error('Exact typed font-size request required.');const response=await request(user,'/synthesize-style',{method:'POST',body:JSON.stringify(query)},signal);if(!response.ok)throw Error('Owner-local source style synthesis unavailable or unsupported. No worker assigned.');const receipt=await response.json();if(!validSourceStyleReceipt(receipt,query))throw Error('Invalid exact source synthesis receipt.');return receipt}

/** Current protected owner read-only provider observation, not an authorization grant. */
export async function observeOwnerRevocation(user:User,input:OwnerRevocationRequest,signal:AbortSignal){
 if(!validOwnerRevocationRequest(input))throw Error('Exact owner revocation challenge required.')
 const response=await request(user,'/revocation',{method:'POST',body:JSON.stringify(input)},signal)
 if(!response.ok){let state:unknown;try{state=(await response.json())?.status}catch{/* invalid or unavailable */}throw Error(response.status===403&&state==='revoked'?'Current owner session is revoked. Sign in again before continuing.':response.status===403&&state==='denied'?'Current owner authorization was denied.':'Current owner revocation could not be verified. No receipt or authorization granted.')}
 const receipt=await readOwnerRevocationReceipt(user.uid,input,await response.json());if(!receipt)throw Error('Exact current revocation receipt unavailable.');return receipt
}

/** A legacy/generic 404 is not proof of absence. Only the exact owner journal
 * result can enable an explicitly reviewed new branch dispatch. */
export type OwnerCiReservationRead={kind:'absent'}|{kind:'existing';run:OwnerCiRun}|{kind:'unavailable'}
export async function readOwnerCiReservation(user:User,run:OwnerCiRun,signal:AbortSignal):Promise<OwnerCiReservationRead>{
 if(!readRun(run,run.base))return {kind:'unavailable'};const bound=requestFromRun(run)
 if(!bound||await exactRequestId(bound)!==run.requestId)return {kind:'unavailable'}
 try{const response=await request(user,'/run?base='+encodeURIComponent(run.base)+'&requestId='+encodeURIComponent(run.requestId),{method:'GET'},signal)
 if(response.status===404){const x=await response.json();return x&&Object.keys(x).sort().join(',')==='base,requestId,reservation,schema'&&x.schema==='ourstudio.owner-ci-run-absence.v1'&&x.base===run.base&&x.requestId===run.requestId&&x.reservation==='absent'?{kind:'absent'}:{kind:'unavailable'}}
 if(!response.ok)return {kind:'unavailable'}
 const result=readRun(await response.json(),run.base,run.requestId),current=result&&requestFromRun(result)
 return result&&current&&ownerCiRequestIdentity(current)===ownerCiRequestIdentity(bound)?{kind:'existing',run:result}:{kind:'unavailable'}
 }catch{return {kind:'unavailable'}}
}

/** Strict automatic-release readback only. Older runtimes or generic 404s
 * fail closed; this function never sends a publish POST. */
export async function readOwnerSourcePublishReservation(user:User,r:OwnerSourcePublishRequest,signal:AbortSignal):Promise<OwnerSourcePublishReservationRead>{
 const current=()=>auth.currentUser===user&&user.emailVerified&&!signal.aborted
 if(!validOwnerSourcePublishRequest(r)||!current())return {kind:'unavailable'}
 try{
  const pid=await sourcePublishId(r),response=await request(user,'/publish?'+ownerSourcePublishReservationQuery(r,pid),{method:'GET'},signal)
  if(response.status===404){const absence=await readExactSourcePublishAbsence(await response.json(),r);return absence&&current()?{kind:'absent',publishId:absence.publishId}:{kind:'unavailable'}}
  if(!response.ok)return {kind:'unavailable'}
  const saved=await readExactSourcePublish(await response.json(),r);return saved&&current()?{kind:'existing',run:saved}:{kind:'unavailable'}
 }catch{return {kind:'unavailable'}}
}
