import type {MatrixSeedRow} from './matrix-seed-types'
import {dojoAutonomousV2Contracts} from './dojo-autonomous-v2'
import {exactReleaseV2Contracts} from './exact-release-v2'
import {candidateHistoryV2Contracts,lazySourceInventoryV2Contracts,modularSourceV2Contracts} from './operational-foundation-v2'

/** Ordered additive Axiom workflow contracts; nothing here grants runtime, repository or publish authority. */
export const PRIORITY_WORKFLOW_ROOTS=[
  'matrix-v5-dojo-autonomous-v2',
  'matrix-v5-exact-release-v2',
  'matrix-v5-candidate-history-v2',
  'matrix-v5-lazy-source-inventory-v2',
  'matrix-v5-modular-source-v2',
] as const
const contracts=[...dojoAutonomousV2Contracts,...exactReleaseV2Contracts,...candidateHistoryV2Contracts,...lazySourceInventoryV2Contracts,...modularSourceV2Contracts]
export const priorityWorkflowRows:readonly MatrixSeedRow[]=contracts.map(r=>[r[0],r[1],r[2],r[3],r[4],r[5]])
const byId=new Map(contracts.map(r=>[r[0],r] as const))
export function priorityWorkflowContract(id:string){
  const r=byId.get(id)
  return r?{purpose:r[6],inputs:[...r[7]],outputs:[...r[8]],checks:[...r[9]]}:undefined
}
