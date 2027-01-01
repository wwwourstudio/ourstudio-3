import {openDB} from 'idb'
import {requireExistingHistoryDatabase} from './readOnlyHistoryDatabase'
import {canonicalJson,sha256} from './releaseProtocol'
import {validMixedSourceCompileReceipt,type MixedSourceAssembly,type MixedSourceCompileReceipt} from './mixedSourceAssembly'
const DATABASE='ourstudio-owner-mixed-source-v1',schema='ourstudio.mixed-source-history.v1' as const,enc=new TextEncoder()
const hex=(x:unknown,n=64):x is string=>typeof x==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(x)
type Body={schema:typeof schema;ownerScope:string;assemblyDigest:string;sourceDigest:string;moduleDigest:string;sourceRevision:string;sourceTree:string;matrixRevision:number;matrixDigest:string;confirmedAt:number;state:'reserved'|'uncertain'|'compiled'|'diagnostics';sequence:0|1;receipt?:MixedSourceCompileReceipt;finishedAt?:number;productionAuthorized:false}
export type MixedSourceHistory=Body&{recordDigest:string}
type Envelope={sequence:0|1;iv:Uint8Array<ArrayBuffer>;body:ArrayBuffer}
const check=(current:()=>boolean)=>{if(!current())throw Error('Owner session changed.')}
const seal=async(body:Body):Promise<MixedSourceHistory>=>({...body,recordDigest:await sha256(canonicalJson(body))})
export function matchesMixedSourceReview(record:MixedSourceHistory,review:MixedSourceAssembly){return record.ownerScope===review.ownerScope&&record.assemblyDigest===review.digest&&record.sourceDigest===review.input.source.binding?.candidateDigest&&record.moduleDigest===review.input.module.candidateDigest&&record.sourceRevision===review.sourceRevision&&record.sourceTree===review.sourceTree&&record.matrixRevision===review.matrixRevision&&record.matrixDigest===review.matrixDigest}
async function valid(raw:unknown,ownerScope:string,id:string){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return false
 const r=raw as MixedSourceHistory,terminal=r.state==='compiled'||r.state==='diagnostics'
 if(Object.keys(r).sort().join(',')!==(terminal?'assemblyDigest,confirmedAt,finishedAt,matrixDigest,matrixRevision,moduleDigest,ownerScope,productionAuthorized,receipt,recordDigest,schema,sequence,sourceDigest,sourceRevision,sourceTree,state':r.state==='uncertain'?'assemblyDigest,confirmedAt,finishedAt,matrixDigest,matrixRevision,moduleDigest,ownerScope,productionAuthorized,recordDigest,schema,sequence,sourceDigest,sourceRevision,sourceTree,state':'assemblyDigest,confirmedAt,matrixDigest,matrixRevision,moduleDigest,ownerScope,productionAuthorized,recordDigest,schema,sequence,sourceDigest,sourceRevision,sourceTree,state'))return false
 if(r.schema!==schema||r.ownerScope!==ownerScope||r.assemblyDigest!==id||![r.assemblyDigest,r.sourceDigest,r.moduleDigest,r.matrixDigest,r.recordDigest].every(v=>hex(v))||!hex(r.sourceRevision,40)||!hex(r.sourceTree,40)||!Number.isSafeInteger(r.matrixRevision)||r.matrixRevision<0||!Number.isSafeInteger(r.confirmedAt)||r.confirmedAt<=0||r.productionAuthorized!==false||!['reserved','uncertain','compiled','diagnostics'].includes(r.state)||r.sequence!==(r.state==='reserved'?0:1)||r.state!=='reserved'&&(!Number.isSafeInteger(r.finishedAt)||r.finishedAt!<r.confirmedAt))return false
 if(terminal&&(!r.receipt||!validMixedSourceCompileReceipt(r.receipt,{digest:r.assemblyDigest,sourceRevision:r.sourceRevision,sourceTree:r.sourceTree})||r.state!==(r.receipt.status==='clean'?'compiled':'diagnostics')))return false
 const {recordDigest,...body}=r;return recordDigest===await sha256(canonicalJson(body))
}
/** Same nonextractable owner-key + strict insert/readback pattern used by
 * local source candidate receipts. Store only confirmed pins and compiler
 * evidence; original source bytes remain in the existing encrypted archives. */
export async function openOwnerMixedSourceArchive(owner:string,current:()=>boolean,readOnly=false){
 check(current);if(!owner||owner.length>128)throw Error('Exact owner scope required.')
 const ownerScope=await sha256(owner),scope=await sha256(JSON.stringify([DATABASE,'system:ourstudio',owner]));if(readOnly)await requireExistingHistoryDatabase(DATABASE)
 const db=await openDB(DATABASE,1,{upgrade(d,_old,_new,tx){if(readOnly){void tx.done.catch(()=>{});tx.abort();return}d.createObjectStore('keys');d.createObjectStore('records')}})
 try{
  let key:CryptoKey|undefined;if(readOnly)key=await db.get('keys',scope);else{const fresh=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);check(current);const tx=db.transaction('keys','readwrite'),old=await tx.store.get(scope);if(!old)await tx.store.add(fresh,scope);await tx.done;key=old??fresh}
  check(current);if(!key)throw Error('Mixed source history unavailable.');const archiveKey=key
  const address=(id:string)=>[scope,id],aad=(id:string,sequence:0|1)=>enc.encode(JSON.stringify([schema,scope,id,sequence]))
  async function decode(id:string,row:Envelope|undefined):Promise<MixedSourceHistory|null>{if(!row)return null;try{const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:aad(id,row.sequence)},archiveKey,row.body),v=JSON.parse(new TextDecoder().decode(bytes));check(current);return row.sequence===v.sequence&&await valid(v,ownerScope,id)?v:null}catch{return null}}
  async function read(id:string){check(current);if(!hex(id))return null;return decode(id,await db.get('records',address(id)))}
  async function encode(r:MixedSourceHistory){if(!await valid(r,ownerScope,r.assemblyDigest))throw Error('Mixed review evidence refused.');const iv=crypto.getRandomValues(new Uint8Array(12)),body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(r.assemblyDigest,r.sequence)},archiveKey,enc.encode(canonicalJson(r)));check(current);return {sequence:r.sequence,iv,body}}
  /** Exactly one caller wins reservation; an existing reserved or terminal
   * record is never interpreted as permission to dispatch again. */
  async function reserve(review:MixedSourceAssembly){
   check(current);if(readOnly)throw Error('Read-only history.');if(review.ownerScope!==ownerScope||!review.input.source.binding)throw Error('Wrong owner or unverified review.')
   const {digest,...body}=review;if(digest!==await sha256(canonicalJson(body)))throw Error('Mixed review digest changed.')
   const existingRecord=await read(digest);if(existingRecord){if(!matchesMixedSourceReview(existingRecord,review))throw Error('Confirmed mixed review readback conflict.');return {won:false,record:existingRecord}}
   const r=await seal({schema,ownerScope,assemblyDigest:digest,sourceDigest:review.input.source.binding.candidateDigest,moduleDigest:review.input.module.candidateDigest,sourceRevision:review.sourceRevision,sourceTree:review.sourceTree,matrixRevision:review.matrixRevision,matrixDigest:review.matrixDigest,confirmedAt:Date.now(),state:'reserved',sequence:0,productionAuthorized:false}),envelope=await encode(r)
   let won=false;try{const tx=db.transaction('records','readwrite',{durability:'strict'});const existing=await tx.store.count(IDBKeyRange.bound([scope,''],[scope,'\uffff']));if(existing>=200){tx.abort();void tx.done.catch(()=>{});throw Error('Mixed history capacity reached; no record discarded.')}await Promise.all([tx.store.add(envelope,address(digest)),tx.done]);won=true}catch(e){if((e as Error).name!=='ConstraintError')throw e}
   const saved=await read(digest);if(!saved||!matchesMixedSourceReview(saved,review)||won&&saved.recordDigest!==r.recordDigest)throw Error('Confirmed mixed review readback conflict.');return {won,record:saved}
  }
  async function finish(reservation:MixedSourceHistory,receipt?:MixedSourceCompileReceipt){
   check(current);if(readOnly||reservation.state!=='reserved'||!await valid(reservation,ownerScope,reservation.assemblyDigest))throw Error('Exact existing reservation required.')
   const prior=await read(reservation.assemblyDigest);if(!prior||prior.recordDigest!==reservation.recordDigest)throw Error('Mixed review reservation changed; no evidence overwritten.')
   const {recordDigest:_,...base}=reservation,next=await seal({...base,sequence:1,state:receipt?(receipt.status==='clean'?'compiled':'diagnostics'):'uncertain',finishedAt:Date.now(),...(receipt?{receipt}:{})}),envelope=await encode(next)
   // Ciphertext CAS uses exact sequence + encrypted bytes read before transaction.
   const addressKey=address(reservation.assemblyDigest),snapshot:Envelope|undefined=await db.get('records',addressKey),decoded=await decode(reservation.assemblyDigest,snapshot)
   if(!snapshot||decoded?.recordDigest!==reservation.recordDigest)throw Error('Mixed review reservation changed.')
   const tx=db.transaction('records','readwrite',{durability:'strict'}),live:Envelope|undefined=await tx.store.get(addressKey)
   const same=(a:ArrayBuffer|Uint8Array,b:ArrayBuffer|Uint8Array)=>{const x=new Uint8Array(a),y=new Uint8Array(b);return x.length===y.length&&x.every((v,i)=>v===y[i])}
   if(!current()||!live||live.sequence!==0||!same(live.iv,snapshot.iv)||!same(live.body,snapshot.body)){tx.abort();void tx.done.catch(()=>{});throw Error('Mixed review reservation changed.')}
   await tx.store.put(envelope,addressKey);await tx.done;const saved=await read(reservation.assemblyDigest);if(!saved||saved.recordDigest!==next.recordDigest)throw Error('Mixed compiler receipt checkpoint differs.');return saved
  }
  async function history(){check(current);const keys=await db.getAllKeys('records',IDBKeyRange.bound([scope,''],[scope,'\uffff'])),records:MixedSourceHistory[]=[];for(const k of keys.slice(0,200)){check(current);if(Array.isArray(k)&&k[0]===scope&&hex(k[1])){const r=await read(k[1]);if(r)records.push(r)}}return {records:records.sort((a,b)=>b.confirmedAt-a.confirmedAt),total:keys.length,unreadable:Math.max(0,Math.min(200,keys.length)-records.length)}}
  return {reserve,finish,read,history,close:()=>db.close()}
 }catch(e){db.close();throw e}
}
