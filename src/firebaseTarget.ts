/** Explicit, separate browser SDK target. No implicit project fallback in staging. */
export const STAGING_PROJECT='ourstudio-dojo-staging' as const
export const LEGACY_PROJECT='able-cycling-33zd3' as const
const LEGACY_HOST='ourstudio-builder.ai.studio'
export type FirebaseTargetConfig={projectId:string;apiKey:string;authDomain:string;appId:string;messagingSenderId:string;firestoreDatabaseId:string;storageBucket?:string;measurementId?:string;databaseURL?:string}
export type FirebaseTargetEnv={MODE?:unknown;VITE_OURSTUDIO_FIREBASE_TARGET?:unknown;VITE_OURSTUDIO_STAGING_PROJECT_ID?:unknown;VITE_OURSTUDIO_STAGING_DATABASE_ID?:unknown;VITE_OURSTUDIO_STAGING_API_KEY?:unknown;VITE_OURSTUDIO_STAGING_AUTH_DOMAIN?:unknown;VITE_OURSTUDIO_STAGING_APP_ID?:unknown;VITE_OURSTUDIO_STAGING_MESSAGING_SENDER_ID?:unknown;VITE_OURSTUDIO_STAGING_ORIGIN?:unknown;VITE_OURSTUDIO_STAGING_RENDER_ORIGIN?:unknown;VITE_OURSTUDIO_STAGING_DRAFT_STORAGE?:unknown}
const fail=(reason:string):never=>{throw Error('OurStudio Firebase configuration blocked: '+reason)}
const value=(x:unknown):string=>typeof x==='string'?x:''
export function resolveFirebaseTarget(env:FirebaseTargetEnv,legacy:FirebaseTargetConfig,origin:string|undefined):{mode:'legacy';config:FirebaseTargetConfig}|{mode:'staging';config:FirebaseTargetConfig;draftStorage:'server-review'|'firebase-owner-direct'}{
 const mode=value(env.MODE),target=value(env.VITE_OURSTUDIO_FIREBASE_TARGET)
 if(mode!=='staging'){
   if(target||Object.entries(env).some(([key,v])=>key.startsWith('VITE_OURSTUDIO_STAGING_')&&value(v)))fail('staging variables require the explicit staging build mode')
   if(legacy.projectId!==LEGACY_PROJECT||!legacy.firestoreDatabaseId||legacy.firestoreDatabaseId==='(default)')fail('legacy project identity changed')
   return {mode:'legacy',config:legacy}
 }
 return {mode:'staging',config:resolveStageFirebaseConfig(env,origin),draftStorage:resolveStageDraftStorage(env)}
}
export function resolveStageDraftStorage(env:FirebaseTargetEnv):'server-review'|'firebase-owner-direct'{
 const mode=env.VITE_OURSTUDIO_STAGING_DRAFT_STORAGE
 if(mode===undefined||mode==='server-review')return 'server-review'
 if(mode==='firebase-owner-direct')return mode
 return fail('unsupported staging draft storage mode')
}
export function resolveStageFirebaseConfig(env:FirebaseTargetEnv,origin:string|undefined):FirebaseTargetConfig{
 if(env.VITE_OURSTUDIO_FIREBASE_TARGET!=='staging'||env.VITE_OURSTUDIO_STAGING_PROJECT_ID!==STAGING_PROJECT||env.VITE_OURSTUDIO_STAGING_DATABASE_ID!=='(default)')fail('staging project and default database must be explicitly selected')
 const apiKey=value(env.VITE_OURSTUDIO_STAGING_API_KEY),authDomain=value(env.VITE_OURSTUDIO_STAGING_AUTH_DOMAIN),appId=value(env.VITE_OURSTUDIO_STAGING_APP_ID),messagingSenderId=value(env.VITE_OURSTUDIO_STAGING_MESSAGING_SENDER_ID),declared=value(env.VITE_OURSTUDIO_STAGING_ORIGIN)
 if(!/^AIza[A-Za-z0-9_-]{35}$/.test(apiKey)||authDomain!==`${STAGING_PROJECT}.firebaseapp.com`||!/^\d{6,20}$/.test(messagingSenderId)||!new RegExp(`^1:${messagingSenderId}:web:[0-9a-f]+$`).test(appId))fail('incomplete or inconsistent staging web app options')
 let url:URL;try{url=new URL(declared)}catch{return fail('explicit staging origin is required')}
 const stageHost=url.protocol==='https:'&&[`${STAGING_PROJECT}.web.app`,`${STAGING_PROJECT}.firebaseapp.com`].includes(url.hostname)&&!url.port
 const renderStage=url.protocol==='https:'&&/^[a-z0-9][a-z0-9-]*\.onrender\.com$/.test(url.hostname)&&!url.port&&env.VITE_OURSTUDIO_STAGING_RENDER_ORIGIN===declared
 const loopback=url.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(url.hostname)
 // The only custom alias belongs to the same explicitly selected static Hosting site.
 // Never widen review-only, Render, loopback, or legacy origin admission.
 const exactCustomAlias=origin==='https://ourstudio.world'&&declared===`https://${STAGING_PROJECT}.web.app`&&stageHost&&resolveStageDraftStorage(env)==='firebase-owner-direct'
 if(url.origin!==declared||(!exactCustomAlias&&origin!==declared)||url.hostname===LEGACY_HOST||url.username||url.password||!(stageHost||loopback||renderStage))fail('staging origin mismatch or unsafe legacy origin')
 return {projectId:STAGING_PROJECT,apiKey,authDomain,appId,messagingSenderId,firestoreDatabaseId:'(default)'}
}
