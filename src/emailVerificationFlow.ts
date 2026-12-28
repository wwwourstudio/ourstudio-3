/** In-memory, UID-bound receipt. No email, credentials, or provider tokens are stored. */
export type VerificationRequestState='idle'|'pending'|'sent'|'failed'
let receipt:{uid:string;state:VerificationRequestState}|null=null
const listeners=new Set<()=>void>()
export function readVerificationRequest(uid?:string|null):VerificationRequestState{return uid&&receipt?.uid===uid?receipt.state:'idle'}
export function subscribeVerificationRequest(listener:()=>void){listeners.add(listener);return()=>{listeners.delete(listener)}}
export function clearOtherVerificationRequest(uid?:string|null){if(receipt&&receipt.uid!==uid){receipt=null;listeners.forEach(listener=>listener())}}
function record(uid:string,state:VerificationRequestState){receipt={uid,state};listeners.forEach(listener=>listener())}
export type VerificationIdentity={uid:string;emailVerified:boolean}
/** The operation belongs to the SDK/account lifecycle, not the old guest dialog.
 * Never issue a request for a different current owner. Do not duplicate pending sends. */
export async function requestOwnerVerification<T extends VerificationIdentity>(user:T,currentOwner:()=>string|undefined,send:(user:T)=>Promise<void>):Promise<VerificationRequestState>{
  const uid=user.uid
  if(currentOwner()!==uid||user.emailVerified)return 'idle'
  if(readVerificationRequest(uid)==='pending')return 'pending'
  record(uid,'pending')
  const pending=receipt
  try{await send(user);if(currentOwner()!==uid||receipt!==pending)return 'idle';record(uid,'sent');return 'sent'}
  catch{if(currentOwner()!==uid||receipt!==pending)return 'idle';record(uid,'failed');return 'failed'}
}
export async function completeEmailSignup<T extends VerificationIdentity,C extends {user:T}>(create:()=>Promise<C>,currentOwner:()=>string|undefined,updateName:(user:T)=>Promise<void>,send:(user:T)=>Promise<void>):Promise<C>{
  const credential=await create(),user=credential.user
  if(currentOwner()!==user.uid)return credential
  // Start the owner-scoped request immediately, before updating optional profile data.
  // If the newly mounted UI already requested one, do not duplicate it.
  const verification=readVerificationRequest(user.uid)==='idle'&&!user.emailVerified?requestOwnerVerification(user,currentOwner,send):Promise.resolve(readVerificationRequest(user.uid))
  try{await updateName(user)}catch{/* User can edit profile later. */}
  await verification
  return credential
}
