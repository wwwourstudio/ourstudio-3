import {isOwnerLocalMotionOrigin,ownerLocalSessionToken} from './localMotionClient'
import {clearOwnerLocalSession} from './localMotionSession'
import {localMotionSha,type LocalMotionRevision} from './localMotionReceipt'
import {TUTORIAL_GRAPH,verifyTutorialReceipt} from './localTutorialReceipt'
export async function discoverOwnerLocalTutorial(){
 if(!isOwnerLocalMotionOrigin())return false
 try{
  const r=await fetch('/api/owner-local-dojo/tutorial/status',{cache:'no-store'})
  const x=r.ok?await r.json():null
  return x?.available===true&&x?.scope==='owner-local-operator-only'&&x?.fixture==='owned-learning-procedure-v1'&&x?.productionAuthorized===false
 }catch{return false}
}
export async function executeOwnerLocalTutorial(revision:LocalMotionRevision,code?:string){
 if(!isOwnerLocalMotionOrigin()||(code&&! /^[a-f0-9]{64}$/.test(code)))throw Error('Explicit local pairing required.')
 const token=await ownerLocalSessionToken(revision,code),siteDigest=await localMotionSha(revision.serializedSite)
 const boundRevision={projectId:revision.projectId,version:revision.version,siteDigest}
 const r=await fetch('/api/owner-local-dojo/tutorial/run',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({graph:TUTORIAL_GRAPH,...boundRevision})})
 if(!r.ok){if(r.status===403)clearOwnerLocalSession();throw Error('Local pairing or learning fixture could not be verified.')}
 return verifyTutorialReceipt(await r.json(),boundRevision)
}

/** Independent, two-worker reviewed fragment qualification; no execution or publish grant. */
import type {ReviewedShaderInput,ReviewedShaderPin,ReviewedShaderScope,ShaderFrameWitness} from './localTutorialReceipt'
export type ReviewedShaderQualification={schema:'ourstudio.shader-visual-qualification.v1';scope:ReviewedShaderScope;siteDigest:string;sourcePin:ReviewedShaderPin;normalizedSha256:string;controls:ReviewedShaderInput['controls'];witnesses:ShaderFrameWitness[];verifierWitnessDigest:string;localPreviewOnly:true;sourceChanged:false;publishAuthorized:false;receiptDigest:string}
export type ReviewedShaderQualificationPorts={current:()=>boolean;readScope:()=>Promise<{scope:ReviewedShaderScope;siteDigest:string;permission:'local-preview';approvedDeviceCompute:boolean}|null>;readReviewedPin:(pin:ReviewedShaderPin,signal:AbortSignal)=>Promise<ReviewedShaderPin|null>}
export async function qualifyReviewedShaderPreview(input:ReviewedShaderInput,ports:ReviewedShaderQualificationPorts,signal:AbortSignal):Promise<ReviewedShaderQualification>{
 const [shader,pool,matrix,protocol]=await Promise.all([import('./localTutorialReceipt'),import('./neoWorkerPool'),import('./localMatrixPolicy'),import('./releaseProtocol')]),check=()=>{if(signal.aborted||!ports.current())throw Error('Owner/project/revision or local compute approval changed.')};check()
 if(!shader.validReviewedShaderInput(input)||await protocol.sha256(input.text)!==input.sourcePin.normalizedSha256)throw Error('Exact reviewed bounded shader text required.')
 const request=structuredClone(input);Object.freeze(request.scope);Object.freeze(request.sourcePin.dependencies);Object.freeze(request.sourcePin);Object.freeze(request.controls);Object.freeze(request)
 const fresh=async()=>{check();const scope=await ports.readScope(),pin=await ports.readReviewedPin(request.sourcePin,signal);check();if(!scope||scope.permission!=='local-preview'||scope.approvedDeviceCompute!==true||protocol.canonicalJson(scope.scope)!==protocol.canonicalJson(request.scope)||scope.siteDigest!==request.siteDigest||!pin||protocol.canonicalJson(pin)!==protocol.canonicalJson(request.sourcePin))throw Error('Current exact source/license review and local-device approval required.')}
 await fresh()
 const result=await matrix.withLocalMatrixLease(async()=>{const observe=async()=>{await fresh();const requestId=crypto.randomUUID(),witness=await pool.runDisposableNeoWorker<ShaderFrameWitness[]>({createWorker:()=>new Worker(new URL('./neoTutorialReference.worker.ts',import.meta.url),{type:'module',name:'Neo reviewed fragment evidence'}),requestId,payload:{kind:'shader-observation',requestId,input:request},deadlineMs:6000,signal,errorMessage:'Local shader verification unavailable or blocked.',extractResult:d=>d.result as ShaderFrameWitness[]|undefined});check();if(!shader.validShaderWitnesses(witness))throw Error('Exact independently rendered frame witness required.');return witness};const first=await observe(),second=await observe();if(protocol.canonicalJson(first)!==protocol.canonicalJson(second))throw Error('Independent shader render replay differed. No qualified receipt.');await fresh();return first})
 const body={schema:'ourstudio.shader-visual-qualification.v1' as const,scope:request.scope,siteDigest:request.siteDigest,sourcePin:request.sourcePin,normalizedSha256:request.sourcePin.normalizedSha256,controls:request.controls,witnesses:result,verifierWitnessDigest:await protocol.sha256(protocol.canonicalJson(result)),localPreviewOnly:true as const,sourceChanged:false as const,publishAuthorized:false as const};await fresh();return {...body,receiptDigest:await protocol.sha256(protocol.canonicalJson(body))}
}

/** Recheck exact retained qualification after reload; receipt alone grants no use. */
export async function verifyReviewedShaderQualification(input:ReviewedShaderInput,receipt:unknown,ports:ReviewedShaderQualificationPorts,signal:AbortSignal):Promise<boolean>{try{const protocol=await import('./releaseProtocol'),shader=await import('./localTutorialReceipt');if(!shader.validReviewedShaderInput(input)||!receipt||typeof receipt!=='object'||Array.isArray(receipt)||Object.keys(receipt).sort().join(',')!=='controls,localPreviewOnly,normalizedSha256,publishAuthorized,receiptDigest,schema,scope,siteDigest,sourceChanged,sourcePin,verifierWitnessDigest,witnesses')return false;const r=receipt as ReviewedShaderQualification,{receiptDigest,...body}=r;if(!shader.validShaderWitnesses(r.witnesses)||!shader.shaderHash(r.verifierWitnessDigest)||r.verifierWitnessDigest!==await protocol.sha256(protocol.canonicalJson(r.witnesses))||!shader.shaderHash(receiptDigest)||receiptDigest!==await protocol.sha256(protocol.canonicalJson(body))||r.schema!=='ourstudio.shader-visual-qualification.v1'||r.localPreviewOnly!==true||r.sourceChanged!==false||r.publishAuthorized!==false||protocol.canonicalJson(r.scope)!==protocol.canonicalJson(input.scope)||r.siteDigest!==input.siteDigest||protocol.canonicalJson(r.sourcePin)!==protocol.canonicalJson(input.sourcePin)||r.normalizedSha256!==input.sourcePin.normalizedSha256||protocol.canonicalJson(r.controls)!==protocol.canonicalJson(input.controls))return false;return protocol.canonicalJson(await qualifyReviewedShaderPreview(input,ports,signal))===protocol.canonicalJson(r)}catch{return false}}
