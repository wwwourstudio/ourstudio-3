// Used only by the independently verified standalone stage entry; no normal-server activation.
import {applicationDefault,initializeApp,deleteApp} from 'firebase-admin/app'
import {getAuth} from 'firebase-admin/auth'
import {getFirestore,FieldValue,type Firestore} from 'firebase-admin/firestore'
import {checkedStageOwnerIdentity,type StageOwnerPort,type StageOwnerTarget} from './stageOwnerStorage.ts'
import {STAGE_UID,STAGE_PROJECT,STAGE_HASH} from '../stageOwnerProtocol.ts'
export function stageOwnerTarget(env:NodeJS.ProcessEnv):StageOwnerTarget|null{
 if(!env.OURSTUDIO_STAGE_OWNER_STORAGE)return null
 const uid=env.OURSTUDIO_STAGE_OWNER_UID
 if(env.VITE_OURSTUDIO_STAGING_DRAFT_STORAGE==='firebase-owner-direct'||env.NODE_ENV!=='production'||env.OURSTUDIO_RENDER_STAGE!=='review-only'||env.OURSTUDIO_STAGE_OWNER_STORAGE!=='review-owner-only'||
 env.OURSTUDIO_STAGE_OWNER_AUTHORITY!=='managed-keyless-adc'||env.GOOGLE_APPLICATION_CREDENTIALS||env.OURSTUDIO_STAGE_OWNER_FIREBASE_PROJECT!=='ourstudio-dojo-staging'||env.OURSTUDIO_STAGE_OWNER_DATABASE!=='(default)'||!uid||!STAGE_UID.test(uid)||
 env.VITE_OURSTUDIO_STAGING_PROJECT_ID!=='ourstudio-dojo-staging'||env.VITE_OURSTUDIO_STAGING_DATABASE_ID!=='(default)'||
 env.FIRESTORE_EMULATOR_HOST||env.FIREBASE_AUTH_EMULATOR_HOST||env.FIREBASE_EMULATOR_HUB||
 (env.GOOGLE_CLOUD_PROJECT&&env.GOOGLE_CLOUD_PROJECT!=='ourstudio-dojo-staging')||(env.GCLOUD_PROJECT&&env.GCLOUD_PROJECT!=='ourstudio-dojo-staging'))throw Error('Explicit isolated stage owner authority configuration required.')
 return {purpose:'review-owner-only',projectId:'ourstudio-dojo-staging',databaseId:'(default)',ownerUid:uid}
}
/** Bind the SDK transaction to the exact dedicated user and private project namespace.
 * The route independently verifies document owner and revision; this port is not a grant. */
export function stageFirestorePort(db:Firestore,target:StageOwnerTarget,verify:StageOwnerPort['verifyToken']):StageOwnerPort{
 const checked=(path:string,mode:'read'|'create'|'set')=>{
  if(path==='users/'+target.ownerUid)return
  const p=path.split('/')
  if(p[0]!=='projects'||!STAGE_PROJECT.test(p[1]||'')||!(p.length===2||p.length===4&&p[2]==='snapshots'&&STAGE_HASH.test(p[3])&&mode!=='set'))throw Error('Unapproved private storage path.')
 }
 return {
  verifyToken:verify,
  timestamp:()=>FieldValue.serverTimestamp(),
  async listOwnerProjects(uid){if(uid!==target.ownerUid)throw Error('Wrong owner.');const r=await db.collection('projects').where('ownerId','==',uid).limit(21).get();if(r.docs.some(d=>d.data().ownerId!==uid))throw Error('Wrong owner.');return r.docs.map(d=>d.id)},
  transaction<T>(fn:Parameters<StageOwnerPort['transaction']>[0],readOnly=false):Promise<T>{
   return db.runTransaction(async sdk=>fn({
    async get(path){checked(path,'read');const s=await sdk.get(db.doc(path));return s.exists?s.data() as Record<string,unknown>:null},
    create(path,value){if(readOnly)throw Error('Read-only transaction.');checked(path,'create');sdk.create(db.doc(path),value)},
    set(path,value){if(readOnly)throw Error('Read-only transaction.');checked(path,'set');sdk.set(db.doc(path),value)}
   }) as Promise<T>,readOnly?{readOnly:true}:{readOnly:false,maxAttempts:3})
  }
 }
}
/** No key/credential in code, no service creation. Explicit provider-approved managed keyless ADC is needed. Credential files are refused.
 * Default unavailable; actual provider response and authenticated readback remain required. */
export function configuredStageOwnerPort(env:NodeJS.ProcessEnv){
 const target=stageOwnerTarget(env);if(!target)return null
 const app=initializeApp({projectId:target.projectId,credential:applicationDefault()},'ourstudio-stage-owner')
 const auth=getAuth(app),db=getFirestore(app,target.databaseId)
 const port=stageFirestorePort(db,target,async token=>{try{return checkedStageOwnerIdentity(target,await auth.verifyIdToken(token,true) as unknown as Record<string,unknown>)}catch{return null}})
 return {target,port,close:()=>deleteApp(app)}
}
