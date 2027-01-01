import {requireExistingHistoryDatabase} from './readOnlyHistoryDatabase'
import {validOwnerSourcePublishRequest,type OwnerSourcePublishRequest} from './ownerSourcePublish'
import {openDB} from 'idb'
import {canonicalJson,sha256} from './releaseProtocol'
import {ownerCiLabelRecipe,ownerCiRequestIdentity,validOwnerCiDispatchRequest} from './ownerSourceCi'
import {allowedSystemSource} from './protectedSystemProject'
import type {OwnerCiRun} from './server/githubOwnerCi'
import {sourceCandidateHistoryChanged} from './sourceCandidateHistoryEvent'
export {sourceCandidateHistoryChanged} from './sourceCandidateHistoryEvent'
export const sourceCandidateScopeDigest=(uid:string)=>sha256(JSON.stringify(['ourstudio','owner-direct','source-candidate-history-v1',uid]))
const hex=(x:unknown,n=64):x is string=>typeof x==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(x)
const obj=(x:unknown):x is Record<string,unknown>=>Boolean(x&&typeof x==='object'&&!Array.isArray(x))
const enc=new TextEncoder()
const runUrl=(id:number)=>'https://github.com/wwwourstudio/ourstudio-3/actions/runs/'+id
const safeRunId=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>0
type CandidateBody={schema:'ourstudio.local-source-candidate.v1';scopeDigest:string;requestId:string;recipe:string;path:string;base:string;runId:number;runUrl:string;branch:string;commit:string;state:'candidate-branch-verified';authority:'candidate-only';productionAuthorized:false;observedAt:string}
export type OwnerSourceCandidateReceipt=CandidateBody&{receiptDigest:string}
/** Reopen the immutable local history only as an exact candidate review request.
 * It is not publication authority: the live local service independently verifies the prior provider candidate. */
export async function recoveredSourcePublishRequest(uid:string,r:OwnerSourceCandidateReceipt):Promise<OwnerSourcePublishRequest|null>{if(!uid||!r||!['account-history-label','static-label','static-class','repair-import'].includes(r.recipe)||!await validReceipt(r,await sourceCandidateScopeDigest(uid),r.requestId))return null;const request={base:r.base,requestId:r.requestId,runId:r.runId,branch:r.branch,commit:r.commit,explicit:true};return validOwnerSourcePublishRequest(request)?request:null}

type Envelope={iv:Uint8Array<ArrayBuffer>;body:ArrayBuffer}
const check=(current:()=>boolean)=>{if(!current())throw Error('Owner session changed.')}
const bodyDigest=(body:CandidateBody)=>sha256(canonicalJson(body))
function safeRecipe(recipe:unknown){return typeof recipe==='string'&&/^[a-z][a-z0-9-]{1,50}$/.test(recipe)}
/** Recompute the exact typed CI request ID from the verified terminal readback.
 * Persist only public component path / digest-bound request + run and commit;
 * never retain raw prompt, label values, source code, tokens or credentials. */
export async function makeOwnerSourceCandidateReceipt(uid:string,run:OwnerCiRun):Promise<OwnerSourceCandidateReceipt>{
 if(!uid||uid.length>128||!obj(run)||run.schema!=='ourstudio.owner-ci-run.v1'||run.state!=='candidate-branch-verified'||run.candidateBranch!==true||!hex(run.requestId)||!hex(run.base,40)||!hex(run.commit,40)||run.commit===run.base||run.branch!=='dojo/source-'+run.requestId.slice(0,32)||!safeRunId(run.runId)||run.url!==runUrl(run.runId)||!safeRecipe(run.recipe))throw Error('Exact verified candidate receipt required.')
 const raw=run as unknown as Record<string,unknown>
 const request={recipe:run.recipe,base:run.base,...(run.label!==undefined?{label:run.label}:{}),...(raw.path!==undefined?{path:raw.path}:{}),candidateBranch:true}
 if(!validOwnerCiDispatchRequest(request)||await sha256(ownerCiRequestIdentity(request))!==run.requestId)throw Error('Candidate request identity changed.')
 const path=run.label?.path??(run.recipe===ownerCiLabelRecipe.id?ownerCiLabelRecipe.path:raw.path)
 if(!allowedSystemSource(path))throw Error('Candidate source path is invalid.')
 const body:CandidateBody={schema:'ourstudio.local-source-candidate.v1',scopeDigest:await sourceCandidateScopeDigest(uid),requestId:run.requestId,recipe:run.recipe,path,base:run.base,runId:run.runId,runUrl:run.url,branch:run.branch,commit:run.commit,state:'candidate-branch-verified',authority:'candidate-only',productionAuthorized:false,observedAt:new Date().toISOString()}
 return {...body,receiptDigest:await bodyDigest(body)}
}
async function validReceipt(raw:unknown,scope:string,id:string):Promise<boolean>{
 if(!obj(raw)||Object.keys(raw).sort().join(',')!=='authority,base,branch,commit,observedAt,path,productionAuthorized,receiptDigest,recipe,requestId,runId,runUrl,schema,scopeDigest,state'||raw.schema!=='ourstudio.local-source-candidate.v1'||raw.scopeDigest!==scope||raw.requestId!==id||!hex(id)||!safeRecipe(raw.recipe)||!allowedSystemSource(raw.path)||!hex(raw.base,40)||!hex(raw.commit,40)||raw.commit===raw.base||!safeRunId(raw.runId)||raw.runUrl!==runUrl(raw.runId)||raw.branch!=='dojo/source-'+id.slice(0,32)||raw.state!=='candidate-branch-verified'||raw.authority!=='candidate-only'||raw.productionAuthorized!==false||typeof raw.observedAt!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(raw.observedAt)||!Number.isFinite(Date.parse(raw.observedAt))||!hex(raw.receiptDigest))return false
 const {receiptDigest,...body}=raw;return await bodyDigest(body as CandidateBody)===receiptDigest
}
const immutable=(r:OwnerSourceCandidateReceipt)=>{const {observedAt,receiptDigest,...rest}=r;return canonicalJson(rest)}
async function storage(scope:string,current:()=>boolean,readOnly=false){
 check(current);if(readOnly)await requireExistingHistoryDatabase('ourstudio-owner-source-candidate-v1');const db=await openDB('ourstudio-owner-source-candidate-v1',1,{upgrade(d,_old,_new,tx){if(readOnly){void tx.done.catch(()=>{});tx.abort();return}d.createObjectStore('keys');d.createObjectStore('receipts')}})
 try{
  let key:CryptoKey|undefined
  if(readOnly)key=await db.get('keys',scope)
  else {const fresh=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);check(current);const tx=db.transaction('keys','readwrite');const old=await tx.store.get(scope);if(!old)await tx.store.add(fresh,scope);await tx.done;key=old??fresh}
  check(current);if(!key)throw Error('Saved source candidate history is unavailable.');const archiveKey=key
  const address=(id:string)=>[scope,id],aad=(id:string)=>enc.encode(JSON.stringify(['ourstudio.local-source-candidate.v1',scope,id]))
  async function read(id:string):Promise<OwnerSourceCandidateReceipt|null>{
   check(current);const row:Envelope|undefined=await db.get('receipts',address(id));if(!row)return null
   let raw:unknown;try{const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:aad(id)},archiveKey,row.body);raw=JSON.parse(new TextDecoder().decode(data))}catch{return null}
   check(current);return await validReceipt(raw,scope,id)?raw as OwnerSourceCandidateReceipt:null
  }
  async function write(r:OwnerSourceCandidateReceipt){
   check(current);if(readOnly)throw Error('Read-only history.');if(!await validReceipt(r,scope,r.requestId))throw Error('Candidate receipt refused.')
   const existing=await read(r.requestId);if(existing){if(immutable(existing)!==immutable(r))throw Error('Candidate receipt conflict.');return existing}
   const iv=crypto.getRandomValues(new Uint8Array(12)),body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(r.requestId)},archiveKey,enc.encode(canonicalJson(r)))
   check(current);try{const t=db.transaction('receipts','readwrite',{durability:'strict'});await t.store.add({iv,body},address(r.requestId));await t.done}catch(e){if((e as Error).name!=='ConstraintError')throw e}
   const saved=await read(r.requestId);if(!saved||immutable(saved)!==immutable(r))throw Error('Encrypted candidate receipt failed readback.');return saved
  }
  async function list(){
   check(current);const keys=await db.getAllKeys('receipts',IDBKeyRange.bound([scope,''],[scope,'\uffff']));const out:OwnerSourceCandidateReceipt[]=[]
   for(const row of keys){check(current);if(Array.isArray(row)&&row[0]===scope&&hex(row[1])){const r=await read(row[1]);if(r)out.push(r)}}
   check(current);return out.sort((a,b)=>b.observedAt.localeCompare(a.observedAt)||a.requestId.localeCompare(b.requestId))
  }
  async function history(){const records=await list();check(current);const total=(await db.getAllKeys('receipts',IDBKeyRange.bound([scope,''],[scope,'\uffff']))).length;check(current);return {records:records.slice(0,40),total,unreadable:Math.max(0,total-records.length)}}
  return {read,write,list,history,close:()=>db.close()}
 }catch(e){db.close();throw e}
}
/** Call only from a currently authenticated, correlated verified terminal run readback. */
export async function retainOwnerSourceCandidateReceipt(uid:string,run:OwnerCiRun,current:()=>boolean):Promise<OwnerSourceCandidateReceipt>{
 check(current);const candidate=await makeOwnerSourceCandidateReceipt(uid,run);check(current)
 const s=await storage(candidate.scopeDigest,current);try{const saved=await s.write(candidate);check(current);window.dispatchEvent(new Event(sourceCandidateHistoryChanged));return saved}finally{s.close()}
}
export async function readOwnerSourceCandidateHistory(uid:string,current:()=>boolean){
 check(current);if(!uid||uid.length>128)throw Error('Owner scope required.')
 const s=await storage(await sourceCandidateScopeDigest(uid),current);try{return await s.list()}finally{s.close()}
}

/** Existing encrypted receipts only: do not initialize storage while reading History. */
export async function readExistingOwnerSourceCandidateHistory(uid:string,current:()=>boolean){
 check(current);if(!uid||uid.length>128)throw Error('Owner scope required.');const store=await storage(await sourceCandidateScopeDigest(uid),current,true);try{return await store.history()}finally{store.close()}
}
