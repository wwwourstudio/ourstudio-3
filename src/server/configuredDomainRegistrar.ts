import {initializeApp} from 'firebase-admin/app'
import {getAuth} from 'firebase-admin/auth'
import {createGoDaddyReadOnly} from './godaddyReadOnly.ts'
import type {DomainRegistrarAuthority} from './domainRegistrarRoutes.ts'
/** Explicit server-only opt-in. No credential provisioning or Firebase Admin writes. */
export function configuredDomainRegistrar(env:NodeJS.ProcessEnv):DomainRegistrarAuthority|undefined{
 if(env.OURSTUDIO_GODADDY_DOMAINS!=='read-only')return undefined
 const pat=env.GODADDY_DOMAIN_READ_PAT,project=env.OURSTUDIO_GODADDY_FIREBASE_PROJECT
 if(!pat||!project||project!=='ourstudio-dojo-staging'||env.FIREBASE_AUTH_EMULATOR_HOST)return undefined
 const registrar=createGoDaddyReadOnly(pat),auth=getAuth(initializeApp({projectId:project},'ourstudio-godaddy-read-only'))
 return {registrar,async authenticate(token){try{const verified=await auth.verifyIdToken(token,false);return verified.aud===project&&verified.iss==='https://securetoken.google.com/'+project&&verified.email_verified===true&&typeof verified.uid==='string'&&verified.uid?{uid:verified.uid,verified:true}:null}catch{return null}}}
}
