import type {QueueNode} from './server/adminWorkQueue'

export type QueueExecutionState=QueueNode['status']
const hash=(value:unknown):value is string=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)
const hasVerifiedReceipt=(n:QueueNode)=>Boolean(n.receipt?.kind==='graph-structure'&&hash(n.receipt.digest)&&Number.isSafeInteger(n.receipt.nodes)&&n.receipt.nodes>0&&Number.isSafeInteger(n.receipt.checks)&&n.receipt.checks>=0||n.sourceReceipt&&['neo-source-leaf','staged-source','compiler-checks','candidate-branch'].includes(n.sourceReceipt.kind)&&hash(n.sourceReceipt.digest)&&typeof n.sourceReceipt.detail==='string'&&n.sourceReceipt.detail.trim()&&Number.isFinite(Date.parse(n.sourceReceipt.observedAt)))

/** Project authorized queue evidence without treating static health or imported labels as execution. */
export function queueExecutionStatuses(nodes:readonly QueueNode[]):Map<string,QueueExecutionState>{
 const by=new Map(nodes.map(n=>[n.id,n])),result=new Map<string,QueueExecutionState>(),active=new Set<string>()
 const visit=(id:string):QueueExecutionState=>{
  const known=result.get(id);if(known)return known
  const n=by.get(id);if(!n||active.has(id))return 'planned'
  active.add(id)
  // A verified branch may summarize verified child actions, but a bare
  // status label, imported historical label or dispatch alone is not proof.
  const state=n.historical!==null?'planned':n.status==='verified'?(hasVerifiedReceipt(n)||n.children.length>0&&n.children.every(c=>visit(c)==='verified')?'verified':'planned'):n.status
  active.delete(id);result.set(id,state);return state
 }
 for(const n of nodes)visit(n.id)
 return result
}
