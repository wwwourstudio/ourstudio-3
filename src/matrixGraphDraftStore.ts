import {requireExistingHistoryDatabase} from './readOnlyHistoryDatabase'
import {openDB} from 'idb'
import {auth} from './firebase'
import {validOwnerGraphUid} from './ownerAdminGraphContract'
import {EMPTY_MATRIX_DRAFT,validateMatrixDraft,type MatrixDraft} from './matrixGraphDraft'
const encode=new TextEncoder()
const toHex=(bytes:ArrayBuffer)=>Array.from(new Uint8Array(bytes)).map(v=>v.toString(16).padStart(2,'0')).join('')
const hash=async(s:string)=>toHex(await crypto.subtle.digest('SHA-256',encode.encode(s)))
type Stored={revision:number;iv:Uint8Array;body:ArrayBuffer}
export async function openMatrixDraftStore(uid:string,current:()=>boolean,readOnly=false){
 const check=()=>{if(!validOwnerGraphUid(uid)||!current()||auth.currentUser?.uid!==uid)throw Error('Matrix draft owner access changed.')};check()
 const identity=await hash(JSON.stringify(['system:ourstudio','matrix-draft',uid])),aad=encode.encode(identity);check()
 if(readOnly)await requireExistingHistoryDatabase('ourstudio-matrix-draft-v1');const db=await openDB('ourstudio-matrix-draft-v1',1,{upgrade(d,_old,_new,tx){if(readOnly){void tx.done.catch(()=>{});tx.abort();return}d.createObjectStore('keys');d.createObjectStore('drafts')}})
 try{
  let key:CryptoKey|undefined;if(readOnly)key=await db.get('keys',identity);else{const fresh=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);check();const kt=db.transaction('keys','readwrite'),old=await kt.store.get(identity);check();if(!old)await kt.store.add(fresh,identity);await kt.done;key=old??fresh}
  check();if(!key)throw Error('Saved Matrix history is unavailable.');const archiveKey=key
  async function read():Promise<MatrixDraft>{check();const stored=await db.get('drafts',identity) as Stored|undefined;check();if(!stored)return structuredClone(EMPTY_MATRIX_DRAFT)
   const decoded=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(stored.iv),additionalData:aad},archiveKey,stored.body);check()
   const value=JSON.parse(new TextDecoder().decode(decoded));if(!validateMatrixDraft(value)||value.revision!==stored.revision)throw Error('Matrix draft integrity check failed.');return value
  }
  async function save(expectedRevision:number,candidate:MatrixDraft):Promise<MatrixDraft>{
   check();if(readOnly)throw Error('Read-only history.');if(!validateMatrixDraft(candidate)||candidate.revision!==expectedRevision+1)throw Error('Invalid Matrix draft revision.')
   const prior=await read();if(prior.revision!==expectedRevision)throw Error('Matrix draft changed. Re-read before editing.')
   const iv=crypto.getRandomValues(new Uint8Array(12)),plain=JSON.stringify(candidate),body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},archiveKey,encode.encode(plain));check()
   const tx=db.transaction('drafts','readwrite'),last=await tx.store.get(identity) as Stored|undefined
   if((last?.revision??0)!==expectedRevision||!current()||auth.currentUser?.uid!==uid){tx.abort();throw Error('Matrix draft changed or owner access ended. No draft changed.')}
   await tx.store.add({revision:candidate.revision,iv,body},identity+':revision:'+candidate.revision);await tx.store.put({revision:candidate.revision,iv,body},identity);await tx.done;check()
   const stored=await read();if(await hash(JSON.stringify(stored))!==await hash(plain))throw Error('Matrix draft readback differs. Reload before editing.')
   return stored
  }
  async function readRevision(revision:number):Promise<MatrixDraft|null>{
   check();if(!Number.isSafeInteger(revision)||revision<1)return null
   const row=await db.get('drafts',identity+':revision:'+revision) as Stored|undefined;check()
   if(!row||row.revision!==revision)return null
   const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(row.iv),additionalData:aad},archiveKey,row.body);check()
   const draft=JSON.parse(new TextDecoder().decode(bytes));if(!validateMatrixDraft(draft)||draft.revision!==revision)return null
   return draft
  }
  async function history(){check();const prefix=identity+':revision:',keys=await db.getAllKeys('drafts',IDBKeyRange.bound(prefix,prefix+'\uffff'));check();const candidates=keys.filter((k):k is string=>typeof k==='string'&&k.startsWith(prefix)&&/^\d+$/.test(k.slice(prefix.length))).sort((a,b)=>Number(b.slice(prefix.length))-Number(a.slice(prefix.length))),records=[];let unreadable=keys.length-candidates.length
   for(const k of candidates.slice(0,40)){try{const stored=await db.get('drafts',k) as Stored|undefined;check();if(!stored||stored.revision!==Number(k.slice(prefix.length)))throw Error();const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(stored.iv),additionalData:aad},archiveKey,stored.body);check();const value=JSON.parse(new TextDecoder().decode(bytes));if(!validateMatrixDraft(value)||value.revision!==stored.revision)throw Error();records.push({revision:value.revision,digest:await hash(JSON.stringify(value)),records:value.records.length,overrides:value.overrides.length})}catch{check();unreadable++}}
   const head=await db.get('drafts',identity) as Stored|undefined;check();let headOnly=0
   if(head&&!candidates.includes(prefix+head.revision)){try{const value=await read();if(value.revision!==head.revision)throw Error();records.push({revision:value.revision,digest:await hash(JSON.stringify(value)),records:value.records.length,overrides:value.overrides.length});headOnly=1}catch{check();unreadable++}}
   records.sort((a,b)=>b.revision-a.revision)
   return {records,total:candidates.length+headOnly,unreadable}
  }
  return {read,save,history,readRevision,close:()=>db.close()}
 }catch(error){db.close();throw error}
}

