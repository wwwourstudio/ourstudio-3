import {dojoAutonomousV2RefinementParentAppend} from './dojo-autonomous-v2-refinement'
import {PRIORITY_WORKFLOW_ROOTS,priorityWorkflowRows} from './priority-workflows-v2'
import type {MatrixSeedRow} from './matrix-seed-types'
import {mediaRows,mediaParentAppend} from './media-creation'
import {HOME_INTERFACE_ROOT,homeInterfaceRows} from './home-interface-v1'
import {nativeComputeRows,nativeComputeParentAppend} from './native-compute-v1'
import {codeOperationBridgeRows,codeOperationBridgeParentAppend} from './code-operation-bridge-v1'
import {codeFourMapsRows,codeFourMapsParentAppend} from './code-four-maps-v1'
import {chatRollupRows,CHAT_ROLLUP_ROOT} from './chat-rollup-v1'
import {atomicLeafPolicyRows,atomicLeafPolicyParentAppend} from './atomic-leaf-policy-v1'
import {codeBridgeDepthRows,codeBridgeDepthParentAppend} from './code-bridge-depth-v1'

/** Preserve existing seed order; extensions append only explicitly declared edges. */
export const extensionRows:readonly MatrixSeedRow[]=[...mediaRows,...homeInterfaceRows,...nativeComputeRows,...codeOperationBridgeRows,...codeFourMapsRows,...chatRollupRows,...atomicLeafPolicyRows,...codeBridgeDepthRows,...priorityWorkflowRows]
export const extensionParentAppend:Readonly<Record<string,readonly string[]>>={
 ...mediaParentAppend,
 ...nativeComputeParentAppend,
 ...codeOperationBridgeParentAppend,
 ...codeFourMapsParentAppend,
 ...atomicLeafPolicyParentAppend,
 ...codeBridgeDepthParentAppend,
 ...dojoAutonomousV2RefinementParentAppend,
 'matrix-v5-10000':[...(codeOperationBridgeParentAppend['matrix-v5-10000']??[]),...PRIORITY_WORKFLOW_ROOTS],
 'design-256':[CHAT_ROLLUP_ROOT],
 'design-3':[HOME_INTERFACE_ROOT],
}
