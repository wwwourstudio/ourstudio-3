/** Versioned local admission policy, not a learned Matrix/JEPA model.
 * It receives graph topology only, never user prompts, facts, media or credentials.
 * Work units are a conservative bound of one pinned recipe per graph node, not
 * a runtime prediction or GPU benchmark. One worker can execute this compiler. */
export const LOCAL_MATRIX_POLICY = 'matrix.local-admission.v1' as const
export const LOCAL_MATRIX_LIMITS = Object.freeze({nodes:8,inputBytes:131072,deadlineMs:15000})
export type MatrixLeaseScope = 'same-origin'|'tab-only'
export type MatrixGraphNode<Id extends string = string> = {id:Id;deps:readonly Id[]}

export function planLocalMatrixGraph<Id extends string>(nodes:readonly MatrixGraphNode<Id>[],budget:number,inputBytes:number) {
  if (!Number.isSafeInteger(budget)||budget<1||budget>LOCAL_MATRIX_LIMITS.nodes||!Array.isArray(nodes)||!nodes.length||nodes.length>budget)
    throw Error('This graph exceeds the local node budget.')
  if (!Number.isSafeInteger(inputBytes)||inputBytes<0||inputBytes>LOCAL_MATRIX_LIMITS.inputBytes)
    throw Error('This action exceeds the local worker input budget.')
  const depth = new Map<Id,number>()
  const checks:Id[]=[]
  let criticalPathUnits=0
  for (const node of nodes) {
    if (!node||typeof node.id!=='string'||!node.id||!Array.isArray(node.deps)||depth.has(node.id)||new Set(node.deps).size!==node.deps.length||node.deps.some((dep:Id)=>!depth.has(dep)))
      throw Error('Invalid dependency order.')
    const d=1+Math.max(0,...node.deps.map((dep:Id)=>depth.get(dep)!))
    depth.set(node.id,d);checks.push(node.id);criticalPathUnits=Math.max(criticalPathUnits,d)
  }
  return {policy:LOCAL_MATRIX_POLICY,device:'local-cpu' as const,concurrency:1 as const,budget,checks,
    workUnitsUpperBound:checks.length,criticalPathUnits,inputBytes,maxInputBytes:LOCAL_MATRIX_LIMITS.inputBytes,
    deadlineMs:LOCAL_MATRIX_LIMITS.deadlineMs}
}

// Concurrency is origin-wide only where Web Locks is supported. The fallback
// is explicitly tab-only. Do not steal a lock, queue an old owner approval,
// start remote work, or report more capacity than this browser can verify.
const LEASE_NAME='ourstudio.matrix.local-neo.v1'
let occupied=false
export async function withLocalMatrixLease<T>(run:(scope:MatrixLeaseScope)=>Promise<T>):Promise<T> {
  const busy=()=>Error('Local compute is busy in another website or window. Your draft is unchanged; retry when it finishes.')
  if(occupied)throw busy()
  occupied=true
  try {
    const manager=typeof navigator==='undefined'?undefined:navigator.locks
    if(!manager||typeof manager.request!=='function')return await run('tab-only')
    return await manager.request(LEASE_NAME,{mode:'exclusive',ifAvailable:true},async lock=>{
      if(!lock)throw busy()
      return run('same-origin')
    })
  } finally { occupied=false }
}
