import {canonicalJson,sha256} from './releaseProtocol'
export const OWNER_REVOCATION_TARGET='design-635' as const
export const OWNER_REVOCATION_OPERATION='axiom.owner-revocation-check.v1' as const
export const OWNER_REVOCATION_INPUT='ourstudio.owner-revocation-intent.v1' as const
export type OwnerRevocationIntent={schema:typeof OWNER_REVOCATION_INPUT}
export type OwnerRevocationRequest={schema:'ourstudio.owner-revocation-request.v1';challenge:string}
export type OwnerRevocationReceipt={schema:'ourstudio.owner-revocation-receipt.v1';leaf:typeof OWNER_REVOCATION_TARGET;operation:typeof OWNER_REVOCATION_OPERATION;project:'system:ourstudio';ownerScope:string;challenge:string;checkedAt:number;expiresAt:number;status:'current-owner-not-revoked';providerChecks:2;authorityGranted:false;sourceChanged:false;compileAuthorized:false;publishAuthorized:false;receiptDigest:string}
const hex=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const object=(x:unknown):x is Record<string,unknown>=>Boolean(x&&typeof x==='object'&&!Array.isArray(x))
export const validOwnerRevocationIntent=(x:unknown):x is OwnerRevocationIntent=>object(x)&&Object.keys(x).join(',')==='schema'&&x.schema===OWNER_REVOCATION_INPUT
export const validOwnerRevocationRequest=(x:unknown):x is OwnerRevocationRequest=>object(x)&&Object.keys(x).sort().join(',')==='challenge,schema'&&x.schema==='ourstudio.owner-revocation-request.v1'&&hex(x.challenge)
export async function sealOwnerRevocationReceipt(owner:string,request:OwnerRevocationRequest,checkedAt:number):Promise<OwnerRevocationReceipt>{
 if(!owner||owner.length>128||!validOwnerRevocationRequest(request)||!Number.isSafeInteger(checkedAt)||checkedAt<=0)throw Error('Exact current owner revocation evidence required.')
 const body={schema:'ourstudio.owner-revocation-receipt.v1' as const,leaf:OWNER_REVOCATION_TARGET,operation:OWNER_REVOCATION_OPERATION,project:'system:ourstudio' as const,ownerScope:await sha256(owner),challenge:request.challenge,checkedAt,expiresAt:checkedAt+15000,status:'current-owner-not-revoked' as const,providerChecks:2 as const,authorityGranted:false as const,sourceChanged:false as const,compileAuthorized:false as const,publishAuthorized:false as const}
 return {...body,receiptDigest:await sha256(canonicalJson(body))}
}
/** Receipt is observation only, never a reusable authorization or access grant. */
export async function readOwnerRevocationReceipt(owner:string,request:OwnerRevocationRequest,raw:unknown,now=Date.now()):Promise<OwnerRevocationReceipt|null>{
 if(!object(raw)||!Number.isSafeInteger(raw.checkedAt)||Number(raw.checkedAt)>now+2000||Number(raw.checkedAt)+15000<=now)return null
 try{const exact=await sealOwnerRevocationReceipt(owner,request,Number(raw.checkedAt));return canonicalJson(raw)===canonicalJson(exact)?exact:null}catch{return null}
}
export const OWNER_REVOCATION_DESCRIPTOR={lane:'owner-revocation',id:OWNER_REVOCATION_OPERATION,leaf:OWNER_REVOCATION_TARGET,project:'system:ourstudio',label:'Current owner revocation observation',input:OWNER_REVOCATION_INPUT,output:'Short-lived observed owner-auth receipt only; never a grant',inputSchema:OWNER_REVOCATION_INPUT,outputSchema:'ourstudio.owner-revocation-receipt.v1',verifierId:'axiom.owner-revocation-observation-verifier.v1',state:'read-only-check',load:()=>import('./runGraphBoundOwnerRevocation'),validate:validOwnerRevocationIntent} as const
