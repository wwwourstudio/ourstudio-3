import type {PlannedMatrixContract} from './autonomous-planner-types'
import {LIVE_DOJO_ACCEPTANCE_V3_ROOT,acceptanceId} from './live-dojo-acceptance-v3-types'
import {liveDojoIntake} from './live-dojo-acceptance-v3-intake'
import {liveDojoPlanning} from './live-dojo-acceptance-v3-planning'
import {liveDojoExecution} from './live-dojo-acceptance-v3-execution'
import {liveDojoQualification} from './live-dojo-acceptance-v3-qualification'
import {liveDojoRelease} from './live-dojo-acceptance-v3-release'
import {liveDojoNegative} from './live-dojo-acceptance-v3-negative'
import {liveDojoObservability} from './live-dojo-acceptance-v3-observability'
export {LIVE_DOJO_ACCEPTANCE_V3_ROOT}
const root:PlannedMatrixContract=[LIVE_DOJO_ACCEPTANCE_V3_ROOT,'Ordinary request to verified live Dojo/Neo acceptance (Axiom)','protected',['intake','planning','execution','qualification','release','negative','observability'].map(acceptanceId),null,[],'Planned end-to-end acceptance from a genuinely unseen original ordinary request to actual Axiom-only Dojo typed semantic planning, real Neo execution, independent exact compile and candidate preview, separate approved publish and independent actual live proof. Known/fixture, withheld unseen, manual-assisted and blocked runs are distinct; no execution or live success inferred by graph creation.',['Original ordinary owner request','Current authorized project and source graph','Frozen independent acceptance criteria','Qualified Dojo/Neo/compile/preview/release adapters','Explicit separate owner publish approval'],['Evidence-backed completed live acceptance proof or precise blocked/partial outcome'],['Every required step actual independent evidence; no external coding model, manual handoff or unqualified adapter masquerading as autonomy; no actual publish from graph authoring; negative test paths isolated and conditional']]
export const liveDojoAcceptanceV3Contracts:readonly PlannedMatrixContract[]=[root,...liveDojoIntake,...liveDojoPlanning,...liveDojoExecution,...liveDojoQualification,...liveDojoRelease,...liveDojoNegative,...liveDojoObservability]
