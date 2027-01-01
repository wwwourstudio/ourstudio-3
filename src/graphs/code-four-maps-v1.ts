import type {MatrixSeedRow} from './matrix-seed-types'
import {codeFourMapsPart1} from './code-four-maps-v1-part-1'
import {codeFourMapsPart2} from './code-four-maps-v1-part-2'
import {codeFourMapsPart3} from './code-four-maps-v1-part-3'
import {codeFourMapsPart4} from './code-four-maps-v1-part-4'
import {codeFourMapsPart5} from './code-four-maps-v1-part-5'
import {codeFourMapsPart6} from './code-four-maps-v1-part-6'
import {codeFourMapsPart7} from './code-four-maps-v1-part-7'
import {codeFourMapsPart8} from './code-four-maps-v1-part-8'
import {codeFourMapsPart9} from './code-four-maps-v1-part-9'
import {codeFourMapsPart10} from './code-four-maps-v1-part-10'
export const CODE_FOUR_MAP_ROOTS=["matrix-v5-code-fourmaps-v1-1","matrix-v5-code-fourmaps-v1-2","matrix-v5-code-fourmaps-v1-3","matrix-v5-code-fourmaps-v1-4"] as const
export const codeFourMapsParentAppend:Readonly<Record<string,readonly string[]>>={'matrix-v5-code-bridge-v1':CODE_FOUR_MAP_ROOTS}
const contracts=[...codeFourMapsPart1,...codeFourMapsPart2,...codeFourMapsPart3,...codeFourMapsPart4,...codeFourMapsPart5,...codeFourMapsPart6,...codeFourMapsPart7,...codeFourMapsPart8,...codeFourMapsPart9,...codeFourMapsPart10] as const
export const codeFourMapsRows:readonly MatrixSeedRow[]=contracts.map(r=>[r[0],r[1],r[2],r[3],r[4],r[5]])
const byId=new Map(contracts.map(r=>[r[0],r] as const))
export function codeFourMapsContract(id:string){const r=byId.get(id);return r?{purpose:r[6],inputs:[...r[7]],outputs:[...r[8]],checks:[...r[9]]}:undefined}
