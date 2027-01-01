import type {MatrixSeedRow} from './matrix-seed-types'
import {nativeComputePart1} from './native-compute-v1-part-1'
import {nativeComputePart2} from './native-compute-v1-part-2'
import {nativeComputePart3} from './native-compute-v1-part-3'
import {nativeComputePart4} from './native-compute-v1-part-4'
import {nativeComputePart5} from './native-compute-v1-part-5'
import {nativeComputePart6} from './native-compute-v1-part-6'
import {nativeComputePart7} from './native-compute-v1-part-7'
import {nativeComputePart8} from './native-compute-v1-part-8'
import {nativeComputePart9} from './native-compute-v1-part-9'
const contracts=[...nativeComputePart1,...nativeComputePart2,...nativeComputePart3,...nativeComputePart4,...nativeComputePart5,...nativeComputePart6,...nativeComputePart7,...nativeComputePart8,...nativeComputePart9]
export const nativeComputeRows:readonly MatrixSeedRow[]=contracts.map(r=>[r[0],r[1],r[2],r[3],r[4],r[5]])
export const nativeComputeParentAppend:Readonly<Record<string,readonly string[]>>={
  "design-648": [
    "matrix-native-compute-v1-root"
  ]
}
const byId=new Map(contracts.map(r=>[r[0],r] as const))
export function nativeComputeContract(id:string){const r=byId.get(id);return r?{purpose:r[6],inputs:[...r[7]],outputs:[...r[8]],checks:[...r[9]]}:undefined}
