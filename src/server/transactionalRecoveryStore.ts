import {sameRecoveryDigest,type RecoveryStore} from './accountSecurityRoutes.ts'
type Pending=Parameters<RecoveryStore['issue']>[0]
export type RecoveryRecord={uid:string;backupEmail:string|null;deviceCount:number;pending:Pending|null;lastIssueAt:number}
/** A production deployment must supply durable server-only atomic transactions.
 * Client SDK writes cannot invoke this authority. */
export type RecoveryTransactionPort={
 read(uid:string):Promise<RecoveryRecord|null>
 transact<T>(uid:string,update:(current:RecoveryRecord|null)=>{record:RecoveryRecord;result:T}):Promise<T>
}
const initial=(uid:string):RecoveryRecord=>({uid,backupEmail:null,deviceCount:0,pending:null,lastIssueAt:0})
const safe=(uid:string,r:RecoveryRecord|null)=>{if(r&&r.uid!==uid)throw Error('Recovery owner mismatch');return r??initial(uid)}
export function createTransactionalRecoveryStore(port:RecoveryTransactionPort):RecoveryStore{return {
 async read(uid){const r=safe(uid,await port.read(uid));return {backupEmail:r.backupEmail,deviceCount:r.deviceCount}},
 async issue(pending,now){return port.transact(pending.uid,current=>{const r=safe(pending.uid,current);if(r.lastIssueAt&&now-r.lastIssueAt<60_000)return {record:r,result:false};return {record:{...r,pending:{...pending},lastIssueAt:now},result:true}})},
 async finish(uid,id,digest,now){return port.transact(uid,current=>{const r=safe(uid,current),p=r.pending;if(!p||p.uid!==uid||p.id!==id||p.expiresAt<=now||p.attempts>=5)return {record:r,result:'rejected' as const};if(!sameRecoveryDigest(p.digest,digest))return {record:{...r,pending:{...p,attempts:p.attempts+1}},result:'rejected' as const};return {record:{...r,backupEmail:p.email,pending:null},result:'verified' as const}})},
 async cancel(uid,id){await port.transact(uid,current=>{const r=safe(uid,current);return {record:r.pending?.id===id?{...r,pending:null}:r,result:null}})}
}}
