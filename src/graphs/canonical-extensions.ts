import type {MatrixSeedRow} from './matrix-seed-types'
import {mediaRows,mediaParentAppend} from './media-creation'
import {HOME_INTERFACE_ROOT,homeInterfaceRows} from './home-interface-v1'
import {nativeComputeRows,nativeComputeParentAppend} from './native-compute-v1'

/** Preserve existing seed order; extensions append only explicitly declared edges. */
export const extensionRows:readonly MatrixSeedRow[]=[...mediaRows,...homeInterfaceRows,...nativeComputeRows]
export const extensionParentAppend:Readonly<Record<string,readonly string[]>>={
 ...mediaParentAppend,
 ...nativeComputeParentAppend,
 'design-3':[HOME_INTERFACE_ROOT],
}
