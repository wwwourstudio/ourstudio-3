import {branch as b,leaf as l,flow as f,rows} from './live-dojo-acceptance-v3-types'
const lineage=f([
 ['accept-lineage','Complete instruction-to-live lineage','Reconcile exact request, Dojo plan, Neo output, compiler, preview, approval and live proof.',['Observed stage receipts'],['EndToEndLineage'],['No stage omitted or substituted']],
 ['accept-lineage-identity','Bind one acceptance run identity','Select exact owner/project/run/source/graph pins.',['OriginalRequestPin','RunId','ScopePins'],['AcceptanceRunPin'],['No cross-run evidence stitching']],
 ['accept-lineage-chain','Reconcile actual receipt transitions','Match prior output digest and next stage input at every step.',['Observed stage outputs/inputs'],['DigestChainProof'],['No same-name or timestamp-only association']],
 ['accept-lineage-completeness','Check required receipt coverage','Confirm all applicable required stages have actual independent evidence.',['Frozen acceptance gates','StageReceiptSet'],['AcceptanceCoverage'],['Unavailable or missing stage explicit blocker']],
 ['accept-lineage-atoms','Atomic lineage assertions','Check exact request, workers, source, preview, release and live result.',['Stage chain'],['AcceptanceLineageVerdict'],['No fabricated or spliced proof']],
],[
 l('accept-request-plan-match','Match original request to observed plan','Compare original instruction digest with actual planner recorded input.',['OriginalRequestDigest','PlannerInputDigest'],['RequestPlanLink'],['Exact same request']),
 l('accept-plan-worker-match','Match admitted plan to actual Neo worker','Compare typed operation/input assignment to observed worker receipt.',['AdmittedPlan','WorkerReceipt'],['PlanWorkerLink'],['Actual worker bound']),
 l('accept-worker-candidate-match','Match worker output to candidate','Compare independently verified worker output digest with assembled candidate.',['VerifiedWorkerReceipt','CandidateManifest'],['WorkerCandidateLink'],['No manual source substitution']),
 l('accept-compile-preview-match','Match compiled candidate to preview','Compare exact source candidate digest and compiler output to observed preview proof.',['CompileReceipt','PreviewReceipt'],['CompilePreviewLink'],['Same candidate not baseline or synthetic']),
 l('accept-approval-provider-match','Match approval to actual provider result','Compare exact reviewed candidate/target with provider main and host receipt.',['ApprovalReceipt','ProviderReadback'],['ApprovalProviderLink'],['Same owner release key']),
 l('accept-provider-live-match','Match provider release to live evidence','Compare exact provider artifact and observed HTTPS parity/behavior.',['HostReleaseReceipt','LiveProof'],['ProviderLiveLink'],['Same actual live release']),
])
const metrics=f([
 ['accept-metrics','Acceptance measurement and truthful status','Evaluate frozen unseen case without overstating generalized capability.',['Original test class','Observed lineage and negative gates'],['RunAcceptanceResult'],['One successful case is not general solving']],
 ['accept-metrics-oracle','Compare exact observed result against frozen oracle','Evaluate required requested behavior independently.',['OracleDigest','Observed actual outcomes'],['ObservedBehaviorVerdict'],['No adjusted baseline after run']],
 ['accept-metrics-timing','Measure actual runtime events','Record Dojo planning, Neo execution, verification, compile, preview and release timing from observed timestamps.',['Actual stage events'],['MeasuredRunTiming'],['No guessed elapsed time']],
 ['accept-metrics-report','Produce scoped acceptance result','Summarize passed/blocked stages and evaluation class.',['GateVerdicts','RunClass','TimingEvidence'],['AcceptanceStatusRecord'],['Known/manual/staging distinct from unseen live proof']],
 ['accept-metrics-atoms','Atomic acceptance assessment','Check actual evidence, thresholds and final status separately.',['Observed evidence bundle'],['AssessmentReceipt'],['No green without required proof']],
],[
 l('accept-oracle-recheck','Recheck frozen oracle identity','Verify expected criteria digest did not change after run.',['OracleDigest','EvaluatorPolicy'],['OracleFreshnessVerdict'],['No post hoc pass']),
 l('accept-observed-time','Measure actual stage elapsed time','Compute one stage duration from observed start/end events.',['ObservedStart','ObservedEnd'],['StageElapsedMs'],['No fabricated timestamp'],['matrix-v5-exact-release-v2-handoff-progress-time']),
 l('accept-classify-run','Assign truthful evaluation class','Classify observed execution as known, withheld unseen, manual-assisted or blocked.',['BenchmarkClassReceipt','InterventionTrace'],['EvaluationClassVerdict'],['Manual/external substitutions never unseen success']),
 l('accept-gate-result','Evaluate completed required acceptance gates','Compare expected mandatory stages to verified actual receipt states.',['RequiredGateSet','VerifiedGateReceipts'],['EndToEndAcceptanceVerdict'],['Missing, unsupported, unknown blocks']),
 l('accept-limits','Record exact capability limits','Report unsupported operation types, preview or release adapters.',['ObservedRunCoverage','BlockedStages'],['CapabilityCoverageRecord'],['No general autonomy claim']),
])
const persistence=f([
 ['accept-history','Durable owner-scoped acceptance proof','Retain immutable observed run evidence without duplicating secrets or raw source.',['RunIdentity','Observed stage receipt identities'],['AcceptanceHistoryRecord'],['No raw credentials or other owner data']],
 ['accept-history-scope','Resolve correct encrypted owner archive','Bind history records to exact current owner/project.',['AuthenticatedOwnerScope','RunId'],['AcceptanceArchiveAddress'],['No cross-owner access']],
 ['accept-history-seal','Seal actual acceptance receipt','Hash canonical acceptance evidence chain and final result.',['AcceptanceResult','ReceiptIds'],['AcceptanceReceiptDigest'],['No inferred stage proof']],
 ['accept-history-recover','Restore evidence without replay','Read previously confirmed receipt, independently verify scope and digest.',['EncryptedAcceptanceReceipt','CurrentScopePins'],['RecoveredAcceptanceHistory'],['Stale history not current and no automatic rerun']],
 ['accept-history-atoms','Atomic persistence and recovery checks','Verify stored identity, immutable result and plain-language report.',['Stored acceptance evidence'],['DurableAcceptanceProof'],['No false status on reload']],
],[
 l('accept-owner-archive','Check owner-scoped archive key','Verify current owner namespace for exact acceptance run.',['OwnerScope','RunId'],['ArchiveScopeVerdict'],['Other owner refused'],['matrix-v5-candidate-history-v2-01-01-01-01-01-01-01']),
 l('accept-receipt-hash','Hash final acceptance receipt','Compute canonical digest of actual observed acceptance proof.',['AcceptanceEvidenceBundle'],['AcceptanceReceiptDigest'],['No token/source disclosure']),
 l('accept-store-proof','Persist exact acceptance evidence','Store owner-encrypted immutable receipt and verify readback.',['AcceptanceReceiptDigest','Evidence references'],['AcceptanceHistoryCheckpoint'],['No overwriting prior result']),
 l('accept-reload-proof','Restore exact evidence without dispatch','Read and validate saved acceptance receipt under current owner scope.',['StoredReceipt','Current scope'],['RestoredReceipt or stale blocker'],['No worker/compiler/provider rerun']),
 l('accept-report-simple','Report observed outcome and next step','Render concise natural status with expandable evidence and true unmet next action.',['AcceptanceStatusRecord','Missing/failed gates'],['OwnerAcceptanceSummary'],['Distinguish planned/fixture/actual live and blocked']),
])
export const liveDojoObservability=rows(b('observability','Complete acceptance lineage, metrics and recovery','Verify instruction-to-live exact receipt chain, actual timing, durable evidence and truthful status.',['All observed run receipts','Frozen acceptance coverage'],['AcceptanceProof or blocked result'],['No generalized claim from one run; no fabricated data, no automatic rerun'],[lineage,metrics,persistence]))
