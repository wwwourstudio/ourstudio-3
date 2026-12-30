// Digest-only per-scope local transition history. This is not an account or
// publication receipt. No project body, owner ID, prompt or private content.
import type {GoalPassReceipt} from './localGoalPass'
export type GoalLedgerRow={kind:'pass'|'undo';before:string;after:string;plan:string;fixed:number;attached:number;siblings:number;at:number}
const hash=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
export function goalLedgerRow(receipt:GoalPassReceipt,kind:'pass'|'undo',at=Date.now()):GoalLedgerRow{
 if(![receipt.beforeDigest,receipt.afterDigest,receipt.planDigest,receipt.scope.ownerScope].every(hash)||!Number.isSafeInteger(at)||at<0)throw Error('Invalid ledger receipt')
 return {kind,before:receipt.beforeDigest,after:receipt.afterDigest,plan:receipt.planDigest,fixed:receipt.fixedNodeIds.length,attached:receipt.attached.length,siblings:receipt.unchangedSiblingDigests.length,at}
}
export function appendGoalLedger(receipt:GoalPassReceipt,kind:'pass'|'undo',storage:Pick<Storage,'getItem'|'setItem'>=localStorage):boolean{
 try{const key='ourstudio.goal-ledger.v1.'+receipt.scope.ownerScope,row=goalLedgerRow(receipt,kind),raw=JSON.parse(storage.getItem(key)||'[]')
 const valid=(x:unknown):x is GoalLedgerRow=>{const r=x as GoalLedgerRow;return !!r&&Object.keys(r).sort().join(',')==='after,at,attached,before,fixed,kind,plan,siblings'&&['pass','undo'].includes(r.kind)&&[r.before,r.after,r.plan].every(hash)&&[r.at,r.fixed,r.attached,r.siblings].every(x=>Number.isSafeInteger(x)&&x>=0)}
 if(!Array.isArray(raw)||raw.some(x=>!valid(x)))return false
 const next=[...raw.slice(-63),row];storage.setItem(key,JSON.stringify(next));return storage.getItem(key)===JSON.stringify(next)
 }catch{return false}
}
