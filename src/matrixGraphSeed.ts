/** Versioned Matrix architecture seed. Planned records are not proof of runtime implementation. */
import type {MatrixSeedRow} from './graphs/matrix-seed-types'
import {axiomFoundationRows} from './graphs/axiom-foundation'
import {capabilityAuthoringRows} from './graphs/capability-authoring'
import {applicationBuilderRows} from './graphs/application-builder'
import {creativePrimitiveRows} from './graphs/creative-primitives'
import {creativeMediaRows} from './graphs/creative-media'
import {worldAndIntegrationRows} from './graphs/worlds-and-integrations'
import {editorInterfaceRows} from './graphs/editor-interface'
import {accountAndSharedServiceRows} from './graphs/accounts-and-shared-services'
import {rulesAndEnforcementRows} from './graphs/rules-and-enforcement'
import {infrastructureAndVersionRows} from './graphs/infrastructure-and-versions'
import {adminAccessExperienceCapabilityRows} from './graphs/admin-access-experience-capabilities'
import {adminDataAxiomOperationRows} from './graphs/admin-data-axiom-operations'
import {matrixRequestGraphRoutingRows} from './graphs/matrix-request-and-graph-routing'
import {matrixOrchestrationPolicyRows} from './graphs/matrix-orchestration-and-policy'
import {dojoPlanningRows} from './graphs/dojo-planning-intelligence'
import {neoExecutionRows} from './graphs/neo-execution-engine'
import {sourceIngestionAssemblyRows} from './graphs/source-ingestion-and-assembly'
import {branchCompilePublishRows} from './graphs/branch-compile-and-publish'
import {sourceInventoryCoverageRows} from './graphs/source-inventory-coverage'
import {mutationWorkEnvelopeRows} from './graphs/mutation-and-work-envelope'
import {graphPresentationRows} from './graphs/graph-presentation'
import {siteFeaturePlatformReleaseRows} from './graphs/site-feature-platform-and-release'

import {autonomousPlannerRows} from './graphs/autonomous-planner-v1'
import {extensionRows,extensionParentAppend} from './graphs/canonical-extensions'

export type {MatrixSeedRow} from './graphs/matrix-seed-types'

/** Ordered canonical composition; the module boundaries do not change graph identity. */
const seedRows: readonly MatrixSeedRow[] = [
  ...axiomFoundationRows,
  ...capabilityAuthoringRows,
  ...applicationBuilderRows,
  ...creativePrimitiveRows,
  ...creativeMediaRows,
  ...worldAndIntegrationRows,
  ...editorInterfaceRows,
  ...accountAndSharedServiceRows,
  ...rulesAndEnforcementRows,
  ...infrastructureAndVersionRows,
  ...adminAccessExperienceCapabilityRows,
  ...adminDataAxiomOperationRows,
  ...matrixRequestGraphRoutingRows,
  ...matrixOrchestrationPolicyRows,
  ...dojoPlanningRows,
  ...neoExecutionRows,
  ...sourceIngestionAssemblyRows,
  ...branchCompilePublishRows,
  ...sourceInventoryCoverageRows,
  ...mutationWorkEnvelopeRows,
  ...graphPresentationRows,
  ...siteFeaturePlatformReleaseRows,
  ...autonomousPlannerRows,
  ...extensionRows,
]
export const MATRIX_SEED: readonly MatrixSeedRow[] = seedRows.map((row:MatrixSeedRow):MatrixSeedRow=>{
  const extra=extensionParentAppend[row[0]]
  return extra?[row[0],row[1],row[2],[...row[3],...extra],row[4],row[5]]:row
})
