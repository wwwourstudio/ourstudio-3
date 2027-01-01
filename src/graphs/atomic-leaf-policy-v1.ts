import {atomicLeafPolicyDepthContracts,atomicLeafPolicyDepthParentAppend} from './atomic-leaf-policy-depth'
import type {MatrixSeedRow} from './matrix-seed-types'
import {atomicLeafPolicyPart1} from './atomic-leaf-policy-v1-part-1'
import {atomicLeafPolicyPart2} from './atomic-leaf-policy-v1-part-2'
import {atomicLeafPolicyPart3} from './atomic-leaf-policy-v1-part-3'
export const ATOMIC_LEAF_POLICY_ROOT='matrix-v5-atomic-leaf-policy-v1'
export const atomicLeafPolicyParentAppend:Readonly<Record<string,readonly string[]>>={'design-6':[ATOMIC_LEAF_POLICY_ROOT]}
const contracts=[...atomicLeafPolicyPart1,...atomicLeafPolicyPart2,...atomicLeafPolicyPart3,...atomicLeafPolicyDepthContracts] as const
export const atomicLeafPolicyRows:readonly MatrixSeedRow[]=contracts.map(r=>[r[0],r[1],r[2],[...r[3],...(atomicLeafPolicyDepthParentAppend[r[0]]??[])],r[4],r[5]])
const byId=new Map(contracts.map(r=>[r[0],r] as const))
export function atomicLeafPolicyContract(id:string){const r=byId.get(id);return r?{purpose:r[6],inputs:[...r[7]],outputs:[...r[8]],checks:[...r[9]]}:undefined}
