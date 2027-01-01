import type {PlannedMatrixContract} from './autonomous-planner-types'
export const EXACT_RELEASE_V2_ROOT='matrix-v5-exact-release-v2'
export const releaseId=(id:string)=>EXACT_RELEASE_V2_ROOT+'-'+id
type Contract=readonly [id:string,label:string,purpose:string,inputs:readonly string[],outputs:readonly string[],checks:readonly string[],requires?:readonly string[]]
export type ReleaseTree=Contract&{children?:readonly ReleaseTree[]}
export const leaf=(id:string,label:string,purpose:string,inputs:readonly string[],outputs:readonly string[],checks:readonly string[],requires:readonly string[]=[]):ReleaseTree=>[id,label,purpose,inputs,outputs,checks,requires]
export const branch=(id:string,label:string,purpose:string,inputs:readonly string[],outputs:readonly string[],checks:readonly string[],children:readonly ReleaseTree[],requires:readonly string[]=[]):ReleaseTree=>Object.assign([id,label,purpose,inputs,outputs,checks,requires] as const,{children})
/** Nested authored contracts, not inferred readiness. Stable IDs are intentionally
 * independent of row order. The canonical root is a planned workflow map;
 * conditional paths require a separately qualified execution controller. */
export function rows(node:ReleaseTree):PlannedMatrixContract[]{
 const [id,label,purpose,inputs,outputs,checks,requires=[]]=node,children=node.children??[]
 return [[releaseId(id),label,'protected',children.map(c=>releaseId(c[0])),null,requires,purpose,inputs,outputs,checks],...children.flatMap(rows)]
}
/** Ordered containment from domain to one atomic operation family; group
 * contracts are explicitly authored, with no generated generic leaf names. */
export function flow(groups:readonly Contract[],leaves:readonly ReleaseTree[]):ReleaseTree{
 if(groups.length<1||!leaves.length)throw Error('Release workflow has no atomic operations.')
 let children=leaves
 for(const [id,label,purpose,inputs,outputs,checks,requires] of [...groups].reverse())children=[branch(id,label,purpose,inputs,outputs,checks,children,requires)]
 return children[0]
}
