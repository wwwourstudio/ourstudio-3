import {audioCreationV1Part1} from "./audio-creation-v1-part-1"
import {audioCreationV1Part2} from "./audio-creation-v1-part-2"
import {audioCreationV1Part3} from "./audio-creation-v1-part-3"
import {audioCreationV1Part4} from "./audio-creation-v1-part-4"
import type {PlannedMatrixContract} from "./autonomous-planner-types"
import type {MatrixSeedRow} from "./matrix-seed-types"
export const audioCreationContracts: readonly PlannedMatrixContract[] = [
  ...audioCreationV1Part1,
  ...audioCreationV1Part2,
  ...audioCreationV1Part3,
  ...audioCreationV1Part4,
]
export const audioCreationRows: readonly MatrixSeedRow[] = audioCreationContracts.map(r=>[r[0],r[1],r[2],r[3],r[4],r[5]])
export const audioCreationPlacement: Readonly<Record<string,readonly string[]>> = {"design-2": ["axiom-audio-v1-cbdb68ca8db12097c9"]}
