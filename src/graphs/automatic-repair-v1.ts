import type {MatrixSeedRow} from './matrix-seed-types'
import {automaticRepairPart1} from './automatic-repair-v1-part-1'
import {automaticRepairPart2} from './automatic-repair-v1-part-2'
import {automaticRepairPart3} from './automatic-repair-v1-part-3'
import {automaticRepairPart4} from './automatic-repair-v1-part-4'
import {automaticRepairPart5} from './automatic-repair-v1-part-5'
import {automaticRepairPart6} from './automatic-repair-v1-part-6'
export const AUTOMATIC_REPAIR_ROOT='matrix-v5-automatic-repair-v1'
export const automaticRepairParentAppend:Readonly<Record<string,readonly string[]>>={'design-353':[AUTOMATIC_REPAIR_ROOT]}
const contracts=[...automaticRepairPart1,...automaticRepairPart2,...automaticRepairPart3,...automaticRepairPart4,...automaticRepairPart5,...automaticRepairPart6]
export const automaticRepairRows:readonly MatrixSeedRow[]=contracts.map(r=>[r[0],r[1],r[2],r[3],r[4],r[5]])
const byId=new Map(contracts.map(r=>[r[0],r] as const))
export function automaticRepairContract(id:string){const r=byId.get(id);return r?{purpose:r[6],inputs:[...r[7]],outputs:[...r[8]],checks:[...r[9]]}:undefined}
