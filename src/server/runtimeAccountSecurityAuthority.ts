import type {Auth} from 'firebase-admin/auth'
import type {AccountSecurityAuthority} from './accountSecurityRoutes'
/** Uses the owner project's real Firebase Admin verifier only when the deployment
 * explicitly supplies it along with recovery/device/email authority. No role grant. */
export function createRuntimeAccountSecurityAuthority(config:Omit<AccountSecurityAuthority,'authenticate'>&{auth:Pick<Auth,'verifyIdToken'>;projectId:string}):AccountSecurityAuthority{
 const {auth,projectId,...rest}=config
 if(!projectId||!/^https:\/\/[^/]+$/.test(rest.origin)||rest.hmacKey.length<32)throw Error('Account security provider configuration required.')
 return {...rest,async authenticate(token){try{
  const value=await auth.verifyIdToken(token,true)
  if(value.aud!==projectId||value.iss!=='https://securetoken.google.com/'+projectId||!value.uid||value.email_verified!==true||!value.email||!Number.isFinite(value.auth_time))return null
  return {uid:value.uid,email:value.email,verified:true,authTime:value.auth_time*1000}
 }catch{return null}}}
}
