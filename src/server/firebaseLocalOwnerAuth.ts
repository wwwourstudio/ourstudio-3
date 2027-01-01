import {OwnerAuthDecisionError,verifySelfLookupAccount} from './ownerRevocationPort.ts'
import {initializeApp,applicationDefault} from 'firebase-admin/app'
import {getAuth,type Auth,type DecodedIdToken} from 'firebase-admin/auth'
/** Existing approved ADC, or Firebase self-account lookup using an already-issued ID
 * token and public project API key. Both enforce current owner role and revocation.
 * Never extract Firebase CLI credentials or use a service-account key file. */
export function createFirebaseLocalOwnerAuth(config:{projectId:string;ownerUid:string;mode:'existing-adc'|'self-lookup';apiKey?:string}):Pick<Auth,'verifyIdToken'>{
 if(process.env.FIREBASE_AUTH_EMULATOR_HOST||process.env.GOOGLE_APPLICATION_CREDENTIALS||!/^[a-z0-9][a-z0-9-]{4,62}$/.test(config.projectId)||!config.ownerUid)throw Error('Existing real Firebase owner authority required.')
 if(config.mode==='existing-adc'){
  const auth=getAuth(initializeApp({projectId:config.projectId,credential:applicationDefault()},'ourstudio-owner-local-source'))
  return {async verifyIdToken(token,_checkRevoked){const decoded=await auth.verifyIdToken(token,true),user=await auth.getUser(config.ownerUid);if(decoded.uid!==config.ownerUid||user.disabled||user.emailVerified!==true||user.customClaims?.platformAdmin!==true)throw Error('Current owner role unavailable.');return decoded}}
 }
 if(config.mode!=='self-lookup'||!config.apiKey||!/^AIza[A-Za-z0-9_-]{20,80}$/.test(config.apiKey))throw Error('Existing Firebase public API key required for self lookup.')
 const auth=getAuth(initializeApp({projectId:config.projectId},'ourstudio-owner-local-self'))
 return {async verifyIdToken(token,_checkRevoked):Promise<DecodedIdToken>{
  const decoded=await auth.verifyIdToken(token,false);if(decoded.uid!==config.ownerUid||decoded.aud!==config.projectId||decoded.iss!=='https://securetoken.google.com/'+config.projectId||decoded.email_verified!==true||decoded.platformAdmin!==true)throw new OwnerAuthDecisionError('denied')
  const response=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?'+new URLSearchParams({key:config.apiKey!}),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token}),redirect:'error',signal:AbortSignal.timeout(10_000)});if(!response.ok)throw Error('Current Firebase owner account could not be verified.')
  verifySelfLookupAccount(await response.json(),config.ownerUid,decoded.auth_time)
  return decoded
 }}
}
