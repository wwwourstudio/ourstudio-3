import {isOwnerLocalMotionOrigin,ownerLocalSessionToken} from './localMotionClient'
import {clearOwnerLocalSession} from './localMotionSession'
import {localMotionSha,type LocalMotionRevision} from './localMotionReceipt'
const ids=['chess','organic-ink','kinetic-approach','kinetic-type','dom-webgl','image-compression','ghost-trails','pixel-transition','parallel-page','cursor-trail','search-visibility','paper-vat','liquid-glass','shape-aware-ascii','temporal-datamosh','square-lens','depth-relight'] as const
const stages=['reference','source-pins','allocate-neo','run-original-kernel','independent-check','retain-receipt']
const h=(x:unknown)=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const canonical=(x:unknown):string=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
export type StudyQueueSummary={jobs:Array<{id:string;title:string;position:number;state:string;attempt:number;receipt?:{receiptHash:string;note:string;graphDigest:string;stages:Array<{id:string;digest:string;evidence:string;parents:string[]}>}}> ; slotLimit:1|2}
export async function verifyStudyQueueSummary(raw:unknown,bound:{projectId:string;version:number;siteDigest:string}):Promise<StudyQueueSummary>{
 const x=raw as any
 if(x?.schema!=='ourstudio.reviewed-study-queue.v1'||x.scope!=='owner-local-operator-only'||![1,2].includes(x.slotLimit)||x.maxAttempts!==3||x.productionAuthorized!==false||x.learnedModel!==false||x.fullTutorialVerified!==false||canonical(x.boundRevision)!==canonical(bound)||!Array.isArray(x.jobs)||x.jobs.length!==ids.length)throw Error('Local study scope mismatch.')
 const identities=new Set<string>(),instances=new Set<string>()
 for(let i=0;i<x.jobs.length;i++){
  const j=x.jobs[i],eligible=[6,7,9,15].includes(i)
  if(j.id!==ids[i]||j.position!==(i<13?i+1:i+2)||typeof j.title!=='string'||!j.title||j.title.length>100||!Number.isInteger(j.attempt)||j.attempt<0||j.attempt>3||!['not-enqueued','reference-only','queued','held-running','failed','verified','blocked-corrupt'].includes(j.state)||(!eligible&&!['not-enqueued','reference-only','blocked-corrupt'].includes(j.state)))throw Error('Local study catalog mismatch.')
  if(j.state==='verified'){
   const r=j.receipt
   if(!r||!['dojoId','neoId','instanceId','receiptHash','graphDigest','resultHash'].every(k=>h(r[k]))||typeof r.note!=='string'||r.note.length>300||r.stages?.length!==6||instances.has(r.instanceId))throw Error('Invalid local study receipt.')
   identities.add(r.dojoId+':'+r.neoId);instances.add(r.instanceId)
   let prior:string|null=null
   for(let n=0;n<stages.length;n++){
    const {digest,...body}=r.stages[n]
    if(body.id!==stages[n]||body.instanceId!==r.instanceId||body.graphDigest!==r.graphDigest||!h(body.evidence)||canonical(body.parents)!==canonical(prior?[prior]:[])||await localMotionSha(canonical(body))!==digest)throw Error('Invalid local study stage.')
    prior=digest
   }
  }else if(j.receipt)throw Error('Unexpected study receipt.')
 }
 if(identities.size>1)throw Error('Study Dojo identity mismatch.')
 return x
}
export async function runReviewedStudyQueue(revision:LocalMotionRevision,code?:string,onUpdate?:(summary:StudyQueueSummary)=>void,isCurrent:()=>boolean=()=>true){
 if(!isOwnerLocalMotionOrigin()||(code&&!/^[a-f0-9]{64}$/.test(code)))throw Error('Explicit local pairing required.')
 const token=await ownerLocalSessionToken(revision,code),bound={projectId:revision.projectId,version:revision.version,siteDigest:await localMotionSha(revision.serializedSite)}
 async function send(action:'enqueue'|'advance-batch'){
  if(!isCurrent())throw Error('The selected project changed; review this queue before continuing.')
  const r=await fetch('/api/owner-local-dojo/tutorial/studies',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({...bound,action})})
  if(!r.ok){if(r.status===403)clearOwnerLocalSession();throw Error('Local reviewed study queue unavailable.')}
  const result=await verifyStudyQueueSummary(await r.json(),bound);onUpdate?.(result);return result
 }
 let result=await send('enqueue')
 // Fixed four currently eligible studies; never auto-retry failure or unknown claims.
 for(let i=0;i<4&&result.jobs.some(j=>j.state==='queued')&&!result.jobs.some(j=>j.state==='held-running'||j.state==='failed'||j.state==='blocked-corrupt');i++)result=await send('advance-batch')
 return result
}
