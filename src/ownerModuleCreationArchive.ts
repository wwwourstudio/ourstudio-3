import {requireExistingHistoryDatabase} from './readOnlyHistoryDatabase'
import {openDB} from 'idb'
import {digestSource,gitSourceBlob} from './browserSystemSource'
import {newModuleIdentity,validNewModuleCandidate,validNewModuleReceipt,type NewModuleCompileReceipt} from './sourceModuleCreation'
import {verifyComponentModelEvidence} from './runNeoComponentModel'
import {verifyGraphOperationReceipt,type GraphOperationBinding} from './graphOperationReceipt'
import type {ModuleCreationArtifact} from './runDojoModuleCreation'
const enc=new TextEncoder(),sha=(s:string)=>digestSource('SHA-256',enc.encode(s))
export type ArchivedModuleCreation=ModuleCreationArtifact&{receipt?:NewModuleCompileReceipt;binding?:GraphOperationBinding}
export async function openOwnerModuleCreationArchive(owner:string,current:()=>boolean,readOnly=false){
 const check=()=>{if(!current())throw Error('Owner changed.')};check()
 const scope=await sha(JSON.stringify(['system:ourstudio','module-creation',owner]))
 if(readOnly)await requireExistingHistoryDatabase('ourstudio-module-creation-v1');const db=await openDB('ourstudio-module-creation-v1',1,{upgrade(d,_old,_new,tx){if(readOnly){void tx.done.catch(()=>{});tx.abort();return}d.createObjectStore('keys');d.createObjectStore('artifacts')}})
 try{
 let key:CryptoKey|undefined;if(readOnly)key=await db.get('keys',scope);else{const fresh=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']),tx=db.transaction('keys','readwrite'),old=await tx.store.get(scope);check();if(!old)await tx.store.add(fresh,scope);await tx.done;key=old??fresh}
 check();if(!key)throw Error('Saved module history key unavailable.');const archiveKey=key
 async function verify(v:ArchivedModuleCreation,digest:string){
  const structurallyValid=Boolean(v&&validNewModuleCandidate(v.candidate)&&v.candidate.ownerScope===await sha(owner)&&v.candidateDigest===digest&&await sha(newModuleIdentity(v.candidate))===digest&&typeof v.before==='string'&&await sha(v.before)===v.candidate.importer.beforeSha256&&await sha(v.candidate.creation.content)===v.candidate.creation.sha256&&await gitSourceBlob(v.candidate.creation.content)===v.candidate.creation.blob&&Array.isArray(v.workers)&&v.workers.length===2&&new Set(v.workers.map(w=>w.id)).size===2&&v.workers.every(w=>/^[a-f0-9-]{36}$/.test(w.id)&&/^[a-f0-9]{64}$/.test(w.digest))&&(!v.receipt||validNewModuleReceipt(v.receipt,v.candidate,digest)))
  if(!structurallyValid)return false
  if(v.binding!==undefined&&!await verifyGraphOperationReceipt(v,v.binding))return false
  if(v.synthesis&&!await verifyComponentModelEvidence(v.candidate,digest,v.synthesis,v.workers.map(w=>w.id),v.before))return false
  const c=v.candidate,[creation,importer]=v.workers
  return creation.digest===await sha(JSON.stringify([creation.id,'create:'+c.creation.path,await sha(''),c.creation.sha256]))&&importer.digest===await sha(JSON.stringify([importer.id,c.importer.id,c.importer.beforeSha256,await sha(c.importer.replacement)]))
 }
 const address=(digest:string)=>scope+':'+digest
 async function read(digest:string):Promise<ArchivedModuleCreation|null>{
  check();if(!/^[a-f0-9]{64}$/.test(digest))return null
  const id=address(digest),row=await db.get('artifacts',id);check();if(!row)return null
  const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:enc.encode(id)},archiveKey,row.body);check()
  const v=JSON.parse(new TextDecoder().decode(clear));return await verify(v,digest)?v:null
 }
 async function save(v:ArchivedModuleCreation){check();if(readOnly)throw Error('Read-only history.');const digest=v.candidateDigest;if(!await verify(v,digest))throw Error('Invalid module artifact.')
 const existing=await read(digest);if(existing?.receipt&&!v.receipt)throw Error('An existing compiler receipt will not be overwritten.');if(existing?.synthesis&&!v.synthesis)throw Error('Existing synthesis evidence will not be overwritten.');if(existing?.binding&&existing.binding.receiptDigest!==v.binding?.receiptDigest)throw Error('Existing graph operation evidence will not be overwritten.')
 const id=address(digest),iv=crypto.getRandomValues(new Uint8Array(12)),body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(id)},archiveKey,enc.encode(JSON.stringify(v)));check();await db.put('artifacts',{iv,body},id);check();const verified=await read(digest);if(!verified||verified.receipt?.outputDigest!==v.receipt?.outputDigest||verified.synthesis?.receiptDigest!==v.synthesis?.receiptDigest||verified.binding?.receiptDigest!==v.binding?.receiptDigest)throw Error('Module checkpoint readback failed.');if(v.binding&&typeof window!=='undefined')window.dispatchEvent(new Event('ourstudio-graph-operation-receipt-changed'))
 }
 async function history(){check();const prefix=scope+':',keys=await db.getAllKeys('artifacts',IDBKeyRange.bound(prefix,prefix+'\uffff'));check();const records=[];let unreadable=0
  for(const k of keys.slice(0,40)){try{if(typeof k!=='string'||!k.startsWith(prefix))throw Error();const v=await read(k.slice(prefix.length));check();if(!v)throw Error();records.push({digest:v.candidateDigest,revision:v.candidate.revision,tree:v.candidate.tree,path:v.candidate.creation.path,importer:v.candidate.importer.path,workers:v.synthesis?3:2,synthesisDigest:v.synthesis?.receiptDigest,...(v.binding?{graphOperation:{leaf:v.binding.leaf,operation:v.binding.operation,matrixRevision:v.binding.matrixRevision,receiptDigest:v.binding.receiptDigest}}:{}),receipt:v.receipt?{status:v.receipt.status,total:v.receipt.total,outputDigest:v.receipt.outputDigest}:undefined})}catch{check();unreadable++}}
  return {records,total:keys.length,unreadable}
 }
 return {read,save,history,close:()=>db.close()}
 }catch(e){db.close();throw e}
}
