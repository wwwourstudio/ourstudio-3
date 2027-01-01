import type {PlannedMatrixContract} from './autonomous-planner-types'
export const LIVE_DOJO_ACCEPTANCE_V3_ROOT='matrix-v5-live-dojo-acceptance-v3'
export const acceptanceId=(suffix:string)=>LIVE_DOJO_ACCEPTANCE_V3_ROOT+'-'+suffix
type Contract=readonly [id:string,label:string,purpose:string,inputs:readonly string[],outputs:readonly string[],checks:readonly string[],requires?:readonly string[]]
type Node=Contract&{children?:readonly Node[]}
export const leaf=(id:string,label:string,purpose:string,inputs:readonly string[],outputs:readonly string[],checks:readonly string[],requires:readonly string[]=[]):Node=>[id,label,purpose,inputs,outputs,checks,requires]
export const branch=(id:string,label:string,purpose:string,inputs:readonly string[],outputs:readonly string[],checks:readonly string[],children:readonly Node[],requires:readonly string[]=[]):Node=>Object.assign([id,label,purpose,inputs,outputs,checks,requires] as const,{children})
export function flow(groups:readonly Contract[],leaves:readonly Node[]):Node{if(groups.length<5||!leaves.length)throw Error('Acceptance path needs meaningful atomic depth.');let children=leaves;for(const [id,label,purpose,inputs,outputs,checks,requires] of [...groups].reverse())children=[branch(id,label,purpose,inputs,outputs,checks,children,requires)];return children[0]}
export function rows(node:Node):PlannedMatrixContract[]{const [id,label,purpose,inputs,outputs,checks,requires=[]]=node,children=node.children??[];return [[acceptanceId(id),label,'protected',children.map(c=>acceptanceId(c[0])),null,requires,purpose,inputs,outputs,checks],...children.flatMap(rows)]}
