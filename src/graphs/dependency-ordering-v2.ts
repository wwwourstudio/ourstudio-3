import type {PlannedMatrixContract} from './autonomous-planner-types'
import {dependencyOrderingV2ContractsPart1} from './dependency-ordering-v2-part-1'
import {dependencyOrderingV2ContractsPart2} from './dependency-ordering-v2-part-2'
import {dependencyOrderingV2ContractsPart3} from './dependency-ordering-v2-part-3'
import {dependencyOrderingV2ContractsPart4} from './dependency-ordering-v2-part-4'
import {dependencyOrderingV2ContractsPart5} from './dependency-ordering-v2-part-5'
export const dependencyOrderingV2Contracts:readonly PlannedMatrixContract[]=[...dependencyOrderingV2ContractsPart1,...dependencyOrderingV2ContractsPart2,...dependencyOrderingV2ContractsPart3,...dependencyOrderingV2ContractsPart4,...dependencyOrderingV2ContractsPart5]
