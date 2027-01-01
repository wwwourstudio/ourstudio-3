import {localChatRollupConnected,localChatRollupFetch} from '../adminLocalBridge'
import {bytesFromHex,ownerDigest,toHex} from './digests'
import {encodeNativeRollup} from './wire'
import {projectChatRollup} from './projection'
import {hex,type Request} from './types'
import type {NativeSnapshot} from './browserSnapshot'
import type {ChatRollup} from '../chatHistoryRollup'
export type NativeCapability={schema:'ourstudio.native-chat-rollup-capability.v1';available:true;ownerDigest:string;sourceRevision:string;expiresAt:number;implementationSha256:string;productionAuthorized:false}
export type NativeSession={capability:NativeCapability;snapshot:NativeSnapshot;indexDigest:string}
const unavailable=():never=>{throw Error('Native chat rollup unavailable.')}
const sha=async(v:Uint8Array)=>toHex(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(v))))
async function boundedJson(response:Response,max:number){
 if(!response.ok||!response.body)unavailable();const reader=response.body!.getReader(),chunks:Uint8Array[]=[];let n=0
 try{for(;;){const {value,done}=await reader.read();if(done)break;if(!value)continue;n+=value.length;if(n>max){await reader.cancel();unavailable()}chunks.push(value)}const bytes=new Uint8Array(n);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}finally{reader.releaseLock()}
}
export type NativeAccess={uid:string;getToken:()=>Promise<string>;current:()=>boolean;signal:AbortSignal}
function check(a:NativeAccess){if(a.signal.aborted||!a.current()||!localChatRollupConnected())unavailable()}
export async function nativeCapability(a:NativeAccess):Promise<NativeCapability>{
 check(a);const owner=await ownerDigest(a.uid),token=await a.getToken();check(a)
 const response=await localChatRollupFetch('/api/admin/native-chat-rollup/status',{method:'GET',headers:{Authorization:'Bearer '+token},signal:a.signal});const c=await boundedJson(response,4096);check(a)
 if(!c||c.schema!=='ourstudio.native-chat-rollup-capability.v1'||c.available!==true||c.ownerDigest!==owner||typeof c.sourceRevision!=='string'||!/^[a-f0-9]{40}$/.test(c.sourceRevision)||!hex(c.implementationSha256)||!Number.isSafeInteger(c.expiresAt)||c.expiresAt<=Date.now()||c.expiresAt>Date.now()+15*60_000||c.productionAuthorized!==false)unavailable()
 return c
}
function checkCap(a:NativeAccess,c:NativeCapability){check(a);if(Date.now()>=c.expiresAt)unavailable()}
async function nativeOperation(a:NativeAccess,c:NativeCapability,req:Request){
 checkCap(a,c);const expected=await projectChatRollup(req);checkCap(a,c);const inputSha256=await sha(encodeNativeRollup(req)),outputSha256=await sha(bytesFromHex(expected.plan.indexDigest+expected.contentDigest)),token=await a.getToken();checkCap(a,c)
 const response=await localChatRollupFetch('/api/admin/native-chat-rollup',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(req),signal:a.signal});const receipt=await boundedJson(response,1024*1024);checkCap(a,c)
 if(!receipt||receipt.schema!=='ourstudio.native-chat-rollup.v1'||receipt.implementationSha256!==c.implementationSha256||receipt.inputSha256!==inputSha256||receipt.outputSha256!==outputSha256||receipt.nativeVerified!==true||receipt.archiveAuthority!=='client-supplied-scoped-evidence'||receipt.productionAuthorized!==false||JSON.stringify(receipt.result)!==JSON.stringify(expected))unavailable()
 return expected
}
const input=(c:NativeCapability,s:NativeSnapshot,page:number):Request=>({explicit:true,operation:'plan',sourceRevision:c.sourceRevision,ownerDigest:s.ownerDigest,project:'system:ourstudio',archiveRevision:s.archiveRevision,archiveDigest:s.archiveDigest,expectedRecords:s.records.length,records:s.records,page,indexDigest:null,originals:[]})
/** First request carries metadata only. Refuse any disagreement with the existing
 * deterministic browser rollup before sending even the selected page originals. */
export async function nativePlan(a:NativeAccess,c:NativeCapability,s:NativeSnapshot,rollup:ChatRollup,page:number){
 const request=input(c,s,page),expected=await projectChatRollup(request),wanted=[...rollup.indices].slice(page*10,(page+1)*10)
 if(expected.plan.historicalCount!==rollup.count||JSON.stringify(expected.plan.references.map(r=>r.ordinal))!==JSON.stringify(wanted))unavailable()
 const verified=await nativeOperation(a,c,request);return {capability:c,snapshot:s,indexDigest:verified.plan.indexDigest} satisfies NativeSession
}
export async function nativePage(a:NativeAccess,session:NativeSession,rollup:ChatRollup,page:number,operation:'summary'|'reconstruct'){
 // Re-probe capability on subsequent explicit copy; caller also invalidates on local lease events.
 const c=await nativeCapability(a);if(c.implementationSha256!==session.capability.implementationSha256||c.sourceRevision!==session.capability.sourceRevision)unavailable()
 const expected=await projectChatRollup(input(c,session.snapshot,page)),wanted=[...rollup.indices].slice(page*10,(page+1)*10)
 if(expected.plan.indexDigest!==session.indexDigest||expected.plan.historicalCount!==rollup.count||JSON.stringify(expected.plan.references.map(r=>r.ordinal))!==JSON.stringify(wanted))unavailable()
 return {capability:c,result:await nativeOperation(a,c,{...input(c,session.snapshot,page),operation,indexDigest:session.indexDigest,originals:wanted.map(session.snapshot.read)})}
}
