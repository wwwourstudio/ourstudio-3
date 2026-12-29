/** Unmounted Firebase Admin transaction port for review. No SDK initialization, credentials or authority grant. */
import type {Firestore} from 'firebase-admin/firestore'
import type {ClaimStore,ClaimTransaction} from './durableDojoClaims.ts'
const privateClaim=/^serverDojoClaims\/[a-f0-9]{64}$/
export type FirestoreClaimReviewTarget={purpose:'review-only-private-dojo-claims';firebaseProjectId:'ourstudio-dojo-staging';databaseId:'(default)';projectRecordId:string;explicitLocalQualification:true}
/** Actual SDK object is supplied only by independently approved trusted host; string options alone do not establish identity.
 * Production and emulator environment refused here too, consistent with existing staging transport. */
export function createFirestoreClaimReviewPort(db:Firestore,target:FirestoreClaimReviewTarget):ClaimStore{
 if(process.env.NODE_ENV==='production'||process.env.FIRESTORE_EMULATOR_HOST||process.env.FIREBASE_AUTH_EMULATOR_HOST||process.env.FIREBASE_EMULATOR_HUB||target.purpose!=='review-only-private-dojo-claims'||target.firebaseProjectId!=='ourstudio-dojo-staging'||target.databaseId!=='(default)'||target.explicitLocalQualification!==true||!/^proj-[a-z0-9-]{4,80}$/.test(target.projectRecordId))throw Error('Explicit isolated review claim target required')
 const project='projects/'+target.projectRecordId,version=new RegExp('^'+project+'/snapshots/[a-f0-9]{64}$')
 const writable=(path:string)=>{if(!privateClaim.test(path))throw Error('Unapproved claim write path')}
 const readable=(path:string)=>{if(!privateClaim.test(path)&&path!==project&&!version.test(path))throw Error('Unapproved claim read path')}
 return {transaction<T>(fn:(tx:ClaimTransaction)=>Promise<T>):Promise<T>{return db.runTransaction(async sdk=>fn({get:async path=>{readable(path);const snap=await sdk.get(db.doc(path));return snap.exists?snap.data() as Record<string,unknown>:null},create:(path,v)=>{writable(path);sdk.create(db.doc(path),v)},set:(path,v)=>{writable(path);sdk.set(db.doc(path),v)}}))}}
}
