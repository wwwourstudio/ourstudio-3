import {validLeafCandidate,validLeafCompileReceipt,leafCandidateIdentity,type LeafCandidate,type LeafCompileReceipt} from './dojoSourceLeafPlan'
import {openDB} from 'idb'
import {digestSource} from './browserSystemSource'
const enc=new TextEncoder()
export type StoredLeafCandidate={candidate:LeafCandidate;before:Record<string,string>;receipt?:LeafCompileReceipt}
export type OwnerDojoTranscriptRow={question:string;reply:string;speaker?:string;trace?:import('./runDojoSourceLeafPlan').SourceLeafEvent}
function validRows(raw:unknown):raw is OwnerDojoTranscriptRow[]{
 const hex=(v:unknown,n:number)=>typeof v==='string'&&v.length===n&&/^[0-9a-f]+$/.test(v)
 const uuid=(v:unknown)=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)
 const validTrace=(r:OwnerDojoTranscriptRow)=>{const t=r.trace;if(t===undefined)return true;if(!t||typeof t!=='object'||!uuid(t.runId)||!hex(t.revision,40)||!Number.isSafeInteger(t.at)||t.at<0||t.speaker!==r.speaker||t.message!==r.reply||!['leaf','assembly','compile'].includes(t.kind)||!['planned','running','verified','blocked','failed'].includes(t.state))return false;
 if(t.kind==='leaf'?!/^source-(?:function|region):src\/[A-Za-z0-9_./-]+:[0-9]+$/.test(t.id):t.id!=='run')return false;
 if(t.neoId!==undefined&&!/^neo-[0-9a-f]{32}$/.test(t.neoId)||t.executionId!==undefined&&!uuid(t.executionId)||t.workerObserved!==undefined&&typeof t.workerObserved!=='boolean')return false;
 if([t.receiptDigest,t.candidateDigest,t.compilerOutputDigest,t.beforeSha256,t.afterSha256].some(x=>x!==undefined&&!hex(x,64)))return false;
 if(t.errorCode!==undefined&&(typeof t.errorCode!=='string'||t.errorCode.length>256)||t.blockedBy!==undefined&&(!Array.isArray(t.blockedBy)||t.blockedBy.length>64||!t.blockedBy.every(x=>typeof x==='string'&&x.length<=260)))return false;
 return t.childReceipts===undefined||Array.isArray(t.childReceipts)&&t.childReceipts.length<=64&&t.childReceipts.every(x=>x&&typeof x.nodeId==='string'&&x.nodeId.length<=260&&hex(x.digest,64))}
 return Array.isArray(raw)&&raw.length<=10000&&raw.every(r=>r&&typeof r.question==='string'&&typeof r.reply==='string'&&(r.speaker===undefined||typeof r.speaker==='string')&&validTrace(r))&&enc.encode(JSON.stringify(raw)).byteLength<=10000000
}
/** Owner-local encrypted transcript, no cloud sync, no credential transfer. */
export async function openOwnerDojoTranscript(uid:string,current:()=>boolean){
 const check=()=>{if(!current())throw Error('Owner changed.')};check()
 const keyId=await digestSource('SHA-256',enc.encode(JSON.stringify(['system:ourstudio','dojo-chat',uid]))),db=await openDB('ourstudio-dojo-transcript-v1',1,{upgrade(d){d.createObjectStore('keys');d.createObjectStore('transcripts')}})
 try{const fresh=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);check();const tx=db.transaction('keys','readwrite'),old=await tx.store.get(keyId);check();if(!old)await tx.store.add(fresh,keyId);await tx.done
 const key:CryptoKey=old??fresh,aad=enc.encode(keyId);let chain=Promise.resolve(),candidateChain=Promise.resolve()
 async function load(){check();const row=await db.get('transcripts',keyId);check();if(!row)return [];const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:aad},key,row.body);check();const value=JSON.parse(new TextDecoder().decode(data));if(!validRows(value))throw Error('Invalid encrypted transcript.');return value}
 const candidateKey=keyId+':source-leaf-candidate'
 async function identity(value:StoredLeafCandidate){return digestSource('SHA-256',enc.encode(leafCandidateIdentity(value.candidate)))}
 async function verifyCandidate(value:unknown):Promise<StoredLeafCandidate|null>{if(!value||typeof value!=='object')return null;const v=value as StoredLeafCandidate;if(!validLeafCandidate(v.candidate)||v.candidate.schema==='ourstudio.source-leaf-candidate.v2'&&v.candidate.ownerScope!==await digestSource('SHA-256',enc.encode(uid))||!v.before||typeof v.before!=='object'||Array.isArray(v.before)||Object.keys(v.before).length!==v.candidate.edits.length||v.candidate.edits.some(e=>typeof v.before[e.id]!=='string'))return null;for(const e of v.candidate.edits)if(await digestSource('SHA-256',enc.encode(v.before[e.id]))!==e.beforeSha256)return null;if(v.receipt&&(!validLeafCompileReceipt(v.receipt)||v.receipt.revision!==v.candidate.revision||v.receipt.tree!==v.candidate.tree||v.receipt.candidateDigest!==await identity(v)))return null;return v}
 async function readCandidateAt(recordKey:string){check();const row=await db.get('transcripts',recordKey);check();if(!row)return null;const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:enc.encode(recordKey)},key,row.body);check();return verifyCandidate(JSON.parse(new TextDecoder().decode(bytes)))}
 async function loadCandidate(){return readCandidateAt(candidateKey)}
 async function loadCandidateByDigest(digest:string){check();if(!/^[0-9a-f]{64}$/.test(digest))return null;const v=await readCandidateAt(candidateKey+':history:'+digest);if(v&&await identity(v)===digest)return v;const latest=await loadCandidate();return latest&&await identity(latest)===digest?latest:null}
 async function writeCandidateAt(recordKey:string,value:StoredLeafCandidate){check();const iv=crypto.getRandomValues(new Uint8Array(12)),body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(recordKey)},key,enc.encode(JSON.stringify(value)));check();await db.put('transcripts',{iv,body},recordKey);check();const stored=await readCandidateAt(recordKey);if(!stored||await identity(stored)!==await identity(value)||value.receipt&&stored.receipt?.outputDigest!==value.receipt.outputDigest)throw Error('Candidate readback not confirmed.')}
 async function keepCandidate(value:StoredLeafCandidate){const digest=await identity(value),historyKey=candidateKey+':history:'+digest,prior=await readCandidateAt(historyKey);if(prior&&await identity(prior)===digest&&prior.receipt&&!value.receipt)return;await writeCandidateAt(historyKey,value)}
 async function saveCandidate(value:StoredLeafCandidate){const work=candidateChain.catch(()=>{}).then(async()=>{check();if(!await verifyCandidate(value))throw Error('Invalid exact leaf candidate.');const prior=await loadCandidate();if(prior)await keepCandidate(prior);await keepCandidate(value);await writeCandidateAt(candidateKey,value)});candidateChain=work;return work}
 return {load,loadCandidate,loadCandidateByDigest,saveCandidate,save(rows:OwnerDojoTranscriptRow[]){const work=chain.catch(()=>{}).then(async()=>{check();if(!validRows(rows))throw Error('Transcript capacity reached; nothing was discarded.');const iv=crypto.getRandomValues(new Uint8Array(12)),body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},key,enc.encode(JSON.stringify(rows)));check();await db.put('transcripts',{iv,body},keyId);check()});chain=work;return work},close(){db.close()}}
 }catch(e){db.close();throw e}
}
