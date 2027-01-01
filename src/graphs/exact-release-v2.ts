import {refineExactReleaseContracts} from './exact-release-v2-refinements'
import type {PlannedMatrixContract} from './autonomous-planner-types'
import {EXACT_RELEASE_V2_ROOT,releaseId} from './exact-release-v2-types'
import {exactReleaseIdentity} from './exact-release-v2-admission'
import {exactReleaseCandidate} from './exact-release-v2-candidate'
import {exactReleaseApproval} from './exact-release-v2-approval'
import {exactReleaseRepository} from './exact-release-v2-repository'
import {exactReleaseHosting} from './exact-release-v2-hosting'
import {exactReleaseLive} from './exact-release-v2-live'
import {exactReleaseRecovery} from './exact-release-v2-recovery'
import {exactReleaseOrchestration} from './exact-release-v2-orchestration'
import {exactReleaseSubsites} from './exact-release-v2-subsites'
export {EXACT_RELEASE_V2_ROOT}
const root:PlannedMatrixContract=[EXACT_RELEASE_V2_ROOT,'Exact candidate to verified live release (Axiom)','protected',['identity','candidate','approval','handoff','repository','hosting','live','recovery','subsites'].map(releaseId),null,[],'Complete planned dependency map for exact qualified candidate, distinct owner approval, nonforce Git promotion, separately authorized hosting, independent live evidence, and conditional recovery. No runtime qualification inferred.',['Current owner/project scope','Exact candidate and actual worker/compiler/benchmark/preview receipts','Separate release approval','Qualified release adapters'],['Durable exact release proof or explicit blocked/uncertain state'],['Every required worker, source, provider and live result independently verified; planned nodes never imply execution; conditional repair/rollback/subsite routes require separate qualified dispatch guard; no publication by graph authoring']]
export const exactReleaseV2Contracts:readonly PlannedMatrixContract[]=refineExactReleaseContracts([root,...exactReleaseIdentity,...exactReleaseCandidate,...exactReleaseApproval,...exactReleaseOrchestration,...exactReleaseRepository,...exactReleaseHosting,...exactReleaseLive,...exactReleaseRecovery,...exactReleaseSubsites])
