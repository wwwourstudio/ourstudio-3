import type {DecodedIdToken} from 'firebase-admin/auth'
/** This error is created only after current provider evidence, not caller input. */
export class OwnerAuthDecisionError extends Error{
 constructor(readonly decision:'revoked'|'denied'){super('Current owner authentication denied.')}
}
export type OwnerRevocationVerdict='current'|'revoked'|'denied'|'unavailable'
export type OwnerRevocationPort=(token:string)=>Promise<OwnerRevocationVerdict>
/** Only configured by the owner-local Firebase authority startup.
 * The configured auth implementation performs the actual verification, including revocation. */
export function createOwnerRevocationPort(input:{ownerUid:string;projectId:string;verifyIdToken:(token:string,checkRevoked:boolean)=>Promise<DecodedIdToken>}):OwnerRevocationPort{
 if(!input.ownerUid||input.ownerUid.length>128||!/^[a-z0-9][a-z0-9-]{4,62}$/.test(input.projectId))throw Error('Exact owner authorization scope required.')
 return async token=>{try{
  const r=await input.verifyIdToken(token,true)
  return r.uid===input.ownerUid&&r.aud===input.projectId&&r.iss==='https://securetoken.google.com/'+input.projectId&&r.email_verified===true&&r.platformAdmin===true?'current':'denied'
 }catch(e){return e instanceof OwnerAuthDecisionError?e.decision:'unavailable'}}
}

/** Actual Firebase self-account lookup decision, independently unit-testable.
 * Missing or malformed provider data stays unavailable, not a revoked/current guess. */
export function verifySelfLookupAccount(body:unknown,ownerUid:string,authTime:unknown){
 const raw=body as {users?:unknown[]}|null,u=Array.isArray(raw?.users)&&raw.users.length===1?raw.users[0] as Record<string,unknown>|null:null
 if(!u||u.localId!==ownerUid||typeof u.validSince!=='string'||!/^\d+$/.test(u.validSince)||!Number.isSafeInteger(Number(u.validSince))||!Number.isSafeInteger(authTime)||typeof u.customAttributes!=='string')throw Error('Current role/revocation evidence unavailable.')
 if(Number(authTime)<Number(u.validSince))throw new OwnerAuthDecisionError('revoked')
 if(u.emailVerified!==true||u.disabled===true||JSON.parse(u.customAttributes)?.platformAdmin!==true)throw new OwnerAuthDecisionError('denied')
}
