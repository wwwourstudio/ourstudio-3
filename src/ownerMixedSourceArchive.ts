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

// Candidate-only owner input evidence. This is not a compile, publish, or worker authorization.
type AnswerQuery={ownerScope:string;taskId:string;actionDigest:string}
type OwnerAnswerBody={schema:'ourstudio.owner-clarification-answer.v1';ownerScope:string;taskId:string;actionDigest:string;decision:'answer'|'decline';value?:string}
export type OwnerClarificationAnswer=OwnerAnswerBody&{receiptDigest:string}
const clarificationDatabase='ourstudio-owner-clarification-v1'
const clarificationHash=(v:unknown)=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const clarificationTask=(v:unknown)=>typeof v==='string'&&/^task-[a-f0-9-]{36}$/.test(v)
const clarificationEncoder=new TextEncoder()
async function validClarificationAnswer(raw:unknown,query:AnswerQuery){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return false
 const r=raw as OwnerClarificationAnswer,{receiptDigest,...body}=r
 if(Object.keys(r).sort().join(',')!==(r.decision==='answer'?'actionDigest,decision,ownerScope,receiptDigest,schema,taskId,value':'actionDigest,decision,ownerScope,receiptDigest,schema,taskId')||r.schema!=='ourstudio.owner-clarification-answer.v1'||r.ownerScope!==query.ownerScope||r.taskId!==query.taskId||r.actionDigest!==query.actionDigest||!clarificationHash(receiptDigest)||r.decision!=='decline'&&(r.decision!=='answer'||typeof r.value!=='string'||!r.value.trim()||r.value.length>16000||r.value.includes('\0')))return false
 return receiptDigest===await import('./releaseProtocol').then(p=>p.sha256(JSON.stringify(body)))
}
/** Owner-local nonexportable AES-GCM receipts. Read never creates DB/key. Corrupt rows are unavailable, not absent. */
async function openOwnerClarificationAnswers(user:import('firebase/auth').User,current:()=>boolean,readOnly=true){
 const [{auth},{openDB},{sha256},{checkOwnerAdminGraphAccess},{requireExistingHistoryDatabase}]=await Promise.all([import('./firebase'),import('idb'),import('./releaseProtocol'),import('./firebaseOwnerAdminGraph'),import('./readOnlyHistoryDatabase')])
 const check=()=>{if(!current()||auth.currentUser!==user||!user.emailVerified)throw Error('Protected owner changed.')};check();if(!await checkOwnerAdminGraphAccess(user))throw Error('Protected owner authority unavailable.');check()
 const ownerScope=await sha256(user.uid),scope=await sha256(JSON.stringify([clarificationDatabase,user.uid]));if(readOnly)await requireExistingHistoryDatabase(clarificationDatabase);check()
 const db=await openDB(clarificationDatabase,1,{upgrade(d,_old,_new,tx){if(readOnly){void tx.done.catch(()=>{});tx.abort();return}d.createObjectStore('keys');d.createObjectStore('answers')}})
 try{let key:CryptoKey|undefined;if(readOnly)key=await db.get('keys',scope);else{const fresh=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);check();const tx=db.transaction('keys','readwrite'),old=await tx.store.get(scope);check();if(!old)await tx.store.add(fresh,scope);await tx.done;key=old??fresh}
 check();if(!key)throw Error('Owner clarification key unavailable.');const archiveKey=key
 const address=(q:AnswerQuery)=>[scope,q.taskId,q.actionDigest],aad=(q:AnswerQuery)=>clarificationEncoder.encode(JSON.stringify(address(q)))
 const queryCheck=(q:AnswerQuery)=>{check();if(q.ownerScope!==ownerScope||!clarificationTask(q.taskId)||!clarificationHash(q.actionDigest))throw Error('Exact protected clarification query required.')}
 async function read(q:AnswerQuery):Promise<{status:'unavailable'|'absent'|'present';ownerScope:string;taskId:string;actionDigest:string;receipt?:OwnerClarificationAnswer}>{queryCheck(q);try{const row=await db.get('answers',address(q));check();if(!row)return {...q,status:'absent'};const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:aad(q)},archiveKey,row.body),r=JSON.parse(new TextDecoder().decode(bytes));check();if(!await validClarificationAnswer(r,q))throw Error('Invalid clarification receipt.');check();return {...q,status:'present',receipt:r}}catch{check();return {...q,status:'unavailable'}}}
 async function retain(q:AnswerQuery,decision:'answer'|'decline',value:string|undefined,recheck:()=>Promise<boolean>){
  queryCheck(q);if(readOnly)throw Error('Read-only clarification history.');const body:OwnerAnswerBody={schema:'ourstudio.owner-clarification-answer.v1',...q,decision,...(value===undefined?{}:{value})},r={...body,receiptDigest:await sha256(JSON.stringify(body))};if(!await validClarificationAnswer(r,q)||!await recheck())throw Error('Exact current owner answer required.');check()
  const iv=crypto.getRandomValues(new Uint8Array(12)),encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(q)},archiveKey,clarificationEncoder.encode(JSON.stringify(r)));if(!await recheck())throw Error('Clarification scope changed.');check()
  const tx=db.transaction('answers','readwrite',{durability:'strict'});try{const old=await tx.store.get(address(q));check();if(old){await tx.done;const prior=await read(q);if(prior.receipt?.receiptDigest!==r.receiptDigest)throw Error('An existing owner answer differs; start a new exact review.');return prior.receipt}const count=await tx.store.count(IDBKeyRange.bound([scope,'',''],[scope,'\uffff','\uffff']));check();if(count>=200)throw Error('Owner clarification history capacity reached.');await tx.store.add({iv,body:encrypted},address(q));await tx.done}catch(error){try{tx.abort();void tx.done.catch(()=>{})}catch{}throw error}
  const saved=await read(q);if(saved.status!=='present'||saved.receipt?.receiptDigest!==r.receiptDigest)throw Error('Owner answer readback failed.');return saved.receipt
 }
 return {read,retain,close:()=>db.close()}
 }catch(e){db.close();throw e}
}
export async function readAuthenticatedSourceClarificationAnswer(user:import('firebase/auth').User,q:AnswerQuery,current:()=>boolean,signal:AbortSignal){
 const check=()=>current()&&!signal.aborted;try{const store=await openOwnerClarificationAnswers(user,check,true);try{return await store.read(q)}finally{store.close()}}catch{return {...q,status:'unavailable' as const}}
}
/** Call only from an existing explicit review confirmation or cancellation. No unlinked chat is converted into a task. */
export async function retainSourceClarificationReview(options:{user:import('firebase/auth').User;taskId:string;prompt:string;graph:import('./sourceModuleGraph').SourceModuleGraph;draft:import('./sourceLeafReview').SourceLeafDraft;scopeKey:string;decision:'answer'|'decline';current:()=>boolean}){
 const {user,taskId,prompt,graph,draft,scopeKey,decision,current}=options
 const {sourceLeafDraftReview,sourceLeafReviewInventory,pinSourceClarificationAction,exactClarificationTask}=await import('./sourceLeafReview')
 const [{auth},{readOwnerAdminGraph},{openMatrixDraftStore}]=await Promise.all([import('./firebase'),import('./firebaseOwnerAdminGraph'),import('./matrixGraphDraftStore')])
 const check=()=>current()&&auth.currentUser===user&&user.emailVerified
 if(!check())throw Error('Protected owner changed.');if(decision==='answer'&&!sourceLeafDraftReview(draft,sourceLeafReviewInventory(graph),scopeKey).review)throw Error('Exact reviewed replacement required.')
 const matrix=await openMatrixDraftStore(user.uid,check,true)
 let store:Awaited<ReturnType<typeof openOwnerClarificationAnswers>>|undefined
 try{const pinned=await matrix.read();if(!check()||scopeKey!==JSON.stringify([user.uid,pinned.revision]))throw Error('Protected Matrix review changed.');const q=await pinSourceClarificationAction(user.uid,taskId,graph,draft,pinned)
  const recheck=async()=>check()&&exactClarificationTask(await readOwnerAdminGraph(user),prompt)===taskId&&check()&&JSON.stringify(await matrix.read())===JSON.stringify(pinned)&&check()
  if(!await recheck())throw Error('Exact owner task or Matrix review changed.');store=await openOwnerClarificationAnswers(user,check,false);return await store.retain(q,decision,decision==='answer'?draft.code:undefined,recheck)
 }finally{store?.close();matrix.close()}
}
