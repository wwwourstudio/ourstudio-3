import {openOwnerMixedSourceArchive,type MixedSourceHistory,matchesMixedSourceReview} from './ownerMixedSourceArchive'
import type {MixedSourceAssembly,MixedSourceCompileReceipt} from './mixedSourceAssembly'
/** Reserve exact confirmed review before external compiler dispatch. Reopening
 * an interrupted reservation or already completed result never dispatches. */
export async function confirmMixedSourceWithArchive(owner:string,exact:MixedSourceAssembly,current:()=>boolean,compile:()=>Promise<MixedSourceCompileReceipt>,verifyAfter:()=>Promise<MixedSourceAssembly>){
 const archive=await openOwnerMixedSourceArchive(owner,current);let reservation:MixedSourceHistory|undefined
 try{
  const saved=await archive.reserve(exact);if(!saved.won){if(saved.record.receipt)return saved.record.receipt;throw Error('A confirmation already exists. Its outcome is uncertain; no automatic retry.')}
  reservation=saved.record
  const result=await compile(),after=await verifyAfter();if(after.digest!==exact.digest||!current())throw Error('Current private Matrix or child evidence changed. Compiler result not adopted.')
  const terminal=await archive.finish(reservation,result);if(!terminal.receipt)throw Error('Encrypted compiler receipt unavailable.')
  return terminal.receipt
 }catch(e){if(reservation&&current())try{const prior=await archive.read(reservation.assemblyDigest);if(prior?.recordDigest===reservation.recordDigest)await archive.finish(reservation)}catch{/* Reservation remains; no retry permission. */}throw e}finally{archive.close()}
}
/** Reconstruct current review from the original owner-encrypted child artifacts.
 * History without matching current source/Matrix stays preserved, not adopted. */
export async function readCurrentMixedSourceHistory(owner:string,current:()=>boolean,pins:{sourceRevision:string;sourceTree:string;matrixRevision:number},prepare:(sourceDigest:string,moduleDigest:string)=>Promise<MixedSourceAssembly>):Promise<{review:MixedSourceAssembly;history:MixedSourceHistory}|null>{
 let archive:Awaited<ReturnType<typeof openOwnerMixedSourceArchive>>|undefined
 try{archive=await openOwnerMixedSourceArchive(owner,current,true);const h=await archive.history();for(const history of h.records){if(!current())return null;if(history.sourceRevision!==pins.sourceRevision||history.sourceTree!==pins.sourceTree||history.matrixRevision!==pins.matrixRevision)continue
 try{const review=await prepare(history.sourceDigest,history.moduleDigest);if(matchesMixedSourceReview(history,review)&&current())return {review,history}}catch{if(!current())return null}}
 return null
 }catch{return null}finally{archive?.close()}
}

/** Dedicated inert metadata checkpoint. Uses the existing owner-local encrypted
 * reservation pattern, not the module/synthesis archive or a publish path.
 * A trusted native receipt reader must be configured separately; callers cannot
 * submit a compiler success object. Stale reviews cannot be reused. */
export async function openOwnerCuratedGlslMetadataArchive(
 owner:string,current:()=>boolean,ctx:import('./sourceAssemblyFiles').CuratedGlslMetadataContext,
 readTrustedCompileReceipt:(digest:string)=>Promise<unknown>,readOnly=false
){
 const [{openDB},{requireExistingHistoryDatabase},{canonicalJson,sha256}]=await Promise.all([import('idb'),import('./readOnlyHistoryDatabase'),import('./releaseProtocol')]);const enc=new TextEncoder(),hex=(x:unknown)=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),check=(f:()=>boolean)=>{if(!f())throw Error('Owner session changed.')}
 const dbName='ourstudio-owner-curated-glsl-assets-v1',recordSchema='ourstudio.curated-glsl-history.v1'
 const guard=()=>{check(current);if(ctx.signal.aborted||!ctx.current())throw Error('Curated review scope changed.')};guard();if(!owner||owner.length>128)throw Error('Exact owner required.')
 const ownerScope=await sha256(owner),scope=await sha256(JSON.stringify([dbName,'system:ourstudio',owner]))
 if(readOnly)await requireExistingHistoryDatabase(dbName)
 const db=await openDB(dbName,1,{upgrade(d,_old,_new,tx){if(readOnly){void tx.done.catch(()=>{});tx.abort();return}d.createObjectStore('keys');d.createObjectStore('records')}})
 try{
  let key:CryptoKey|undefined
  if(readOnly)key=await db.get('keys',scope)
  else{const fresh=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);guard();const tx=db.transaction('keys','readwrite'),old=await tx.store.get(scope);if(!old)await tx.store.add(fresh,scope);await tx.done;key=old??fresh}
  guard();if(!key)throw Error('Curated metadata archive key unavailable.')
  const archiveKey=key,{verifyReviewedCuratedGlslMetadataAssets,validCuratedGlslMetadataCompileReceipt}=await import('./sourceAssemblyFiles')
  type Candidate=import('./sourceAssemblyFiles').CuratedGlslMetadataCandidate
  type Receipt=import('./sourceAssemblyFiles').CuratedGlslMetadataCompileReceipt
  type Record={schema:string;candidate:Candidate;sequence:0|1;receipt?:Receipt;recordDigest:string;publishAuthorized:false}
  type Row={sequence:0|1;iv:Uint8Array<ArrayBuffer>;body:ArrayBuffer}
  const address=(id:string)=>[scope,id],aad=(id:string,s:0|1)=>enc.encode(JSON.stringify([recordSchema,scope,id,s]))
  const sealRecord=async(body:Omit<Record,'recordDigest'>):Promise<Record>=>({...body,recordDigest:await sha256(canonicalJson(body))})
  async function validRecord(r:Record,id:string){
   if(!r||r.schema!==recordSchema||r.candidate?.ownerScope!==ownerScope||r.candidate.candidateDigest!==id||r.publishAuthorized!==false||!([0,1] as const).includes(r.sequence)||Boolean(r.receipt)!==(r.sequence===1)||Object.keys(r).sort().join(',')!==(r.sequence===1?'candidate,publishAuthorized,receipt,recordDigest,schema,sequence':'candidate,publishAuthorized,recordDigest,schema,sequence'))return false
   if(!await verifyReviewedCuratedGlslMetadataAssets(r.candidate,ctx))return false
   if(r.receipt){
    if(!await validCuratedGlslMetadataCompileReceipt(r.receipt,r.candidate))return false
    const state=await ctx.readFullSourceState(),files=[...state.files,...r.candidate.files.map(f=>({path:f.path,sha:f.blob,mode:f.mode}))].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0)
    if(r.receipt.manifestDigest!==await sha256(JSON.stringify(files)))return false
   }
   const {recordDigest,...body}=r;return recordDigest===await sha256(canonicalJson(body))
  }
  async function decode(id:string,row:Row|undefined):Promise<Record|null>{if(!row)return null;try{const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:aad(id,row.sequence)},archiveKey,row.body),r=JSON.parse(new TextDecoder().decode(clear));guard();return row.sequence===r.sequence&&await validRecord(r,id)?r:null}catch{return null}}
  async function read(id:string){guard();if(!hex(id))return null;return decode(id,await db.get('records',address(id)))}
  async function encode(r:Record):Promise<Row>{if(!await validRecord(r,r.candidate.candidateDigest))throw Error('Curated metadata evidence invalid.');const iv=crypto.getRandomValues(new Uint8Array(12)),body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(r.candidate.candidateDigest,r.sequence)},archiveKey,enc.encode(JSON.stringify(r)));guard();return {sequence:r.sequence,iv,body}}
  async function reserve(c:Candidate){
   guard();if(readOnly||c.ownerScope!==ownerScope||!await verifyReviewedCuratedGlslMetadataAssets(c,ctx))throw Error('Reviewed current curated candidate required.')
   const id=c.candidateDigest,existing=await db.get('records',address(id));if(existing){const r=await decode(id,existing);if(!r)throw Error('Curated reservation unavailable; no replay.');return {won:false,record:r}}
   const r=await sealRecord({schema:recordSchema,candidate:structuredClone(c),sequence:0,publishAuthorized:false}),envelope=await encode(r);let won=false
   try{const tx=db.transaction('records','readwrite',{durability:'strict'});const count=await tx.store.count(IDBKeyRange.bound([scope,''],[scope,'\uffff']));if(count>=16){tx.abort();void tx.done.catch(()=>{});throw Error('Curated archive capacity reached.')}await Promise.all([tx.store.add(envelope,address(id)),tx.done]);won=true}catch(e){if((e as Error).name!=='ConstraintError')throw e}
   const saved=await read(id);if(!saved||won&&saved.recordDigest!==r.recordDigest)throw Error('Curated review checkpoint readback failed.');return {won,record:saved}
  }
  async function finish(reservation:Record){
   guard();if(readOnly||reservation.sequence!==0||!await validRecord(reservation,reservation.candidate.candidateDigest))throw Error('Exact current curated reservation required.')
   const id=reservation.candidate.candidateDigest,snapshot:Row|undefined=await db.get('records',address(id)),prior=await decode(id,snapshot)
   if(!snapshot||!prior||prior.recordDigest!==reservation.recordDigest)throw Error('Curated reservation changed.')
   const native=await readTrustedCompileReceipt(id);guard()
   if(!await validCuratedGlslMetadataCompileReceipt(native,reservation.candidate))throw Error('Trusted exact native compiler receipt unavailable.')
   const next=await sealRecord({schema:recordSchema,candidate:reservation.candidate,sequence:1,receipt:structuredClone(native) as Receipt,publishAuthorized:false}),envelope=await encode(next)
   const tx=db.transaction('records','readwrite',{durability:'strict'}),live:Row|undefined=await tx.store.get(address(id));const same=(a:ArrayBuffer|Uint8Array,b:ArrayBuffer|Uint8Array)=>{const x=new Uint8Array(a),y=new Uint8Array(b);return x.length===y.length&&x.every((v,i)=>v===y[i])}
   if(!ctx.current()||ctx.signal.aborted||!current()||!live||live.sequence!==0||!same(live.iv,snapshot.iv)||!same(live.body,snapshot.body)){tx.abort();void tx.done.catch(()=>{});throw Error('Curated reservation changed; no evidence overwritten.')}
   await tx.store.put(envelope,address(id));await tx.done;const saved=await read(id);if(!saved||saved.recordDigest!==next.recordDigest)throw Error('Curated compiler receipt checkpoint failed.');return saved
  }
  return {reserve,finish,read,close:()=>db.close()}
 }catch(error){db.close();throw error}
}
