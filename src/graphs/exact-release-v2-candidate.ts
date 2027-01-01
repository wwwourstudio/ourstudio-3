import {branch as b,leaf as l,flow as f,rows} from './exact-release-v2-types'
const source=f([
 ['candidate-closure','Required current graph closure','Resolve the authorized target closure.',['Current Matrix revision and target ID'],['RequiredGraphClosure'],['No unqualified operation or stale version']],
 ['candidate-closure-traverse','Dependency traversal','Enumerate actual prerequisites and aliases.',['Graph snapshot and target'],['Exact closure list'],['Detect cycle and scope drift']],
 ['candidate-closure-qualified','Executable admission','Admit only current atomic typed operation bindings.',['Closure list and registered contracts'],['Admitted operations'],['Unqualified leaves block executable dispatch']],
 ['candidate-worker-receipt','Neo evidence reconciliation','Bind real observed workers to exact graph leaves.',['Worker receipts and operation inputs'],['VerifiedChildReceipts'],['No fabricated Neo or missing receipt']],
 ['candidate-worker-pin','Atomic worker proof checks','Independently check input, output and scope of each child.',['Worker evidence and graph pin'],['Child evidence digest'],['Every required child independently verified']],
],[
 l('candidate-input-schema','Validate atomic input','Check selected operation input against registered schema.',['LeafId','TypedInput'],['InputValidationReceipt'],['Exact schema and bounds'],['matrix-v5-503']),
 l('candidate-closure-edge','Resolve each required dependency','Read one declared required edge from current graph.',['GraphRevision','DependencyId'],['DependencyResolution'],['Exact target and allowed scope'],['matrix-v5-509']),
 l('candidate-worker-start','Confirm observed Neo start','Bind actual worker event to assigned leaf.',['WorkerStartEvent','AssignmentId'],['WorkerObservationReceipt'],['Real start timestamp not planned']),
 l('candidate-worker-output','Verify worker output','Run independent typed output verifier.',['Worker output','VerifierVersion'],['ChildVerificationReceipt'],['Verifier agrees with exact input'],['matrix-v5-506']),
 l('candidate-receipt-hash','Recompute child receipt digest','Hash canonical child evidence.',['Child receipt bytes'],['ReceiptDigest'],['Hash and scope match'],['matrix-v5-507']),
])
const assemble=f([
 ['candidate-assembly','Exact candidate assembly','Construct one immutable combined candidate, no main write.',['Verified child receipt set'],['CandidateManifest'],['No overlapping ranges or unsupported types']],
 ['candidate-assembly-source','Base source pin','Bind every edit to original tree and file bytes.',['Canonical SourceRevision and Tree'],['SourcePin'],['Case-sensitive path and blob identity']],
 ['candidate-assembly-ranges','Source change admission','Check each replacement range or new module path.',['Exact source edit/module intent'],['Admitted change records'],['Protected and unqualified paths denied']],
 ['candidate-assembly-manifest','Whole-file assembly','Reconstruct source file bytes and deterministic manifest.',['Independent change records'],['AssembledFileManifest'],['No source write outside candidate sandbox']],
 ['candidate-assembly-evidence','Candidate byte checks','Independently compare original and candidate bytes.',['Before hashes and after files'],['Candidate byte proof'],['All edits covered exactly']],
],[
 l('candidate-source-pin','Read exact source revision','Re-read current canonical source revision/tree.',['Approved repo ID','Expected source revision'],['SourceRevisionPin'],['Revision and tree must match'],['matrix-v5-504']),
 l('candidate-range-hash','Verify original source range','Hash exact original slice.',['File blob','Start/end','BeforeSHA256'],['RangeHashReceipt'],['Bounds and SHA exact']),
 l('candidate-disjoint','Check range overlap','Detect overlapping ranges per file.',['Ordered edit ranges'],['DisjointRangesVerdict'],['No overlapping/duplicate ranges']),
 l('candidate-module-absent','Verify creation path absent','Check case-folded path occupancy against pinned manifest.',['NewModulePath','BaseManifest'],['AbsentPathReceipt'],['No replacement/alias collision']),
 l('candidate-module-edge','Verify exact new module dependency','Check approved importer and new source module edge.',['Typed component receipt','Importer and new module'],['ImportEdgeReceipt'],['No new unapproved package']),
 l('candidate-manifest-hash','Hash assembled file manifest','Canonical hash all resulting paths/blob IDs.',['AssembledFileManifest'],['CandidateManifestDigest'],['All changed files exactly covered'],['matrix-v5-518']),
])
const compile=f([
 ['candidate-qualification','Independent compiler and benchmark','Qualify candidate bytes, not a branch label.',['CandidateManifestDigest and required gates'],['CandidateQualification'],['Unknown, stale, failure remain blocked']],
 ['candidate-qualification-compiler','Confined compiler execution','Use approved isolated compiler with exact pin.',['CompilerPolicy','Pinned lockfile'],['CompilerRunEvidence'],['No network or production source writes']],
 ['candidate-qualification-output','Compile result admission','Match exact candidate digest and actual diagnostics.',['Compiler output'],['CompileReceipt'],['No fabricated green']],
 ['candidate-qualification-metrics','Benchmark comparison','Compare approved pre-release quality baseline.',['Measured candidate results','Previous qualified baseline'],['BenchmarkReceipt'],['Minimum threshold and required gates']],
 ['candidate-qualification-gates','Atomic gate checks','Require independent result for every mandatory gate.',['Compile and benchmark receipts'],['ReleaseEligibilityEvidence'],['Failures route to leaf diagnosis']],
],[
 l('candidate-lockfile','Verify compiler lockfile','Compare dependency lock hash to approved local installation.',['Pinned lockfile','Installed compiler version'],['CompilerPinReceipt'],['Exact pinned version']),
 l('candidate-noemit','Run isolated compiler','Invoke approved noEmit/build for exact candidate only.',['Candidate source tree','CompilerPinReceipt'],['ActualCompilerExit'],['No arbitrary command/network/production write']),
 l('candidate-compiler-result','Verify compiler diagnostics','Parse observed exit/output and hash exact result.',['ActualCompilerExit','Compiler output'],['BoundCompileReceipt'],['Zero diagnostics only if actual clean']),
 l('candidate-benchmark-baseline','Load approved benchmark baseline','Read prior independently qualified benchmark measurements.',['BenchmarkPolicyVersion','Prior release pin'],['BaselineMeasurements'],['No fabricated metric'],['matrix-v5-520']),
 l('candidate-benchmark-measure','Measure candidate benchmark','Run one configured domain benchmark against exact artifact.',['CandidateArtifact','BenchmarkRecipe'],['ObservedMeasurement'],['Bound recipe and artifact'],['matrix-v5-521']),
 l('candidate-benchmark-threshold','Evaluate benchmark threshold','Compare measurement to frozen required threshold.',['ObservedMeasurement','ThresholdPolicy'],['BenchmarkGateVerdict'],['Pass only if required floor'],['matrix-v5-523']),
])
const preview=f([
 ['candidate-preview','Candidate preview and review','Present exact unpublished candidate where renderer qualifies.',['CandidateQualification'],['PreviewEvidence or explicit unavailable'],['Preview is not deploy']],
 ['candidate-preview-isolation','Preview execution boundary','Use only approved renderer and sandbox.',['Renderer capability','Candidate digest'],['PreviewScopePin'],['No unqualified candidate execution']],
 ['candidate-preview-render','Renderer qualification','Select exact available visual/runtime scope.',['Component path','Renderer contract'],['Qualified preview method'],['Static Home only when that lane qualifies']],
 ['candidate-preview-proof','Candidate preview evidence','Bind observed preview artifact to candidate and compiler.',['Exact render receipt'],['PreviewArtifactReceipt'],['No screenshot-only proof of arbitrary functionality']],
 ['candidate-preview-review','Atomic preview verification','Check bytes, current scope and declared limitations.',['Preview candidate metadata'],['ReviewablePreview'],['No false full production build']],
],[
 l('candidate-preview-support','Check renderer capability','Identify whether candidate type has an approved exact preview runner.',['CandidateKind','RendererRegistry'],['RendererCapabilityVerdict'],['Unsupported explicit blocked']),
 l('candidate-preview-sandbox','Verify preview confinement','Read actual sandbox confinement probe receipt.',['SandboxProbeReceipt'],['PreviewIsolationVerdict'],['No network/private reads/source writes/subprocess']),
 l('candidate-preview-render-exact','Render exact unpublished candidate','Execute only the qualified renderer for candidate.',['CandidateDigest','QualifiedRenderer'],['ObservedRenderArtifact'],['Source unchanged; no publish']),
 l('candidate-preview-match','Verify preview artifact digest','Hash exact rendered artifact and match bound compiler/candidate.',['Render bytes','Render receipt'],['PreviewMatchReceipt'],['Exact digest and scope']),
 l('candidate-preview-limit','Record preview limitations','Declare missing or partial runtime coverage.',['RendererScope','Unsupported capabilities'],['PreviewCoverageRecord'],['No claim of full site proof']),
])
export const exactReleaseCandidate=rows(b('candidate','Candidate closure and qualification','Prepare exact candidate and independently qualify prerequisites.',['ScopedRelease','Verified worker records'],['QualifiedCandidate or blocked reason'],['All mandatory gates pass; no direct publication'],[source,assemble,compile,preview]))
