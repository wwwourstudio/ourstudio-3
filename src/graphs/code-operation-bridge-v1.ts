import type {MatrixSeedRow} from './matrix-seed-types'
import {codeOperationBridgePart1} from './code-operation-bridge-v1-part-1'
import {codeOperationBridgePart2} from './code-operation-bridge-v1-part-2'
import {codeOperationBridgePart3} from './code-operation-bridge-v1-part-3'
import {codeOperationBridgePart4} from './code-operation-bridge-v1-part-4'
import {codeOperationBridgePart5} from './code-operation-bridge-v1-part-5'
import {codeOperationBridgePart6} from './code-operation-bridge-v1-part-6'
import {codeOperationBridgePart7} from './code-operation-bridge-v1-part-7'
import {codeOperationBridgePart8} from './code-operation-bridge-v1-part-8'
import {codeOperationBridgePart9} from './code-operation-bridge-v1-part-9'
import {codeOperationBridgePart10} from './code-operation-bridge-v1-part-10'
export const CODE_OPERATION_BRIDGE_ROOT='matrix-v5-code-bridge-v1'
export const codeOperationBridgeParentAppend:Readonly<Record<string,readonly string[]>>={'matrix-v5-10000':[CODE_OPERATION_BRIDGE_ROOT]}
const contracts=[...codeOperationBridgePart1,...codeOperationBridgePart2,...codeOperationBridgePart3,...codeOperationBridgePart4,...codeOperationBridgePart5,...codeOperationBridgePart6,...codeOperationBridgePart7,...codeOperationBridgePart8,...codeOperationBridgePart9,...codeOperationBridgePart10] as const
export const codeOperationBridgeRows:readonly MatrixSeedRow[]=contracts.map(r=>[r[0],r[1],r[2],r[3],r[4],r[5]])
const byId=new Map(contracts.map(r=>[r[0],r] as const))
export function codeOperationBridgeContract(id:string){const r=byId.get(id);return r?{purpose:r[6],inputs:[...r[7]],outputs:[...r[8]],checks:[...r[9]]}:undefined}
