import type {MatrixSeedRow} from './matrix-seed-types'
import {dependencyOrderingV2Contracts} from './dependency-ordering-v2'
import {candidateVerificationV2Contracts} from './candidate-verification-v2'
export {dependencyOrderingV2Contracts,candidateVerificationV2Contracts}
export const ORDER_VERIFICATION_V2_ROOTS=['matrix-v5-dependency-ordering-v2','matrix-v5-candidate-verification-v2'] as const
const contracts=[...dependencyOrderingV2Contracts,...candidateVerificationV2Contracts]
export const orderVerificationV2Rows:readonly MatrixSeedRow[]=contracts.map(r=>[r[0],r[1],r[2],r[3],r[4],r[5]])
const byId=new Map(contracts.map(r=>[r[0],r] as const))
export function orderVerificationV2Contract(id:string){const r=byId.get(id);return r?{purpose:r[6],inputs:[...r[7]],outputs:[...r[8]],checks:[...r[9]]}:undefined}
