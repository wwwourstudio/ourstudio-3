import type {MatrixSeedRow} from './matrix-seed-types'
import {videoDepthPart1} from './video-depth-v1-part-1'
import {videoDepthPart2} from './video-depth-v1-part-2'
import {videoDepthPart3} from './video-depth-v1-part-3'
import {videoDepthPart4} from './video-depth-v1-part-4'
import {videoDepthPart5} from './video-depth-v1-part-5'
import {videoDepthPart6} from './video-depth-v1-part-6'
const contracts=[...videoDepthPart1,...videoDepthPart2,...videoDepthPart3,...videoDepthPart4,...videoDepthPart5,...videoDepthPart6]
export const videoDepthRows: readonly MatrixSeedRow[]=contracts.map(r=>[r[0],r[1],r[2],r[3],r[4],r[5]])
export const videoDepthParentAppend:Readonly<Record<string,readonly string[]>>={
  "design-2": [
    "matrix-video-v1-root"
  ]
}
const byId=new Map(contracts.map(r=>[r[0],r] as const))
export function videoDepthContract(id:string){const r=byId.get(id);return r?{purpose:r[6],inputs:[...r[7]],outputs:[...r[8]],checks:[...r[9]]}:undefined}
