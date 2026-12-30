import type {User} from 'firebase/auth'
import {auth,googleProvider,githubProvider} from './firebase'
import {EmailAuthProvider,reauthenticateWithCredential,reauthenticateWithPopup} from 'firebase/auth'
import {readSecurityStatus} from './accountSecurityContract'
async function call(user:User,path:string,body?:unknown){
 if(auth.currentUser?.uid!==user.uid)throw Error('Account changed.')
 const token=await user.getIdToken(true);if(auth.currentUser?.uid!==user.uid)throw Error('Account changed.')
 const response=await fetch('/api/account-security'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)}),cache:'no-store',redirect:'error',credentials:'omit'})
 const raw=await response.json().catch(()=>null)
 if(!response.ok||!raw)throw Error(typeof raw?.error==='string'?raw.error:'account.security.authority unavailable')
 if(auth.currentUser?.uid!==user.uid)throw Error('Account changed.')
 return raw
}
export async function securityStatus(user:User){const status=readSecurityStatus(await call(user,'/status'));if(!status)throw Error('account.security.record unavailable');return status}
export async function reauthSecurity(user:User,password?:string){
 if(auth.currentUser?.uid!==user.uid)throw Error('Account changed.')
 const providers=user.providerData.map(p=>p.providerId)
 if(password&&user.email&&providers.includes('password'))await reauthenticateWithCredential(user,EmailAuthProvider.credential(user.email,password))
 else if(providers.includes('google.com'))await reauthenticateWithPopup(user,googleProvider)
 else if(providers.includes('github.com'))await reauthenticateWithPopup(user,githubProvider)
 else throw Error('Use your linked password to reauthenticate.')
 if(auth.currentUser?.uid!==user.uid)throw Error('Account changed.')
 await user.getIdToken(true)
}
export const beginBackupEmail=(user:User,email:string)=>call(user,'/backup-email/start',{email})
export const finishBackupEmail=(user:User,challengeId:string,code:string)=>call(user,'/backup-email/finish',{challengeId,code})
function decode(s:string):Uint8Array<ArrayBuffer>{if(typeof s!=='string'||!/^[A-Za-z0-9_-]{1,8192}$/.test(s))throw Error('Invalid credential options.');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0))}
function encode(x:ArrayBuffer){return btoa(String.fromCharCode(...new Uint8Array(x))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
export async function proveDevice(user:User,mode:'enroll'|'verify'){
 if(!window.isSecureContext||!window.PublicKeyCredential||!navigator.credentials)throw Error('WebAuthn is unavailable in this browser.')
 const raw=await call(user,'/device/'+mode+'/start',{}),options=raw.publicKey
 if(!options||typeof raw.challengeId!=='string'||typeof options.challenge!=='string')throw Error('Invalid device challenge.')
 if(mode==='enroll'){
  if(!options.rp||options.rp.id!==location.hostname||typeof options.user?.id!=='string')throw Error('Device relying party mismatch.')
  const publicKey:PublicKeyCredentialCreationOptions={...options,challenge:decode(options.challenge),user:{...options.user,id:decode(options.user.id)},excludeCredentials:(options.excludeCredentials??[]).map((x:any)=>({...x,id:decode(x.id)})),attestation:'none',authenticatorSelection:{...options.authenticatorSelection,userVerification:'required'}}
  const credential=await navigator.credentials.create({publicKey}) as PublicKeyCredential|null
  if(!credential||!(credential.response instanceof AuthenticatorAttestationResponse))throw Error('Device enrollment was not approved.')
  return call(user,'/device/enroll/finish',{challengeId:raw.challengeId,response:{id:credential.id,rawId:encode(credential.rawId),type:credential.type,clientDataJSON:encode(credential.response.clientDataJSON),attestationObject:encode(credential.response.attestationObject)}})
 }
 if(options.rpId!==location.hostname)throw Error('Device relying party mismatch.')
 const publicKey:PublicKeyCredentialRequestOptions={...options,challenge:decode(options.challenge),allowCredentials:(options.allowCredentials??[]).map((x:any)=>({...x,id:decode(x.id)})),userVerification:'required'}
 const credential=await navigator.credentials.get({publicKey}) as PublicKeyCredential|null
 if(!credential||!(credential.response instanceof AuthenticatorAssertionResponse))throw Error('Device verification was not approved.')
 return call(user,'/device/verify/finish',{challengeId:raw.challengeId,response:{id:credential.id,rawId:encode(credential.rawId),type:credential.type,clientDataJSON:encode(credential.response.clientDataJSON),authenticatorData:encode(credential.response.authenticatorData),signature:encode(credential.response.signature),userHandle:credential.response.userHandle?encode(credential.response.userHandle):null}})
}
