import {openDB} from 'idb'
import {canonicalJson,sha256} from './releaseProtocol'
import {verifyLocalGraphAudit,type LocalGraphAuditReceipt} from './ownerGraphAuditContract'
import type {QueueView} from './server/adminWorkQueue'

export const auditScopeDigest=(uid:string)=>sha256(JSON.stringify(['ourstudio','owner-direct','graph-audit-v1',uid]))
const enc=new TextEncoder()
type Envelope={iv:Uint8Array<ArrayBuffer>;body:ArrayBuffer}
async function store(scope:string,current:()=>boolean){
 const check=()=>{if(!current())throw Error('Owner session changed.')}
 check();const db=await openDB('ourstudio-owner-graph-audit-v1',1,{upgrade(db){db.createObjectStore('keys');db.createObjectStore('receipts')}})
 try{
  const fresh=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  check();const keys=db.transaction('keys','readwrite');const old=await keys.store.get(scope);if(!old)await keys.store.add(fresh,scope);await keys.done
  const key:CryptoKey=old??fresh;const address=(id:string)=>[scope,id];const aad=(id:string)=>enc.encode(JSON.stringify(['ourstudio.local-graph-audit.v1',scope,id]))
  async function read(id:string,graph:QueueView):Promise<LocalGraphAuditReceipt|null>{check();const row:Envelope|undefined=await db.get('receipts',address(id));if(!row)return null;const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:aad(id)},key,row.body);check();const r=JSON.parse(new TextDecoder().decode(bytes));return await verifyLocalGraphAudit(graph,scope,r)?r:null}
  return {close:()=>db.close(),read,async write(r:LocalGraphAuditReceipt,graph:QueueView){check();if(!await verifyLocalGraphAudit(graph,scope,r))throw Error('Local graph audit receipt is invalid.');const iv=crypto.getRandomValues(new Uint8Array(12)),body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(r.taskId)},key,enc.encode(canonicalJson(r)));check();const tx=db.transaction('receipts','readwrite',{durability:'strict'});await tx.store.put({iv,body},address(r.taskId));await tx.done;const saved=await read(r.taskId,graph);if(saved?.receiptDigest!==r.receiptDigest)throw Error('Encrypted local audit receipt failed readback.');return saved}}
 }catch(e){db.close();throw e}
}
export async function retainGraphAuditReceipt(r:LocalGraphAuditReceipt,graph:QueueView,current:()=>boolean){const s=await store(r.scopeDigest,current);try{return await s.write(r,graph)}finally{s.close()}}
export async function readGraphAuditReceipt(graph:QueueView,id:string,uid:string,current:()=>boolean){const s=await store(await auditScopeDigest(uid),current);try{return await s.read(id,graph)}finally{s.close()}}
