import type {MatrixSeedRow} from './matrix-seed-types'
import {audioCreationContracts,audioCreationRows,audioCreationPlacement} from './audio-creation-v1'
import {imageCreationContracts,imageCreationRows,imageCreationPlacement} from './image-creation-v2'
import {videoDepthRows,videoDepthParentAppend,videoDepthContract} from './video-depth-v1'
import {videoMaxDepthRows,videoMaxDepthParentAppend,videoMaxDepthContract} from './video-maxdepth-v2'

/** Reusable, protected instructional records. They grant no runtime capability. */
export const mediaRows:readonly MatrixSeedRow[]=[...imageCreationRows,...videoDepthRows,...videoMaxDepthRows,...audioCreationRows]
export const mediaParentAppend:Readonly<Record<string,readonly string[]>>={
 ...videoMaxDepthParentAppend,
 'design-2':[...imageCreationPlacement['design-2'],...videoDepthParentAppend['design-2'],...audioCreationPlacement['design-2']],
}
const avById=new Map([...imageCreationContracts,...audioCreationContracts].map(row=>[row[0],row] as const))
export function mediaContract(id:string){
 const image=avById.get(id)
 return image?{purpose:image[6],inputs:[...image[7]],outputs:[...image[8]],checks:[...image[9]]}:videoDepthContract(id)??videoMaxDepthContract(id)
}
