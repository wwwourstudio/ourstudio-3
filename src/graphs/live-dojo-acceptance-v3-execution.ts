import {branch as b,leaf as l,flow as f,rows} from './live-dojo-acceptance-v3-types'
const assign=f([
 ['execution-assign','Dojo assigns real Neo leaf','Dispatch actual specialized worker only for admitted atomic typed input.',['ReadyLeafPlan','Current owner/graph/source pins'],['NeoAssignmentReceipt'],['No Dot/manual source edit']],
 ['execution-assign-scope','Recheck current assignment authority','Verify worker assignment belongs to exact graph operation.',['CurrentProjectPin','ReadyLeaf'],['AssignmentAdmission'],['No other project or arbitrary command']],
 ['execution-assign-input','Freeze worker input digest','Bind typed operation and exact source before bytes.',['TypedRequest','SourceRangeProof'],['WorkerInputPin'],['No hidden code injection']],
 ['execution-assign-start','Observe actual worker lifecycle','Record actual worker identity, start and result.',['AssignedWorker','Execution events'],['ObservedWorkerTrace'],['Planned/queued not running']],
 ['execution-assign-atoms','Atomic Neo dispatch evidence','Check ready leaf, assignment and actual worker result.',['Execution event chain'],['WorkerExecutionEvidence'],['No synthetic worker receipts']],
],[
 l('execution-pin-closure','Pin exact ready graph identity','Bind selected ready operation to current required closure.',['GraphRevision','ReadyLeafId'],['ReadyGraphPin'],['No stale or unrelated branch'],['matrix-v5-dependency-ordering-v2-closure-scope']),
 l('execution-pin-worker-input','Hash worker input','Hash typed operation with exact source before identity.',['TypedInput','SourceRangeDigest'],['WorkerInputDigest'],['Same admitted input']),
 l('execution-dispatch-neo','Dispatch admitted Neo operation','Invoke actual registered specialized worker through Dojo.',['WorkerAssignment','CurrentScope'],['WorkerDispatchReceipt'],['Dojo only assigns exact eligible leaf']),
 l('execution-worker-observe','Observe actual Neo start','Capture actual execution start event and worker ID.',['WorkerStartEvent','AssignmentId'],['WorkerStartReceipt'],['No fabricated running state'],['matrix-v5-exact-release-v2-candidate-worker-start']),
 l('execution-worker-finish','Observe actual worker terminal outcome','Record actual returned output, failure or cancellation.',['WorkerResultEvent'],['WorkerTerminalReceipt'],['Result and elapsed actual']),
])
const verify=f([
 ['execution-verify','Independent output and source verification','Verify Neo output against original typed contract and source.',['Actual worker output','Independent verifier pin'],['VerifiedCandidateChild'],['Worker output is not self-verifying']],
 ['execution-verify-provenance','Bind output worker lineage','Match assigned input, actual worker event and output digest.',['AssignmentReceipt','WorkerTerminalReceipt'],['WorkerLineageProof'],['No duplicate/replayed worker']],
 ['execution-verify-candidate','Read exact original and after bytes','Compare actual affected range/new module and unrelated source.',['CandidateArtifact','Pinned original source'],['CandidateByteProof'],['No unapproved changes']],
 ['execution-verify-typed','Run independent typed verifier','Validate AST/node/token or synthesized module output.',['Registered verifier','Candidate bytes'],['TypedOutputVerdict'],['Unsupported operation explicit blocker']],
 ['execution-verify-atoms','Atomic verification checks','Recompute exact scope, candidate digest and output proof.',['Verifier evidence'],['IndependentVerificationReceipt'],['No fake green']],
],[
 l('execution-lineage-match','Match worker assignment and result','Verify same worker execution/input/leaf ID.',['AssignmentReceipt','WorkerTerminalReceipt'],['WorkerLineageVerdict'],['Actual related worker only']),
 l('execution-original-blob','Verify original Git blob','Recompute original file blob from exact source.',['Pinned source bytes','ExpectedBlob'],['OriginalBlobProof'],['Exact original'],['matrix-v5-candidate-verification-v2-ast-blob']),
 l('execution-resolve-range','Resolve exact native source range','Independently locate original AST/range bound to candidate.',['Native source graph','SourceLeafId'],['SourceRangeProof'],['No guessed range'],['matrix-v5-candidate-verification-v2-ast-range']),
 l('execution-token-delta','Verify approved typed source delta','Check actual AST/token change matches bounded typed goal.',['TypedIntent','Before/after AST'],['TypedDeltaVerdict'],['Only requested changes'],['matrix-v5-typed-ast-v2-05-01-01-01-01-01-01']),
 l('execution-symbol-binding','Verify symbol binding preservation','Check existing symbol binding is preserved by change.',['Before/after source semantic data'],['SymbolBindingVerdict'],['No unrelated symbol mutation'],['matrix-v5-typed-ast-v2-03-01-01-01-01-01-01']),
 l('execution-verify-independent','Run independent output verifier','Check actual result against registered deterministic verifier.',['Worker output','Typed contract'],['IndependentVerdict'],['Actual verifier result'],['matrix-v5-506']),
])
const rollup=f([
 ['execution-assembly','Assemble verified source candidate','Combine only independently verified atomic child outputs.',['VerifiedChildReceipts','Original source pin'],['ExactCandidateManifest'],['No overlaps or unsupported mixed path']],
 ['execution-assembly-deltas','Reconcile changed files','Verify every affected file range and created path.',['Change records','Original manifest'],['DisjointChangeSet'],['No mutation outside scope']],
 ['execution-assembly-digest','Seal exact candidate identity','Compute complete candidate digest and source tree pin.',['Exact assembled bytes'],['CandidateIdentityPin'],['No source publication']],
 ['execution-assembly-history','Persist recoverable evidence','Save owner-encrypted verified child and candidate receipt.',['Exact candidate proof'],['EncryptedCandidateCheckpoint'],['No source secrets in chat summary']],
 ['execution-assembly-atoms','Atomic assembly proof','Check disjoint ranges, exact manifest and durable evidence.',['Candidate assembly data'],['CandidateReceipt'],['No fake worker in rollup']],
],[
 l('execution-disjoint','Check disjoint source ranges','Check affected source edit intervals for overlap.',['CandidateEditSet'],['DisjointVerdict'],['No duplicate/overlap'],['matrix-v5-exact-release-v2-candidate-disjoint']),
 l('execution-new-path','Check new source path collision','Verify absent module path against pinned inventory.',['NewModulePath','BaseManifest'],['PathAbsentVerdict'],['No overwrite'],['matrix-v5-exact-release-v2-candidate-module-absent']),
 l('execution-candidate-hash','Seal exact candidate manifest digest','Hash ordered resulting file identities and source pin.',['CandidateManifest'],['CandidateDigest'],['Exact deterministic identity'],['matrix-v5-exact-release-v2-candidate-manifest-hash']),
 l('execution-archive-key','Verify encrypted history owner address','Check owner namespace and selected candidate digest.',['OwnerScope','CandidateDigest'],['ArchiveScopeProof'],['Other owner denied'],['matrix-v5-candidate-history-v2-01-01-01-01-01-01-04']),
 l('execution-receipt-readback','Verify candidate receipt readback','Recompute actual encrypted archive receipt after save.',['StoredCandidateReceipt'],['CandidateArchiveReadback'],['Same exact digest'],['matrix-v5-candidate-history-v2-02-01-01-01-01-01-01']),
])
export const liveDojoExecution=rows(b('execution','Actual Neo execution and independent candidate proof','Assign actual bounded Neo leaf, verify independently and assemble exact unpublished candidate.',['Admitted typed plan','Worker operation contract'],['Verified exact candidate or blocker'],['No manual/external coding substitution or fake receipt'],[assign,verify,rollup]))
