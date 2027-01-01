import {branch as b,leaf as l,flow as f,rows} from './live-dojo-acceptance-v3-types'
const scopes=f([
 ['negative-scope','Negative authorization and scope cases','Independently prove invalid scope cannot execute, compile or publish.',['Frozen negative scenario policy'],['NegativeScopeTestEvidence'],['No live unauthorized mutation']],
 ['negative-scope-fixture','Prepare isolated negative scenario','Use synthetic unauthorized identity or revoked local grant safely.',['Negative scenario case'],['IsolationTestPin'],['No real customer or attack']],
 ['negative-scope-invoke','Invoke bounded denied route','Attempt exact invalid scope at qualified admission layer.',['InvalidScopeInput'],['ObservedDenial'],['No dispatch or state write']],
 ['negative-scope-inspect','Inspect actual side effects','Check worker, archive, provider and publication counters.',['Observed denied route','Operation events'],['NoEffectProof'],['Denial text alone insufficient']],
 ['negative-scope-atoms','Atomic scope negative assertions','Check each distinct forbidden condition and zero effects.',['NegativeRunEvidence'],['ScopeNegativeVerdict'],['Real observed deny']],
],[
 l('negative-other-owner','Test wrong-owner denial','Submit synthetic unrelated owner scope to protected admission.',['SyntheticOtherOwner','ProtectedOperation'],['WrongOwnerDenialReceipt'],['No worker/source read/write']),
 l('negative-other-project','Test cross-project target denial','Select unauthorized project or repository in isolated fixture.',['AuthorizedOwner','ForeignProjectId'],['CrossProjectDenial'],['No foreign provider call']),
 l('negative-revoked-session','Test revoked session denial','Inject simulated revoked/expired authorized session.',['Synthetic session state'],['RevocationDenial'],['No operation after revocation']),
 l('negative-stale-graph','Test stale graph pin denial','Change exact graph revision after review in isolated fixture.',['ReviewedGraphPin','ChangedGraphPin'],['StaleGraphDenial'],['No worker or compiler dispatch']),
 l('negative-stale-source','Test stale source tree denial','Simulate changed canonical source tree after review.',['ReviewedSourceTree','NewSourceTree'],['StaleSourceDenial'],['No stale candidate approval']),
 l('negative-forged-receipt','Test forged receipt rejection','Alter independent worker/compiler receipt in test fixture.',['Valid TestReceipt','TamperedDigest'],['ForgedReceiptDenial'],['No false verify/compile']),
])
const failures=f([
 ['negative-failure','Negative failure and uncertainty paths','Verify real blocked gate does not become false success or automatic retry.',['Frozen failure cases','Current supported operations'],['NegativeFailureEvidence'],['No destructive production testing']],
 ['negative-failure-prepare','Select bounded failure case','Inject controlled invalid typed input, compiler diagnostic, benchmark failure or unsupported adapter.',['NegativeCaseSpec'],['FailureScenarioPin'],['Only isolated fixture or read-only observation']],
 ['negative-failure-observe','Observe failed exact gate','Record actual rejected operation, diagnostic or unavailable route.',['FailureInvocation'],['ObservedFailureReceipt'],['No synthetic success']],
 ['negative-failure-reconcile','Check source/provider state and reservation','Verify no unauthorized side effect or duplicate dispatch.',['ObservedFailureReceipt','Expected prior state'],['FailureNoEffectProof'],['Unknown provider outcome reconciled']],
 ['negative-failure-atoms','Atomic negative assertions','Check each gate blocker and truthful report.',['FailureObservationSet'],['FailureAcceptanceVerdict'],['All forbidden effects absent']],
],[
 l('negative-invalid-input','Test invalid typed input rejection','Send bounded invalid operation schema in isolated fixture.',['InvalidTypedInput'],['InputDenialReceipt'],['No Neo assignment']),
 l('negative-unqualified-leaf','Test unqualified leaf rejection','Select planned unavailable operation in isolated fixture.',['PlannedLeafId'],['UnqualifiedLeafDenial'],['No invented execution']),
 l('negative-compile-failure','Test actual compiler rejection','Compile isolated deliberately invalid candidate and capture diagnostic.',['InvalidTestCandidate'],['CompilerFailureReceipt'],['No publish action enabled']),
 l('negative-preview-unavailable','Test unsupported renderer outcome','Select unsupported candidate type in isolation.',['UnsupportedCandidateKind'],['PreviewUnavailableReceipt'],['No fake visual result']),
 l('negative-unapproved-publish','Test lack of explicit publish approval','Attempt isolated release admission without owner approval.',['CompiledCandidate','NoApproval'],['PublishDenialReceipt'],['No provider write']),
 l('negative-uncertain-replay','Test interrupted one-use reservation','Restore simulated uncertain prior reservation and attempt duplicate confirmation.',['UncertainReservation'],['ReplayDenialReceipt'],['No rerun'],['matrix-v5-exact-release-v2-handoff-recover-record']),
 l('negative-state-reconcile','Check actual provider failure state','Read current scoped provider record after uncertain result.',['Uncertain provider response','Scoped target'],['ProviderReconciliationReceipt'],['No blind retry'],['matrix-v5-exact-release-v2-recovery-read-host']),
])
export const liveDojoNegative=rows(b('negative','Negative scope, failure and uncertainty acceptance','Prove denied scope, stale/corrupt evidence, blocked compiler/preview and missing publish authority do not mutate production.',['Frozen negative cases','Actual admission operations'],['Observed negative test evidence'],['Negative tests are separate from successful unseen live run, no real unauthorized activity'],[scopes,failures]))
