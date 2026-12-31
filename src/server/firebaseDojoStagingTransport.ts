import {PRIVATE_MAX_VERSIONS,PRIVATE_MAX_MESSAGES} from '../privateProjectLimits.ts'
// Review-only official SDK adapter. Not mounted or enabled by any server/environment flag.
// It reads only one explicitly approved owner/project/current version and one approved plan message.
import {applicationDefault,deleteApp,initializeApp} from 'firebase-admin/app'
import {getAuth} from 'firebase-admin/auth'
import {getFirestore} from 'firebase-admin/firestore'
import type {DecodedIdToken} from 'firebase-admin/auth'
import {canonicalJson,sha256} from '../releaseProtocol.ts'
import type {StagingSnapshot,TrustedWebsiteStagingTransport} from './privateDojoStaging.ts'
import type {Message,Version} from '../builderData'
import type {PrivateManifest} from '../privateProjectManifest'
type Doc=Record<string,unknown>
type Read=(path:string)=>Promise<Doc|null>
export type FirebaseDojoStagingTarget={
 purpose:'review-only-private-dojo-staging'
 projectId:string;databaseId:string;ownerId:string;projectRecordId:string;approvedPlanMessageDigest:string
}
const validId=(x:unknown):x is string=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(x)
const validHash=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
function validateTarget(t:FirebaseDojoStagingTarget){
 if(t.purpose!=='review-only-private-dojo-staging'||!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(t.projectId)||!(t.databaseId==='(default)'||/^[a-z][a-z0-9-]{3,62}$/.test(t.databaseId))||!validId(t.ownerId)||!/^proj-[a-z0-9-]{4,80}$/.test(t.projectRecordId)||!validHash(t.approvedPlanMessageDigest))throw Error('Explicit staging project, owner and approved plan digest required.')
}
export function checkedStagingIdentity(t:FirebaseDojoStagingTarget,claims:Pick<DecodedIdToken,'uid'|'aud'|'iss'|'sub'|'email_verified'|'firebase'>){
 if(claims.uid!==t.ownerId||claims.sub!==t.ownerId||claims.aud!==t.projectId||claims.iss!=='https://securetoken.google.com/'+t.projectId||claims.email_verified!==true||claims.firebase?.tenant)return null
 return {uid:claims.uid,verified:true as const,audience:claims.aud}
}
export async function readApprovedStagingSnapshot(t:FirebaseDojoStagingTarget,read:Read,owner:string,project:string):Promise<StagingSnapshot|null>{
 validateTarget(t)
 if(owner!==t.ownerId||project!==t.projectRecordId)return null
 const path='projects/'+project,doc=await read(path)
 if(!doc||doc.ownerId!==owner||doc.schema!=='private-project-v2'||typeof doc.manifest!=='string'||new TextEncoder().encode(doc.manifest).length>120_000||!validHash(doc.revision)||await sha256(doc.manifest)!==doc.revision)return null
 try{
  const m=JSON.parse(doc.manifest) as PrivateManifest
  if(canonicalJson(m)!==doc.manifest||!Array.isArray(m.versionRefs)||!m.versionRefs.length||m.versionRefs.length>PRIVATE_MAX_VERSIONS||!Array.isArray(m.messageRefs)||m.messageRefs.length>PRIVATE_MAX_MESSAGES||!Number.isSafeInteger(m.current)||m.current<0||m.current>=m.versionRefs.length||!validHash(m.versionRefs[m.current])||!m.messageRefs.includes(t.approvedPlanMessageDigest))return null
  const readExact=async(digest:string,kind:'version'|'message')=>{
   const row=await read(path+'/snapshots/'+digest)
   if(!row||row.ownerId!==owner||row.kind!==kind||row.digest!==digest||typeof row.body!=='string'||new TextEncoder().encode(row.body).length>800_000||await sha256(kind+':'+row.body)!==digest)throw Error('Private snapshot integrity failed.')
   const parsed=JSON.parse(row.body);if(canonicalJson(parsed)!==row.body)throw Error('Noncanonical private snapshot.');return parsed
  }
  const version=await readExact(m.versionRefs[m.current],'version') as Version
  const message=await readExact(t.approvedPlanMessageDigest,'message') as Message
  const plan=message.localBuildPlan
  if(!plan||plan.projectId!==project||!validHash(plan.seal)||!['clinic','service','catalog'].includes(plan.category)||!version.site)return null
  if(version.site.buildPhase==='awaiting-clarification'){
   if(message.localBuildReceipt||plan.baseVersion!==m.current||m.messageRefs.at(-1)!==t.approvedPlanMessageDigest)return null
  }else{
   if(version.site.sourceKind!=='axiom.local-text-site.v1'||version.site.buildPhase!=='compiled'||message.localBuildReceipt?.projectId!==project||message.localBuildReceipt.planSeal!==plan.seal||!Number.isSafeInteger(message.versionIndex)||Number(message.versionIndex)>m.current)return null
  }
  return {ownerId:owner,projectId:project,revision:doc.revision,index:m.current,site:version.site,plan,...(message.localBuildReceipt?{receipt:message.localBuildReceipt}:{})}
 }catch{return null}
}
/** Explicit staging SDK factory. Actual cloud use requires independently approved project/account/ADC and canonical release.
 * No caller in this repository invokes it; production process and emulators refused; no homegrown JWT or service account key. */
export function createFirebaseDojoStagingTransport(target:FirebaseDojoStagingTarget,verifyPair:TrustedWebsiteStagingTransport['verifyPair']){
 validateTarget(target)
 if(process.env.NODE_ENV==='production'||process.env.FIREBASE_AUTH_EMULATOR_HOST||process.env.FIRESTORE_EMULATOR_HOST||process.env.FIREBASE_EMULATOR_HUB)throw Error('Real staging transport cannot use production process or emulator trust.')
 const app=initializeApp({projectId:target.projectId,credential:applicationDefault()},'private-dojo-staging-'+target.projectId)
 const auth=getAuth(app),db=getFirestore(app,target.databaseId)
 const transport:TrustedWebsiteStagingTransport={
  async verifyIdentity(token){try{return checkedStagingIdentity(target,await auth.verifyIdToken(token,true))}catch{return null}},
  async readCurrent(owner,project){if(owner!==target.ownerId||project!==target.projectRecordId)return null;return db.runTransaction(async tx=>readApprovedStagingSnapshot(target,async path=>{const snap=await tx.get(db.doc(path));return snap.exists?snap.data() as Doc:null},owner,project),{readOnly:true})},
  verifyPair
 }
 return {transport,close:()=>deleteApp(app)}
}
