import {branch as b,leaf as l,flow as f,rows} from './live-dojo-acceptance-v3-types'
const compile=f([
 ['qualify-compile','Actual exact candidate compilation','Compile the same independently verified candidate on approved runtime.',['CandidateManifestDigest','Compiler policy'],['ExactCompileReceipt'],['No build or diagnostics fabricated']],
 ['qualify-compile-admit','Admit exact current candidate','Verify owner, graph/source revision and compiler availability.',['CandidateReceipt','CurrentScopePins'],['CompilerAdmission'],['Stale or unqualified blocks']],
 ['qualify-compile-sandbox','Prepare isolated compiler input','Stage exact tracked source and reviewed changes.',['CandidateManifest','Pinned compiler'],['ConfinedCandidateTree'],['No main/production changes']],
 ['qualify-compile-observe','Observe actual compile process','Invoke qualified compiler and capture real exit and diagnostics.',['ConfinedCandidateTree','CompilerRecipe'],['ObservedCompileResult'],['Timeout/unknown not clean']],
 ['qualify-compile-atoms','Atomic compiler qualification checks','Re-read observed result, candidate identity and diagnostics.',['ObservedCompileResult'],['CompilerGateVerdict'],['All required checks evidence-backed']],
],[
 l('qualify-source-current','Recheck exact current source tree','Compare current remote source revision/tree to reviewed candidate.',['SourceRevisionPin','CurrentSourceRead'],['CurrentSourceVerdict'],['No stale candidate']),
 l('qualify-compiler-pin','Verify pinned compiler toolchain','Read source lock/installed compiler version identity.',['LockfileDigest','CompilerVersion'],['CompilerPinProof'],['Exact version'],['matrix-v5-exact-release-v2-candidate-lockfile']),
 l('qualify-actual-compile','Run actual confined compile','Invoke approved noEmit/build on exact candidate in disposable workspace.',['CandidateTree','QualifiedCompiler'],['ActualCompileExit'],['No outside network or source write'],['matrix-v5-exact-release-v2-candidate-noemit']),
 l('qualify-diagnostic-parse','Parse actual compiler diagnostics','Decode observed exit and bounded diagnostic output.',['ActualCompileExit','Output streams'],['CompilerDiagnosticReceipt'],['No invented zero diagnostics']),
 l('qualify-compiler-bind','Bind exact compiler output digest','Hash actual observed compiler output and candidate identity.',['CompilerOutput','CandidateDigest'],['ExactCompileReceiptDigest'],['No unrelated compiler result']),
])
const preview=f([
 ['qualify-preview','Actual candidate preview proof','Show exact candidate change in supported isolated current preview.',['CleanCompileReceipt','CandidateDigest'],['CandidatePreviewEvidence or unavailable'],['No projected fake edit or public deployment']],
 ['qualify-preview-support','Qualify exact renderer scope','Resolve candidate type and actual available preview capability.',['CandidateKind','RendererRegistry'],['RendererScopePin'],['Unsupported preview blocks acceptance claim']],
 ['qualify-preview-render','Render exact candidate in isolated runtime','Execute only qualified preview method on exact staged source.',['ExactCandidateTree','RendererScopePin'],['ObservedCandidateArtifact'],['No arbitrary execution or production writes']],
 ['qualify-preview-compare','Compare actual candidate with unchanged baseline','Independently bind baseline and candidate visual/behavior evidence.',['ObservedBaseline','ObservedCandidateArtifact'],['CandidateChangeProof'],['No synthetic overlay or screenshot substitute']],
 ['qualify-preview-atoms','Atomic preview checks','Verify actual renderer output, visible change and explicit limitations.',['CandidatePreviewReceipt'],['PreviewGateVerdict'],['Exact candidate and actual UI result']],
],[
 l('qualify-renderer-admit','Check actual renderer capability','Resolve exact renderer contract for candidate type.',['CandidateKind','RendererRegistry'],['RendererAdmissionVerdict'],['No unsupported fallback'],['matrix-v5-exact-release-v2-candidate-preview-support']),
 l('qualify-baseline-render','Render unchanged pinned baseline','Capture baseline separately from candidate changes.',['OriginalSourceTree','QualifiedRenderer'],['BaselineRenderDigest'],['Exact original bytes']),
 l('qualify-candidate-render','Render actual compiled candidate','Use qualified sandbox renderer for exact candidate.',['ExactCleanCandidate','RendererPin'],['CandidateRenderArtifact'],['Actual artifact no overlay'],['matrix-v5-exact-release-v2-candidate-preview-render-exact']),
 l('qualify-visible-delta','Observe requested candidate change','Check requested visible or functional behavior in actual supported preview.',['CandidateRenderArtifact','Frozen acceptance criterion'],['ObservedPreviewBehavior'],['Actual candidate change; no assumed visual success']),
 l('qualify-preview-digest','Verify exact preview artifact digest','Bind actual render bytes to compiler and source graph receipt.',['PreviewArtifact','CompileReceipt','CandidateDigest'],['PreviewArtifactProof'],['Same current candidate'],['matrix-v5-exact-release-v2-candidate-preview-match']),
 l('qualify-preview-scope','Record preview limitation','Document static-only, partial or unavailable behavior.',['RendererScope','Unsupported features'],['PreviewCoverageVerdict'],['No full runtime claim'],['matrix-v5-exact-release-v2-candidate-preview-limit']),
])
const quality=f([
 ['qualify-quality','Behavior and benchmark gates','Evaluate actual candidate expected behavior and regressions.',['Frozen oracle','Observed candidate evidence'],['AcceptanceQualityVerdict'],['Known and unseen evidence separate']],
 ['qualify-quality-baseline','Resolve approved baseline metric','Read current qualified prior benchmark and expected scenario.',['BenchmarkPolicy','Prior baseline pin'],['BaselineMetricReceipt'],['No fabricated baseline']],
 ['qualify-quality-measure','Run required actual benchmark','Measure candidate with frozen domain-specific checks.',['Exact candidate','Qualified benchmark recipe'],['ObservedCandidateMetrics'],['No post hoc oracle change']],
 ['qualify-quality-compare','Compare actual expected outcomes','Assess observed requested behavior and nonregression.',['Expected oracle','Actual observations'],['QualityGateReceipt'],['Failures map to responsible leaf']],
 ['qualify-quality-atoms','Atomic benchmark evidence checks','Check actual measurements, thresholds and requested behavior.',['Benchmark receipts'],['QualifiedCandidateVerdict'],['Missing required check blocks']],
],[
 l('qualify-metric-baseline','Read frozen benchmark baseline','Read exact prior qualified baseline metric.',['BenchmarkPolicy','PriorReleasePin'],['BaselineMeasurement'],['Actual observed prior'],['matrix-v5-520']),
 l('qualify-measure-actual','Measure candidate benchmark','Run one approved metric on candidate artifact.',['CandidateArtifact','BenchmarkRecipe'],['ObservedMetric'],['Actual measured result'],['matrix-v5-521']),
 l('qualify-metric-threshold','Compare required metric threshold','Evaluate observed metric against frozen threshold.',['ObservedMetric','RequiredThreshold'],['MetricGateVerdict'],['Failed or missing blocks'],['matrix-v5-523']),
 l('qualify-expected-behavior','Check required requested behavior','Compare actual candidate evidence with original ordinary request acceptance criteria.',['ObservedCandidateBehavior','FrozenOracle'],['BehaviorAcceptanceVerdict'],['No manual workaround']),
])
export const liveDojoQualification=rows(b('qualification','Exact compile, preview and benchmark evidence','Qualify actual candidate on supported runtime and independent acceptance tests.',['Verified candidate','Frozen benchmark/oracle'],['Candidate qualification or explicit blocker'],['No fake compile, preview or generalized capability claim'],[compile,preview,quality]))
