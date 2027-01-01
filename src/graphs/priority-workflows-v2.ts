import {liveDojoAcceptanceV3Contracts} from './live-dojo-acceptance-v3'
import {codePrimitiveQualificationV3Contracts} from './code-primitive-qualification-v3'
import {semanticTargetV2Contracts,typedAstV2Contracts} from './semantic-ast-v2'
import {dependencyOrderingV2Contracts,candidateVerificationV2Contracts} from './order-verification-v2'
import {publishAuthorityV2Contracts,releaseRecoveryV2Contracts} from './authority-recovery-v2'
import {sourceDiagnosticRoutingV2Contracts} from './source-diagnostic-routing-v2'
import {dojoAutonomousV2RefinementContracts} from './dojo-autonomous-v2-refinement'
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
  'matrix-v5-semantic-target-v2',
  'matrix-v5-typed-ast-v2',
  'matrix-v5-dependency-ordering-v2',
  'matrix-v5-candidate-verification-v2',
  'matrix-v5-publish-authority-v2',
  'matrix-v5-release-recovery-v2',
  'matrix-v5-source-diagnostic-routing-v2',
  'matrix-v5-live-dojo-acceptance-v3',
  'matrix-v5-code-primitive-qualification-v3',
] as const
const contracts=[...dojoAutonomousV2Contracts,...exactReleaseV2Contracts,...candidateHistoryV2Contracts,...lazySourceInventoryV2Contracts,...modularSourceV2Contracts,...semanticTargetV2Contracts,...typedAstV2Contracts,...dependencyOrderingV2Contracts,...candidateVerificationV2Contracts,...publishAuthorityV2Contracts,...releaseRecoveryV2Contracts,...sourceDiagnosticRoutingV2Contracts,...dojoAutonomousV2RefinementContracts,...liveDojoAcceptanceV3Contracts,...codePrimitiveQualificationV3Contracts]
export const priorityWorkflowRows:readonly MatrixSeedRow[]=contracts.map(r=>[r[0],r[1],r[2],r[3],r[4],r[5]])
const byId=new Map(contracts.map(r=>[r[0],r] as const))
export function priorityWorkflowContract(id:string){
  const r=byId.get(id)
  return r?{purpose:r[6],inputs:[...r[7]],outputs:[...r[8]],checks:[...r[9]]}:undefined
}
