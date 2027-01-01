import {ownerRevocationPolicyContract} from './owner-revocation-policy'
import {mainPromotionRecoveryContracts} from './main-promotion-recovery-v1'
import {automaticRepairContract} from './automatic-repair-v1'
import {priorityWorkflowContract} from './priority-workflows-v2'
import {canonicalMatrixContract as plannerContract} from './autonomous-planner-v1'
import {mediaContract} from './media-creation'
import {homeInterfaceContract} from './home-interface-v1'
import {nativeComputeContract} from './native-compute-v1'
import {codeOperationBridgeContract} from './code-operation-bridge-v1'
import {codeFourMapsContract} from './code-four-maps-v1'
import {chatRollupContract} from './chat-rollup-v1'
import {atomicLeafPolicyContract} from './atomic-leaf-policy-v1'
import {codeBridgeDepthContract} from './code-bridge-depth-v1'

const mainPromotionById=new Map(mainPromotionRecoveryContracts.map(r=>[r[0],r] as const))
function mainPromotionContract(id:string){const r=mainPromotionById.get(id);return r?{purpose:r[6],inputs:[...r[7]],outputs:[...r[8]],checks:[...r[9]]}:undefined}
/** Canonical instructions are projected as fresh values, separate from runtime proof. */
export function canonicalMatrixContract(id:string){
 return plannerContract(id)??mediaContract(id)??homeInterfaceContract(id)??nativeComputeContract(id)??codeOperationBridgeContract(id)??codeFourMapsContract(id)??chatRollupContract(id)??atomicLeafPolicyContract(id)??codeBridgeDepthContract(id)??priorityWorkflowContract(id)??ownerRevocationPolicyContract(id)??mainPromotionContract(id)??automaticRepairContract(id)
}
