/** Review-only Firestore transactional claim protocol. No SDK initialization, credential, route or production activation.
 * The trusted host must read exact owner/project/manifest/version/approved message under this SAME transaction.
 * Worker execution is outside the transaction; unknown prior state is blocked, never automatically replayed.
 */
import {createHash,randomBytes} from 'node:crypto'
const hex=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const ownerId=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x)
const projectId=(x:unknown):x is string=>typeof x==='string'&&/^proj-[a-z0-9-]{4,80}$/.test(x)
const keys=(x:unknown,k:string[]):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(n=>Object.hasOwn(x,n))
const json=(v:unknown)=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x)
const sha=(x:unknown)=>createHash('sha256').update(json(x)).digest('hex')
const eq=(a:unknown,b:unknown)=>json(a)===json(b)
const need=(v:unknown,m='claim evidence mismatch'):void=>{if(!v)throw Error(m)}
export type DurableScope={owner:string;project:string;siteId:string;dojoId:string;neoId:string;revision:string;index:number;planSeal:string;requestId:string;operation:'build'|'repair';leaf:'about-body'|'footer-tagline'|null;inputDigest:string;source:string;axiom:string;workerSha:string;verifierSha:string;explicit:true}
type RecordValue=Record<string,unknown>
export interface ClaimTransaction{get(path:string):Promise<RecordValue|null>;create(path:string,v:RecordValue):void;set(path:string,v:RecordValue):void}
export interface ClaimStore{transaction<T>(action:(tx:ClaimTransaction)=>Promise<T>):Promise<T>}
/** Authority reads the exact saved graph inside the transaction, not client-supplied data; must validate cryptographic manifest/snapshot and plan/owner/revision. */
export type ReadAuthoritativeScope=(tx:ClaimTransaction,scope:DurableScope)=>Promise<DurableScope|null>
export type VerifyOutput=(scope:DurableScope,output:unknown)=>boolean
export type ClaimOutcome={state:'claimed';lease:string}|{state:'completed';output:unknown;replayed:true}|{state:'blocked'}
const version='ourstudio.private-dojo-claim.v1';const blocked={state:'blocked'} as const
function valid(s:DurableScope){return keys(s,['owner','project','siteId','dojoId','neoId','revision','index','planSeal','requestId','operation','leaf','inputDigest','source','axiom','workerSha','verifierSha','explicit'])&&ownerId(s.owner)&&projectId(s.project)&&[s.siteId,s.dojoId,s.neoId].every(ownerId)&&[s.revision,s.planSeal,s.requestId,s.inputDigest,s.workerSha,s.verifierSha].every(hex)&&[s.source,s.axiom].every(x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x))&&Number.isSafeInteger(s.index)&&s.index>=0&&s.explicit===true&&(s.operation==='build'&&s.leaf===null||s.operation==='repair'&&['about-body','footer-tagline'].includes(String(s.leaf)))}
const root='serverDojoClaims/'
const paths=(s:DurableScope)=>({job:root+sha(['request',s.owner,s.project,s.requestId]),lock:root+sha(['revision',s.owner,s.project,s.revision])})
const binding=(s:DurableScope,lease:string,state:'running'|'completed'|'error'|'unknown')=>({version,kind:'claim',scope:s,lease,state})
const lockBinding=(s:DurableScope,lease:string)=>({version,kind:'revision-lock',scope:s,lease})
function outputVerified(scope:DurableScope,output:unknown,verify:VerifyOutput){return verify(scope,output)&&Buffer.byteLength(json(output))<=262144}
function current(s:DurableScope,tx:ClaimTransaction,read:ReadAuthoritativeScope){return read(tx,s).then(v=>eq(v,s))}
/** Local qualification only. Production cannot instantiate this adapter even with fixture config.
 * Real Firebase Admin/transaction transport and canonical authorization require separately verified integration.
 */
export function createDurableDojoClaimFixture(store:ClaimStore,read:ReadAuthoritativeScope,verify:VerifyOutput,approved:DurableScope,explicitLocalQualification:boolean){
 need(explicitLocalQualification===true&&process.env.NODE_ENV!=='production'&&valid(approved),'local fixture only')
 const admitted=(s:DurableScope)=>valid(s)&&eq(s,approved)
 return {
 async claim(s:DurableScope):Promise<ClaimOutcome>{
  if(!admitted(s))return blocked;const lease=randomBytes(32).toString('hex'),p=paths(s)
  try{return await store.transaction(async tx=>{if(!await current(s,tx,read))return blocked;const job=await tx.get(p.job),lock=await tx.get(p.lock)
   if(job||lock){if(!job||!lock||!hex(job.lease)||!eq(lock,lockBinding(s,job.lease))||!eq(job.scope,s)||job.version!==version||job.kind!=='claim')return blocked
    if(job.state==='completed'&&keys(job,['version','kind','scope','lease','state','output','outputDigest'])&&job.outputDigest===sha(job.output)&&outputVerified(s,job.output,verify))return {state:'completed',output:job.output,replayed:true}
    return blocked // running/error/unknown/corruption: no retry or expiry
   }
   tx.create(p.job,binding(s,lease,'running'));tx.create(p.lock,lockBinding(s,lease));return {state:'claimed',lease}
  })}catch{return blocked}
 },
 async complete(s:DurableScope,lease:string,output:unknown):Promise<boolean>{
  if(!admitted(s)||!hex(lease))return false
  try{if(!outputVerified(s,output,verify))return false;const p=paths(s);return await store.transaction(async tx=>{if(!await current(s,tx,read))return false;const job=await tx.get(p.job),lock=await tx.get(p.lock);if(!eq(job,binding(s,lease,'running'))||!eq(lock,lockBinding(s,lease)))return false
   tx.set(p.job,{...binding(s,lease,'completed'),output,outputDigest:sha(output)});return true
  })}catch{return false}
 },
 async markError(s:DurableScope,lease:string):Promise<boolean>{
  if(!admitted(s)||!hex(lease))return false;const p=paths(s)
  try{return await store.transaction(async tx=>{const job=await tx.get(p.job),lock=await tx.get(p.lock);if(!eq(job,binding(s,lease,'running'))||!eq(lock,lockBinding(s,lease)))return false
   // A failed/stale revision remains held forever pending explicit operator review; don't delete/release it.
   tx.set(p.job,binding(s,lease,'error'));return true
  })}catch{return false}
 }
 }
}
