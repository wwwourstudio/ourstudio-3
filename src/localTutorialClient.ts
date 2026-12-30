import {isOwnerLocalMotionOrigin,ownerLocalSessionToken} from './localMotionClient'
import {clearOwnerLocalSession} from './localMotionSession'
import {localMotionSha,type LocalMotionRevision} from './localMotionReceipt'
import {TUTORIAL_GRAPH,verifyTutorialReceipt} from './localTutorialReceipt'
export async function discoverOwnerLocalTutorial(){
 if(!isOwnerLocalMotionOrigin())return false
 try{
  const r=await fetch('/api/owner-local-dojo/tutorial/status',{cache:'no-store'})
  const x=r.ok?await r.json():null
  return x?.available===true&&x?.scope==='owner-local-operator-only'&&x?.fixture==='owned-learning-procedure-v1'&&x?.productionAuthorized===false
 }catch{return false}
}
export async function executeOwnerLocalTutorial(revision:LocalMotionRevision,code?:string){
 if(!isOwnerLocalMotionOrigin()||(code&&! /^[a-f0-9]{64}$/.test(code)))throw Error('Explicit local pairing required.')
 const token=await ownerLocalSessionToken(revision,code),siteDigest=await localMotionSha(revision.serializedSite)
 const boundRevision={projectId:revision.projectId,version:revision.version,siteDigest}
 const r=await fetch('/api/owner-local-dojo/tutorial/run',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({graph:TUTORIAL_GRAPH,...boundRevision})})
 if(!r.ok){if(r.status===403)clearOwnerLocalSession();throw Error('Local pairing or learning fixture could not be verified.')}
 return verifyTutorialReceipt(await r.json(),boundRevision)
}
