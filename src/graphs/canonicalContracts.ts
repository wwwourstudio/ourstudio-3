import {canonicalMatrixContract as plannerContract} from './autonomous-planner-v1'
import {mediaContract} from './media-creation'
import {homeInterfaceContract} from './home-interface-v1'
import {nativeComputeContract} from './native-compute-v1'
import {codeOperationBridgeContract} from './code-operation-bridge-v1'

/** Canonical instructions are projected as fresh values, separate from runtime proof. */
export function canonicalMatrixContract(id:string){
 return plannerContract(id)??mediaContract(id)??homeInterfaceContract(id)??nativeComputeContract(id)??codeOperationBridgeContract(id)
}
