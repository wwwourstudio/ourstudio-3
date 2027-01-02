import {openDB} from 'idb'
import {canonicalJson,sha256} from './releaseProtocol'
import {verifyLocalGraphAudit,readVerifiedAuditEvidence,type LocalGraphAuditReceipt,type SavedGraphAuditEvidence} from './ownerGraphAuditContract'
import type {QueueView} from './server/adminWorkQueue'

export const auditScopeDigest=(uid:string)=>sha256(JSON.stringify(['ourstudio','owner-direct','graph-audit-v1',uid]))
const enc=new TextEncoder()
type Envelope={iv:Uint8Array<ArrayBuffer>;body:ArrayBuffer}
async function store(scope:string,current:()=>boolean,readOnly=false){
 const check=()=>{if(!current())throw Error('Owner session changed.')}
 check();if(readOnly)await import('./readOnlyHistoryDatabase').then(m=>m.requireExistingHistoryDatabase('ourstudio-owner-graph-audit-v1'));check();const db=await openDB('ourstudio-owner-graph-audit-v1',1,{upgrade(db,_old,_next,tx){if(readOnly){void tx.done.catch(()=>{});tx.abort();return}db.createObjectStore('keys');db.createObjectStore('receipts')}})
 try{
  let key:CryptoKey|undefined;if(readOnly)key=await db.get('keys',scope);else{const fresh=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);check();const keys=db.transaction('keys','readwrite');const old=await keys.store.get(scope);if(!old)await keys.store.add(fresh,scope);await keys.done;key=old??fresh}if(!key)throw Error('Existing owner graph audit receipt key unavailable.');const archiveKey=key;check();const address=(id:string)=>[scope,id];const aad=(id:string)=>enc.encode(JSON.stringify(['ourstudio.local-graph-audit.v1',scope,id]))
  async function read(id:string,graph:QueueView,historical=false):Promise<LocalGraphAuditReceipt|null>{check();const row:Envelope|undefined=await db.get('receipts',address(id));if(!row)return null;const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:aad(id)},archiveKey,row.body);check();const raw=JSON.parse(new TextDecoder().decode(bytes));const r=await readVerifiedAuditEvidence(graph,scope,raw,historical);return r?.taskId===id?r:null}
  return {close:()=>db.close(),read,async write(r:LocalGraphAuditReceipt,graph:QueueView){if(readOnly)throw Error('Read-only owner graph audit receipt.');check();if(!await verifyLocalGraphAudit(graph,scope,r))throw Error('Local graph audit receipt is invalid.');const iv=crypto.getRandomValues(new Uint8Array(12)),body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(r.taskId)},archiveKey,enc.encode(canonicalJson({schema:'ourstudio.local-graph-audit-evidence.v2',receipt:r,graph:structuredClone(graph)} satisfies SavedGraphAuditEvidence)));check();const tx=db.transaction('receipts','readwrite',{durability:'strict'});await tx.store.put({iv,body},address(r.taskId));await tx.done;const saved=await read(r.taskId,graph);if(saved?.receiptDigest!==r.receiptDigest)throw Error('Encrypted local audit receipt failed readback.');return saved}}
 }catch(e){db.close();throw e}
}
export async function retainGraphAuditReceipt(r:LocalGraphAuditReceipt,graph:QueueView,current:()=>boolean){const s=await store(r.scopeDigest,current);try{return await s.write(r,graph)}finally{s.close()}}
export async function readGraphAuditReceipt(graph:QueueView,id:string,uid:string,current:()=>boolean,readOnly=false){const s=await store(await auditScopeDigest(uid),current,readOnly);try{return await s.read(id,graph)}finally{s.close()}}

/** Completion only: preserves an exact historical receipt, does not certify the current full graph. Missing archives never get initialized by display/selection. */
export async function readCompletedGraphAuditReceipt(graph:QueueView,id:string,uid:string,current:()=>boolean){
 let s:Awaited<ReturnType<typeof store>>|undefined;try{s=await store(await auditScopeDigest(uid),current,true);return await s.read(id,graph,true)}catch(e){if(current()&&e instanceof Error&&['No existing archive on this device.','Existing owner graph audit receipt key unavailable.'].includes(e.message))return null;throw e}finally{s?.close()}
}
