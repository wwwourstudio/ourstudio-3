import express from 'express'
import {randomBytes,randomInt,createHmac,timingSafeEqual} from 'node:crypto'
import {validBackupEmail,validChallenge,type AccountSecurityStatus} from '../accountSecurityContract.ts'
export type SecurityIdentity={uid:string;email:string;verified:true;authTime:number}
type Pending={uid:string;email:string;id:string;digest:string;expiresAt:number;attempts:number}
export type RecoveryStore={
 read(uid:string):Promise<{backupEmail:string|null;deviceCount:number}>
 /** Atomic compare-and-swap including rate limit and no cross-account reassignment. */
 issue(pending:Pending,now:number):Promise<boolean>
 /** Atomic: one matching current challenge, attempts bounded, expiry enforced; on match
  * consume once and set only backup email. Never touch sign-in email or roles. */
 finish(uid:string,id:string,digest:string,now:number):Promise<'verified'|'rejected'>
 cancel(uid:string,id:string):Promise<void>
}
export type VerifiedDevicePort={
 // Trusted provider owns challenge storage, exact RP ID/origin, UV/UP verification,
 // public-key storage and proof-of-possession. No browser claim is sufficient.
 current(token:string,uid:string):Promise<boolean>
 begin(token:string,uid:string,origin:string):Promise<{challengeId:string;publicKey:unknown}>
 finish(token:string,uid:string,origin:string,challengeId:string,response:unknown):Promise<{enrolled:true}|null>
 beginVerification(token:string,uid:string,origin:string):Promise<{challengeId:string;publicKey:unknown}>
 finishVerification(token:string,uid:string,origin:string,challengeId:string,response:unknown):Promise<{verified:true}|null>
}
export type AccountSecurityAuthority={authenticate(token:string):Promise<SecurityIdentity|null>;store:RecoveryStore;origin:string;hmacKey:Uint8Array;device?:VerifiedDevicePort;sendVerificationCode?:(email:string,code:string)=>Promise<void>;now?:()=>number}
const recent=(i:SecurityIdentity,now:number)=>Number.isFinite(i.authTime)&&i.authTime<=now&&now-i.authTime<=5*60_000
const challenge=()=>randomBytes(24).toString('base64url')
const digestCode=(key:Uint8Array,uid:string,id:string,code:string)=>createHmac('sha256',key).update(JSON.stringify([uid,id,code])).digest('hex')
export function createAccountSecurityRouter(authority?:AccountSecurityAuthority){
 const router=express.Router(),now=()=>authority?.now?.()??Date.now()
 router.use((_q,res,next)=>{res.set('Cache-Control','no-store');next()})
 router.use(async(req,res,next)=>{
  const token=req.get('authorization')??''
  if(!token.startsWith('Bearer ')||token.length>8192)return res.status(401).json({error:'Authentication required.'})
  if(!authority||authority.hmacKey.length<32)return res.status(503).json({error:'account.security.authority unavailable'})
  try{const identity=await authority.authenticate(token.slice(7));if(!identity?.verified||!identity.uid)return res.status(401).json({error:'Verified account required.'});res.locals.identity=identity;res.locals.token=token.slice(7);next()}catch{return res.status(503).json({error:'account.security.identity unavailable'})}
 })
 const current=async(res:any)=>{const identity=await authority!.authenticate(res.locals.token);return identity?.verified&&identity.uid===res.locals.identity.uid?identity:null}
 const origin=(req:express.Request)=>req.get('origin')===authority!.origin
 router.get('/status',async(_q,res)=>{try{
  const i=res.locals.identity as SecurityIdentity,record=await authority!.store.read(i.uid)
  if(record.backupEmail!==null&&!validBackupEmail(record.backupEmail)||!Number.isSafeInteger(record.deviceCount)||record.deviceCount<0||record.deviceCount>100)throw Error('Invalid recovery record')
  const status:AccountSecurityStatus={schema:'ourstudio.account-security.v1',backupEmail:record.backupEmail,state:record.backupEmail?'verified':'none',deviceCount:record.deviceCount,deviceProvider:!!authority!.device,emailProvider:!!authority!.sendVerificationCode,recentAuth:recent(i,now()),deviceVerified:!!authority!.device&&await authority!.device.current(res.locals.token,i.uid)}
  return res.json(status)
 }catch{return res.status(503).json({error:'account.security.record unavailable'})}})
 router.use(express.json({limit:'24kb',strict:true}))
 router.use(async(req,res,next)=>{try{if(!origin(req))return res.status(403).json({error:'Origin mismatch.'});const i=await current(res);if(!i)return res.status(401).json({error:'Account changed.'});if(!recent(i,now()))return res.status(403).json({error:'account.security.reauthentication required'});res.locals.identity=i;next()}catch{return res.status(503).json({error:'account.security.identity unavailable'})}})
 router.post('/backup-email/start',async(req,res)=>{try{
  const i=res.locals.identity as SecurityIdentity,email=req.body?.email
  if(Object.keys(req.body??{}).join(',')!=='email'||!validBackupEmail(email)||email.toLowerCase()===i.email.toLowerCase())return res.status(400).json({error:'Enter a different valid backup email.'})
  if(!authority!.device||!await authority!.device.current(res.locals.token,i.uid))return res.status(403).json({error:'account.security.device-proof required'})
  if(!authority!.sendVerificationCode)return res.status(503).json({error:'account.security.email-ownership-provider unavailable'})
  const id=challenge(),code=String(randomInt(0,1_000_000)).padStart(6,'0'),expiresAt=now()+10*60_000
  if(!await authority!.store.issue({uid:i.uid,email,id,digest:digestCode(authority!.hmacKey,i.uid,id,code),expiresAt,attempts:0},now()))return res.status(429).json({error:'Wait before requesting another code.'})
  try{await authority!.sendVerificationCode(email,code)}catch{await authority!.store.cancel(i.uid,id);throw Error('Delivery failed')}
  return res.json({state:'pending',challengeId:id,expiresAt})
 }catch{return res.status(503).json({error:'account.security.email-ownership-provider unavailable'})}})
 router.post('/backup-email/finish',async(req,res)=>{try{
  const i=res.locals.identity as SecurityIdentity,{challengeId,code}=req.body??{}
  if(Object.keys(req.body??{}).sort().join(',')!=='challengeId,code'||!validChallenge(challengeId)||typeof code!=='string'||!/^[0-9]{6}$/.test(code))return res.status(400).json({error:'Enter the requested verification code.'})
  if(!authority!.device||!await authority!.device.current(res.locals.token,i.uid))return res.status(403).json({error:'account.security.device-proof required'})
  if(!authority!.sendVerificationCode)return res.status(503).json({error:'account.security.email-ownership-provider unavailable'})
  const result=await authority!.store.finish(i.uid,challengeId,digestCode(authority!.hmacKey,i.uid,challengeId,code),now())
  return result==='verified'?res.json({state:'verified'}):res.status(400).json({error:'Code invalid or expired.'})
 }catch{return res.status(503).json({error:'account.security.backup-designation unavailable'})}})
 for(const mode of ['enroll','verify'] as const){
  router.post('/device/'+mode+'/start',async(req,res)=>{try{
   if(Object.keys(req.body??{}).length)return res.status(400).json({error:'Invalid device request.'})
   if(!authority!.device)return res.status(503).json({error:'account.security.webauthn-provider unavailable'})
   const i=res.locals.identity as SecurityIdentity,options=mode==='enroll'?await authority!.device.begin(res.locals.token,i.uid,authority!.origin):await authority!.device.beginVerification(res.locals.token,i.uid,authority!.origin)
   if(!validChallenge(options.challengeId))throw Error('Invalid challenge')
   return res.json(options)
  }catch{return res.status(503).json({error:'account.security.webauthn-provider unavailable'})}})
  router.post('/device/'+mode+'/finish',async(req,res)=>{try{
   if(!authority!.device)return res.status(503).json({error:'account.security.webauthn-provider unavailable'})
   const body=req.body
   if(Object.keys(body??{}).sort().join(',')!=='challengeId,response'||!validChallenge(body.challengeId)||!body.response||typeof body.response!=='object')return res.status(400).json({error:'Invalid credential proof.'})
   const i=res.locals.identity as SecurityIdentity,result=mode==='enroll'?await authority!.device.finish(res.locals.token,i.uid,authority!.origin,body.challengeId,body.response):await authority!.device.finishVerification(res.locals.token,i.uid,authority!.origin,body.challengeId,body.response)
   return result&&(mode==='enroll'?'enrolled'in result&&result.enrolled:'verified'in result&&result.verified)?res.json({state:mode==='enroll'?'enrolled':'verified'}):res.status(403).json({error:'Device proof rejected.'})
  }catch{return res.status(503).json({error:'account.security.webauthn-provider unavailable'})}})
 }
 router.use((_q,res)=>res.status(404).json({error:'Not available.'}))
 return router
}
/** Exact comparison helper for trusted transactional store implementations. */
export function sameRecoveryDigest(a:string,b:string){return /^[a-f0-9]{64}$/.test(a)&&/^[a-f0-9]{64}$/.test(b)&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'))}
