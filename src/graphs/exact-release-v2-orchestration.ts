import {branch as b,leaf as l,flow as f,rows} from './exact-release-v2-types'
const scheduler=f([
 ['handoff-scheduler','Dojo release orchestration','Coordinate verified required operations from exact publication plan.',['OwnerReleaseAuthorization','SelectedReleaseTarget'],['ReleaseExecutionPlan'],['No autonomous expansion beyond approved scope']],
 ['handoff-scheduler-closure','Resolve executable required closure','Distinguish required, conditional and unavailable operations.',['ReleaseGraphRevision','Approved intent'],['AdmittedReleaseClosure'],['Unknown operation blocks; conditional guard required']],
 ['handoff-scheduler-order','Build dependency execution order','Order atomic release work across existing qualified adapters.',['AdmittedReleaseClosure','Resource limits'],['Bounded release schedule'],['No push before approval or host before main proof']],
 ['handoff-scheduler-reserve','Bind operation reservation','Pin every irreversible/provider step to exact release key.',['Release schedule','Idempotency policy'],['OperationReservationSet'],['One-use write, timeout uncertain']],
 ['handoff-scheduler-atoms','Atomic dispatch operations','Dispatch eligible operations and collect actual receipts.',['Ready operation and inputs'],['OperationExecutionEvidence'],['No worker or green status fabricated']],
],[
 l('handoff-check-closure','Check required release closure','Evaluate actual operation bindings and typed inputs.',['ReleaseGraphRevision','Selected target'],['ClosureAdmissionVerdict'],['Planned/unqualified leaf blocks']),
 l('handoff-check-conditional','Evaluate conditional branch guard','Select normal, failure, uncertain, or rollback branch from actual evidence.',['Observed release state','Branch guard policy'],['ConditionalPathDecision'],['No speculative repair or rollback']),
 l('handoff-ready','Identify one ready release leaf','Check every required prerequisite receipt before ready.',['LeafId','PrerequisiteReceipts'],['ReadyLeafVerdict'],['No skipped required prerequisite']),
 l('handoff-reserve-operation','Reserve one provider mutation','Atomically reserve step identity for approved release.',['ReleaseKey','OperationId','InputDigest'],['OperationReservationReceipt'],['Existing/uncertain never dispatch']),
 l('handoff-dispatch','Dispatch admitted exact operation','Invoke only registered adapter under current scope.',['ReservationReceipt','Approved typed input'],['ActualOperationStart'],['No arbitrary provider commands']),
 l('handoff-observe','Observe actual result','Collect adapter result and independent readback.',['Actual operation execution ID'],['OperationOutcomeReceipt'],['No synthetic response']),
])
const evidence=f([
 ['handoff-receipts','Release receipts and note rollup','Persist exact observed steps, errors and source-safe notes.',['Operation outcomes','ReleaseKey'],['ReleaseProgressEvidence'],['No raw secret or hidden source']],
 ['handoff-receipts-scope','Bind receipt identity','Attach owner, project, source revision and leaf ID.',['Observed operation output'],['ScopedReceipt'],['Exact release key']],
 ['handoff-receipts-seal','Verify receipt provenance','Independently recompute expected input/output digest.',['ScopedReceipt','Verifier identity'],['VerifiedReceipt'],['Reject stale or forged']],
 ['handoff-receipts-rollup','Roll up actual child status','Summarize observed evidence and blocking leaves.',['Verified child receipts'],['ParentProgressSummary'],['No green without required evidence']],
 ['handoff-receipts-atoms','Atomic progress and durable notes','Record actual timing and result for every operation.',['Observed operation evidence'],['Durable progress record'],['Append only, protected owner history']],
],[
 l('handoff-note-bind','Bind note to actual operation','Associate note and diagnostic with exact leaf/execution ID.',['OperationReceipt','SanitizedNote'],['ScopedNoteReceipt'],['No attribution without actual event']),
 l('handoff-receipt-verify','Rehash operation receipt','Recompute canonical receipt digest and verify scope.',['OperationReceipt'],['ReceiptIntegrityVerdict'],['No forged digest']),
 l('handoff-status-rollup','Roll up one parent status','Summarize actual required child receipts at parent.',['Required child status receipts'],['ParentStatusReceipt'],['Warning/error/unknown remain truthful']),
 l('handoff-progress-time','Measure actual operation duration','Calculate elapsed time from observed start/end.',['Actual timestamps'],['ElapsedMeasurement'],['No estimated runtime portrayed as actual']),
 l('handoff-history-write','Persist scoped release history','Write owner-encrypted immutable receipt and compare readback.',['ReleaseProgressEvidence'],['HistoryCheckpointReceipt'],['No destructive compaction']),
])
const recovery=f([
 ['handoff-recovery','Interrupted run and resume safety','Restore existing release history without automatically rerunning.',['Owner release key','Stored step records'],['ResumeReview or terminal proof'],['Reservation is not dispatch permission']],
 ['handoff-recovery-reservations','Read exact step reservations','Read durable owner/project-scoped operation states.',['ReleaseKey'],['ReservationInventory'],['No cross-owner access']],
 ['handoff-recovery-reconcile','Reconcile unresolved provider writes','Read current provider state before authorizing continuation.',['Uncertain operation receipt'],['ReconciledOutcome'],['Do not infer failure from timeout']],
 ['handoff-recovery-review','Review permitted continuation','Select only current still-approved safe next operation.',['Reconciled status','Current authorization'],['ResumeAdmission'],['Changed pins require new review']],
 ['handoff-recovery-atoms','Atomic restart checks','Recover receipts and check exact state before any new operation.',['Durable checkpoint'],['ResumeEvidence'],['No auto replay']],
],[
 l('handoff-recover-record','Read exact encrypted checkpoint','Load owner-scoped release history by immutable key.',['OwnerScope','ReleaseKey'],['StoredReleaseCheckpoint'],['No other owner history']),
 l('handoff-recover-integrity','Verify checkpoint digest','Rehash stored receipt and scope.',['StoredReleaseCheckpoint'],['CheckpointIntegrityVerdict'],['Tampered/unknown fails']),
 l('handoff-recover-reconcile','Reconcile missing provider response','Read approved provider resource matching reservation.',['OperationReservation','Provider scope'],['ObservedProviderState'],['No duplicate mutation']),
 l('handoff-recover-pins','Recheck pinned current release identity','Compare current owner/source/graph/target to approved pins.',['CurrentReleasePins','StoredApproval'],['ResumeFreshnessVerdict'],['Stale approval blocked']),
 l('handoff-recover-report','Report actual next action','Expose confirmed completed, failed or uncertain state in plain language.',['Recovered checkpoint','Freshness verdict'],['ResumeReviewSummary'],['No claim of retry success']),
])
export const exactReleaseOrchestration=rows(b('handoff','Dojo release orchestration, receipts and recovery','Coordinate actual leaf-gated release, record progress, and recover interrupted steps without replay.',['Explicit approved release','Current qualified graph'],['Verified release execution history'],['No fake execution or undisclosed partial receipt'],[scheduler,evidence,recovery]))
