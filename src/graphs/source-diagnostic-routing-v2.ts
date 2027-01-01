import type {PlannedMatrixContract} from './autonomous-planner-types'
import {sourceDiagnosticRoutingV2Part1} from './source-diagnostic-routing-v2-part-1'
import {sourceDiagnosticRoutingV2Part2} from './source-diagnostic-routing-v2-part-2'
import {sourceDiagnosticRoutingV2Part3} from './source-diagnostic-routing-v2-part-3'
import {sourceDiagnosticRoutingV2Part4} from './source-diagnostic-routing-v2-part-4'
import {sourceDiagnosticRoutingV2Part5} from './source-diagnostic-routing-v2-part-5'
import {sourceDiagnosticRoutingV2Part6} from './source-diagnostic-routing-v2-part-6'
import {sourceDiagnosticRoutingV2Part7} from './source-diagnostic-routing-v2-part-7'
import {sourceDiagnosticRoutingV2Part8} from './source-diagnostic-routing-v2-part-8'

/** Planned contracts only; exact artifact qualification remains separate. */
export const sourceDiagnosticRoutingV2Contracts:readonly PlannedMatrixContract[]=[
  ["matrix-v5-source-diagnostic-routing-v2","Source lookup and exact candidate diagnostic routing (Axiom)","protected",["matrix-v5-source-diagnostic-routing-v2-01","matrix-v5-source-diagnostic-routing-v2-02","matrix-v5-source-diagnostic-routing-v2-03","matrix-v5-source-diagnostic-routing-v2-04","matrix-v5-source-diagnostic-routing-v2-05","matrix-v5-source-diagnostic-routing-v2-06","matrix-v5-source-diagnostic-routing-v2-07","matrix-v5-source-diagnostic-routing-v2-08"],null,[],"Inspect the exact authorized source bytes implicated by a real compiler diagnostic, with complete pinned inventory and truthful historical/current identity; planned only.",["Authorized owner/session and repository","Git main revision/tree/blob or exact historical compiler receipt","Actual diagnostic path,line,column,code and candidate digest"],["Verified exact inspector artifact/location or named unavailable state"],["No truncation, duplicate ambiguity, unauthorized data, or source substitution","No execution, compile or publication implied"]],
  ...sourceDiagnosticRoutingV2Part1,
  ...sourceDiagnosticRoutingV2Part2,
  ...sourceDiagnosticRoutingV2Part3,
  ...sourceDiagnosticRoutingV2Part4,
  ...sourceDiagnosticRoutingV2Part5,
  ...sourceDiagnosticRoutingV2Part6,
  ...sourceDiagnosticRoutingV2Part7,
  ...sourceDiagnosticRoutingV2Part8,
]
