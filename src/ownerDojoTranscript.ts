import {openDB} from 'idb'
import {digestSource} from './browserSystemSource'
const enc=new TextEncoder()
export type OwnerDojoTranscriptRow={question:string;reply:string;speaker?:string}
function validRows(raw:unknown):raw is OwnerDojoTranscriptRow[]{return Array.isArray(raw)&&raw.length<=10000&&raw.every(r=>r&&typeof r.question==='string'&&typeof r.reply==='string'&&(r.speaker===undefined||typeof r.speaker==='string'))&&enc.encode(JSON.stringify(raw)).byteLength<=10000000}
/** Owner-local encrypted transcript, no cloud sync, no credential transfer. */
export async function openOwnerDojoTranscript(uid:string,current:()=>boolean){
 const check=()=>{if(!current())throw Error('Owner changed.')};check()
 const keyId=await digestSource('SHA-256',enc.encode(JSON.stringify(['system:ourstudio','dojo-chat',uid]))),db=await openDB('ourstudio-dojo-transcript-v1',1,{upgrade(d){d.createObjectStore('keys');d.createObjectStore('transcripts')}})
 try{const fresh=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);check();const tx=db.transaction('keys','readwrite'),old=await tx.store.get(keyId);check();if(!old)await tx.store.add(fresh,keyId);await tx.done
 const key:CryptoKey=old??fresh,aad=enc.encode(keyId);let chain=Promise.resolve()
 async function load(){check();const row=await db.get('transcripts',keyId);check();if(!row)return [];const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:aad},key,row.body);check();const value=JSON.parse(new TextDecoder().decode(data));if(!validRows(value))throw Error('Invalid encrypted transcript.');return value}
 return {load,save(rows:OwnerDojoTranscriptRow[]){const work=chain.catch(()=>{}).then(async()=>{check();if(!validRows(rows))throw Error('Transcript capacity reached; nothing was discarded.');const iv=crypto.getRandomValues(new Uint8Array(12)),body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},key,enc.encode(JSON.stringify(rows)));check();await db.put('transcripts',{iv,body},keyId);check()});chain=work;return work},close(){db.close()}}
 }catch(e){db.close();throw e}
}
