import express from 'express'
import {applicationDefault,initializeApp,getApps,type Credential} from 'firebase-admin/app'
import {getAuth} from 'firebase-admin/auth'
import {getFirestore} from 'firebase-admin/firestore'
import {adminTarget,firebasePrivateAdminAuthority,privateAdminFirestore} from './firebasePrivateAdmin.ts'
import {createProtectedGitSource} from './protectedGitSource.ts'
import {createAdminWorkQueue,privateQueueFileStore} from './adminWorkQueue.ts'
import {readFileSync,lstatSync} from 'node:fs'
import {dirname} from 'node:path'
import {signedDeviceVerifier} from './firebasePrivateAdmin.ts'
import {configuredOwnerCiTokenProvider,createOwnerCiPort} from './githubOwnerCi.ts'
import {privateAdminRoot} from './firebasePrivateAdmin.ts'
import {createAdminRouter} from './adminRoutes.ts'
/** The only runtime entry point: real managed ADC or owner-authorized user ADC,
 * exact project, no emulator or credential file, no browser-provided identity. */
export function configuredPrivateAdmin(env:NodeJS.ProcessEnv=process.env,allowLocal=false,credential?:Credential){
 const target=adminTarget(env);if(!target)return createAdminRouter()
 const name='ourstudio-private-admin';const existing=getApps().find(a=>a.name===name);if(existing&&existing.options.projectId!==target.projectId)throw Error('Wrong private admin project.')
 const app=existing??initializeApp({credential:credential??applicationDefault(),projectId:target.projectId},name)
 const store=privateAdminFirestore(getFirestore(app),target.uid),authority=firebasePrivateAdminAuthority(target,getAuth(app),store)
 const ciGrant=!allowLocal?configuredOwnerCiTokenProvider(env):undefined
 if(ciGrant)authority.ownerCi=createOwnerCiPort({uid:target.uid,root:privateAdminRoot(target.uid),store,grant:ciGrant})
 if(allowLocal){
  const seed=env.OURSTUDIO_LOCAL_QUEUE_SEED,state=env.OURSTUDIO_LOCAL_QUEUE_STATE,checkout=env.OURSTUDIO_LOCAL_SOURCE_CHECKOUT,revision=env.OURSTUDIO_LOCAL_SOURCE_REVISION,proposalDirectory=env.OURSTUDIO_LOCAL_PROPOSAL_DIRECTORY
  if(seed||state){if(!seed||!state||!target.seedSha)throw Error('Exact local private seed and state path required.');const dir=lstatSync(dirname(state));if(!dir.isDirectory()||dir.isSymbolicLink()||(dir.mode&0o077)!==0)throw Error('Local queue state directory must be private.');try{const stat=lstatSync(state);if(!stat.isFile()||stat.isSymbolicLink()||(stat.mode&0o077)!==0)throw Error('Local queue state must be private.')}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e}authority.workQueue=createAdminWorkQueue(readFileSync(seed),target.seedSha,privateQueueFileStore(state))}
  if(checkout||revision||proposalDirectory){if(!checkout||!revision||!proposalDirectory||target.sourceSha||!target.devicePublicKey)throw Error('Exact local source checkout and enrolled-device signer required.');const port=createProtectedGitSource({checkout,revision,proposalDirectory,mode:'runtime'});port.project();authority.protectedSource={port,verifyDeviceSession:signedDeviceVerifier(target,store)}}
 }
 return createAdminRouter(authority)
}
export function privateAdminHttp(env:NodeJS.ProcessEnv=process.env){const app=express();app.disable('x-powered-by');app.use((_req,res,next)=>{res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');next()});app.use('/api/admin',configuredPrivateAdmin(env));app.use((_req,res)=>res.status(404).json({error:'Not available.'}));return app}
