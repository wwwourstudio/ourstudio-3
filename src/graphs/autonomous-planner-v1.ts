import type {MatrixSeedRow} from './matrix-seed-types'
import {autonomousPlannerIntake} from './autonomous-planner-v1-intake-and-site-plan'
import {autonomousPlannerCapabilities} from './autonomous-planner-v1-capabilities-and-placement'
import {autonomousPlannerMutation} from './autonomous-planner-v1-decomposition-and-mutation'
import {autonomousPlannerExecution} from './autonomous-planner-v1-execution-and-qualification'
import {autonomousPlannerPublish} from './autonomous-planner-v1-publish-boundary'
export const AUTONOMOUS_PLANNER_ROOT = 'matrix-v5-10000'
const autonomousPlannerContracts = [...autonomousPlannerIntake,...autonomousPlannerCapabilities,...autonomousPlannerMutation,...autonomousPlannerExecution,...autonomousPlannerPublish] as const
export const autonomousPlannerRows:readonly MatrixSeedRow[]=autonomousPlannerContracts.map(r=>[r[0],r[1],r[2],r[3],r[4],r[5]])
const byId=new Map(autonomousPlannerContracts.map(r=>[r[0],r] as const))
/** Each projection gets a private copy; canonical definitions are immutable data. */
export function canonicalMatrixContract(id:string){
 const r=byId.get(id);return r?{purpose:r[6],inputs:[...r[7]],outputs:[...r[8]],checks:[...r[9]]}:undefined
}
