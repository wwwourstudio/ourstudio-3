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
