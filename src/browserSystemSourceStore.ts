import {requireExistingHistoryDatabase} from './readOnlyHistoryDatabase'
import {openDB} from 'idb'
import {browserSourcePath,digestSource,type BrowserSourceCandidate} from './browserSystemSource'
import {gitHash,MAX_SYSTEM_SOURCE_BYTES,SYSTEM_PROJECT_REPO} from './protectedSystemProject'
const enc=new TextEncoder()
type Row={iv:Uint8Array<ArrayBuffer>;body:ArrayBuffer}
async function validate(candidate:BrowserSourceCandidate){
 if(candidate?.schema!=='ourstudio.browser-source-candidate.v1'||candidate.repository!==SYSTEM_PROJECT_REPO||candidate.status!=='candidate-verified-not-compiled'||!gitHash(candidate.revision)||!gitHash(candidate.tree)||!gitHash(candidate.blob)||!browserSourcePath(candidate.path)||candidate.request?.path!==candidate.path||typeof candidate.candidate!=='string'||enc.encode(candidate.candidate).byteLength>MAX_SYSTEM_SOURCE_BYTES||!/^[a-f0-9]{64}$/.test(candidate.beforeSha256)||!/^[a-f0-9]{64}$/.test(candidate.candidateSha256)||!/^neo-source-[a-f0-9-]{36}$/.test(candidate.workerId))throw Error('Invalid private candidate receipt.')
 if(await digestSource('SHA-256',enc.encode(candidate.candidate))!==candidate.candidateSha256||await digestSource('SHA-256',enc.encode(JSON.stringify([candidate.repository,candidate.revision,candidate.tree,candidate.path,candidate.blob,candidate.request,candidate.beforeSha256,candidate.candidateSha256])))!==candidate.id)throw Error('Private candidate integrity mismatch.')
 return candidate
}
/** Owner-specific encrypted browser checkpoint, separate from ordinary project
 * drafts and never sent to GitHub or Firebase. Not protection from a malicious
 * same-origin script; clear browser site data can remove the checkpoint. */
export async function openBrowserSystemSourceStore(ownerUid:string,current:()=>boolean,readOnly=false){
 const check=()=>{if(!current())throw Error('Verified owner session changed.')};check()
 const owner=await digestSource('SHA-256',enc.encode(JSON.stringify(['system:ourstudio',ownerUid])))
 if(readOnly)await requireExistingHistoryDatabase('ourstudio-private-source-v1');const db=await openDB('ourstudio-private-source-v1',1,{upgrade(d,_old,_new,tx){if(readOnly){void tx.done.catch(()=>{});tx.abort();return}d.createObjectStore('keys');d.createObjectStore('candidates')}})
 try{let key:CryptoKey|undefined;if(readOnly)key=await db.get('keys',owner);else{const fresh=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);check();const tx=db.transaction('keys','readwrite'),old=await tx.store.get(owner);check();if(!old)await tx.store.add(fresh,owner);await tx.done;key=old??fresh}
 check();if(!key)throw Error('Saved static candidate history key unavailable.');const archiveKey=key,aad=enc.encode(JSON.stringify(['ourstudio.browser-source-candidate.v1',owner]))
 async function load(){check();const row:Row|undefined=await db.get('candidates',owner);check();if(!row)return null
 const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:aad},archiveKey,row.body);check();return validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data)))}
 return {load,async save(candidate:BrowserSourceCandidate){check();if(readOnly)throw Error('Read-only history.');await validate(candidate);const iv=crypto.getRandomValues(new Uint8Array(12)),body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},archiveKey,enc.encode(JSON.stringify(candidate)));check();const write=db.transaction('candidates','readwrite',{durability:'strict'});await write.store.put({iv,body},owner);await write.done;const readback=await load();if(!readback||JSON.stringify(readback)!==JSON.stringify(candidate))throw Error('Private source candidate checkpoint not confirmed.');return readback},close(){db.close()}}
 }catch(e){db.close();throw e}
}
