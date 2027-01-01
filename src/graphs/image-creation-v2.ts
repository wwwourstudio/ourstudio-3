import {imageCreationV2Part1} from "./image-creation-v2-part-1"
import {imageCreationV2Part2} from "./image-creation-v2-part-2"
import {imageCreationV2Part3} from "./image-creation-v2-part-3"
import {imageCreationV2Part4} from "./image-creation-v2-part-4"
import {imageCreationV2Part5} from "./image-creation-v2-part-5"
import type {PlannedMatrixContract} from "./autonomous-planner-types"
import type {MatrixSeedRow} from "./matrix-seed-types"
export const imageCreationContracts: readonly PlannedMatrixContract[] = [
  ...imageCreationV2Part1,
  ...imageCreationV2Part2,
  ...imageCreationV2Part3,
  ...imageCreationV2Part4,
  ...imageCreationV2Part5,
]
export const imageCreationRows: readonly MatrixSeedRow[] = imageCreationContracts.map(r=>[r[0],r[1],r[2],r[3],r[4],r[5]])
export const imageCreationPlacement: Readonly<Record<string,readonly string[]>> = {"design-2": ["axiom-image-v1-b58878f6e2221932b9"]}
