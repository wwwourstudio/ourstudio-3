import type {PlannedMatrixContract} from './autonomous-planner-types'
import {releaseId} from './exact-release-v2-types'
type Step=readonly [suffix:string,label:string,purpose:string,inputs:readonly string[],outputs:readonly string[],checks:readonly string[]]
/** Independent operations under formerly aggregate verification nodes. The true
 * atomic provider CAS/write leaves remain indivisible. Existing parent IDs and
 * canonical external prerequisites stay intact. */
const refinement:readonly (readonly [target:string,steps:readonly Step[]])[]=[
 ['candidate-worker-output',[
  ['contract','Resolve output contract','Select exact registered independent verifier version.',['LeafId','OperationVersion'],['VerifierPin'],['One qualified version']],
  ['decode','Validate output schema','Decode actual worker output against registered contract.',['WorkerOutput','VerifierPin'],['TypedOutput or rejection'],['Shape and bounds exact']],
  ['check','Run independent output verifier','Evaluate output against original typed inputs.',['TypedOutput','ExactInputDigest'],['WorkerOutputVerdict'],['Verifier agrees independently']],
 ]],
 ['candidate-compiler-result',[
  ['process','Check compiler process result','Read actual exit code, signal and termination reason.',['ObservedCompilerProcess'],['CompilerProcessVerdict'],['Timeout/abort is not clean']],
  ['parse','Parse actual diagnostics','Extract bounded typed diagnostics from observed compiler streams.',['CompilerOutputBytes','CompilerVersion'],['DiagnosticList'],['Unknown output format blocked']],
  ['bind','Bind output result to candidate','Hash exact observed compiler output with candidate/tree/recipe identity.',['Compiler streams','CandidateDigest','CompilerVersion'],['CompileReceiptDigest'],['No stale output']],
 ]],
 ['candidate-benchmark-threshold',[
  ['policy','Read frozen threshold policy','Read exact required metric units and threshold version.',['BenchmarkPolicyVersion','MetricId'],['MetricPolicyPin'],['No mutable threshold after run']],
  ['normalize','Validate measured metric units','Check actual metric units, direction and permitted sample window.',['ObservedMeasurement','MetricPolicyPin'],['ComparableMeasurement'],['No fabricated conversions']],
  ['compare','Evaluate exact threshold','Compare comparable measurement against frozen floor/ceiling.',['ComparableMeasurement','Threshold'],['MetricVerdict'],['Fail or unsupported blocks']],
 ]],
 ['approval-pin-diff',[
  ['paths','Enumerate changed paths','Compare original and candidate manifest path sets.',['BaseManifest','CandidateManifest'],['ChangedPathSet'],['Every create/delete/edit represented']],
  ['ranges','Verify displayed changed ranges','Match displayed changed range to original and candidate hashes.',['ChangedPathSet','DisplayedDiff'],['DiffCoverageVerdict'],['No omitted change']],
  ['hash','Hash reviewed diff bytes','Hash canonical reviewed diff and path coverage.',['VerifiedReviewDiff'],['ReviewedDiffDigest'],['Stable immutable identity']],
 ]],
 ['approval-idempotency',[
  ['normalize','Canonicalize approved release identity','Serialize exact owner/project/source/target/approval pins.',['ReleaseApprovalPins'],['CanonicalReleaseKeyInput'],['No bearer token or secret']],
  ['hash','Hash canonical release identity','Compute deterministic SHA-256 idempotency key.',['CanonicalReleaseKeyInput'],['IdempotencyKey'],['Exact digest length and domain separation']],
 ]],
 ['repo-tree-digest',[
  ['read','Read created Git tree','Fetch exact provider Git tree object by SHA.',['RepoId','CandidateTreeSha'],['ObservedGitTree'],['Correct immutable object']],
  ['enumerate','Enumerate complete tree entries','Page all tracked paths, modes and blobs under candidate tree.',['ObservedGitTree'],['ObservedTreeInventory'],['No truncated or duplicate path']],
  ['match','Compare complete tree manifest','Compare path/mode/blob identities with approved manifest.',['ObservedTreeInventory','ApprovedManifest'],['TreeMatchVerdict'],['Exact set equality']],
 ]],
 ['repo-ci-qualify',[
  ['set','Reconcile required check coverage','Compare required policy check IDs and observed candidate runs.',['RequiredCheckSet','ObservedRunSet'],['CheckCoverageVerdict'],['No missing or duplicate required job']],
  ['sha','Verify each check is candidate-bound','Compare check head SHA to reviewed candidate commit.',['ObservedCheck','CandidateCommitSha'],['CheckShaVerdict'],['Exact commit identity']],
  ['conclusion','Verify each actual conclusion','Evaluate actual provider terminal result.',['ObservedCheckConclusion'],['CheckResultVerdict'],['Required success only']],
  ['rollup','Roll up required check verdicts','Combine required check coverage, binding and terminal results.',['CheckVerdicts'],['CandidateChecksVerdict'],['All required checks successful']],
 ]],
 ['repo-main-ancestor',[
  ['main','Read expected main commit','Read exact current main commit object from selected repo.',['RepositoryPin','ExpectedMainSha'],['MainCommitObject'],['Matches current approved ref']],
  ['candidate','Read candidate commit identity','Read proposed commit parent and tree metadata.',['RepositoryPin','CandidateCommitSha'],['CandidateCommitObject'],['Exact reviewed commit']],
  ['ancestry','Evaluate commit ancestry','Verify actual Git ancestry from expected main to candidate.',['MainCommitObject','CandidateCommitObject'],['FastForwardVerdict'],['No divergent or rewritten history']],
 ]],
 ['repo-main-tree-match',[
  ['commit','Read promoted main commit','Fetch exact observed main commit metadata.',['ObservedMainSha','RepositoryPin'],['PromotedCommitObject'],['Same reviewed candidate']],
  ['tree','Read promoted complete tree','Enumerate exact promoted tree path/mode/blob inventory.',['PromotedCommitObject'],['PromotedTreeInventory'],['No truncated or missing entries']],
  ['compare','Compare promoted tree to reviewed manifest','Perform exact path/mode/blob equality.',['PromotedTreeInventory','ApprovedCandidateManifest'],['PromotedTreeVerdict'],['Every unchanged/changed path exact']],
 ]],
 ['host-artifact-list',[
  ['scan','Enumerate build output names','List relative regular-file paths from isolated build artifact.',['QualifiedBuildOutput'],['BuildOutputPathSet'],['No traversal or symlink']],
  ['policy','Check deployable output path policy','Reject hidden secret/config blobs and unsupported paths.',['BuildOutputPathSet','ArtifactPolicy'],['AllowedArtifactPaths'],['No unapproved secret or file']],
  ['hash','Hash each allowed file','Read exact bytes and content size for one allowed artifact.',['AllowedArtifactPath'],['ArtifactFileEvidence'],['Exact byte size and SHA']],
  ['coverage','Reconcile required output inventory','Compare allowed artifact paths to required artifact policy.',['ArtifactFileEvidenceSet','RequiredOutputPolicy'],['ArtifactManifestCoverage'],['No omitted required path']],
 ]],
 ['host-upload-read',[
  ['version','Read uploaded provider version','Read provider staging/version identity for exact site target.',['UploadReceipt','HostTargetPin'],['ProviderUploadVersion'],['Exact owner site target']],
  ['list','Read uploaded file metadata','Page uploaded manifest with path/hash data.',['ProviderUploadVersion'],['UploadedManifest'],['No truncated result']],
  ['match','Compare uploaded manifest','Match upload path and content hash to approved artifact inventory.',['UploadedManifest','ArtifactManifest'],['UploadParityVerdict'],['All required assets exact']],
 ]],
 ['host-release-read',[
  ['read','Read actual provider release','Fetch release ID and provider status from approved target.',['ProviderReleaseId','HostTargetPin'],['ProviderReleaseRecord'],['No wrong project/site']],
  ['version','Verify released version identity','Compare released provider version with exact uploaded version.',['ProviderReleaseRecord','ApprovedUploadVersion'],['ReleasedVersionVerdict'],['Exact version association']],
  ['state','Verify provider terminal release state','Check actual provider terminal deployment status.',['ProviderReleaseRecord.status'],['HostReleaseStateVerdict'],['Pending or unknown is not deployed']],
 ]],
 ['live-tls-cert',[
  ['handshake','Observe actual TLS handshake','Open HTTPS connection for approved hostname.',['ApprovedHostname','HTTPS port'],['TlsPeerEvidence'],['Actual negotiated connection']],
  ['chain','Verify certificate chain validity','Validate chain against trusted verifier and current date.',['TlsPeerEvidence','VerificationTime'],['CertificateChainVerdict'],['Valid trusted chain']],
  ['identity','Verify peer hostname identity','Match SAN/hostname to exact approved domain.',['PeerCertificate','ApprovedHostname'],['HostnameVerdict'],['Exact secure origin']],
 ]],
 ['live-redirect',[
  ['response','Read one actual redirect response','Read status and Location header without following automatically.',['ApprovedRequestUrl'],['RedirectResponse'],['Actual response']],
  ['resolve','Resolve redirect target','Resolve relative target against prior approved origin.',['PreviousUrl','Location'],['ResolvedRedirectUrl'],['No invalid or unsafe scheme']],
  ['policy','Check redirect target policy','Compare resolved target to frozen allowed origin/path policy.',['ResolvedRedirectUrl','AllowedOriginPolicy'],['RedirectTargetVerdict'],['No unapproved origin']],
 ]],
 ['live-inventory-count',[
  ['expected','Normalize expected required inventory keys','Create canonical required path/route identity set.',['ExpectedLiveInventory'],['RequiredLiveKeySet'],['No duplicate expected keys']],
  ['observed','Normalize observed evidence keys','Collect unique observed path/route evidence identities.',['ObservedLiveReceipts'],['ObservedLiveKeySet'],['No inferred observation']],
  ['difference','Compare required and observed key sets','Compute missing and unexpected required entries.',['RequiredLiveKeySet','ObservedLiveKeySet'],['CoverageDifference'],['Missing required entry blocks']],
 ]],
 ['live-chain-match',[
  ['source','Verify source and main identity chain','Compare approved candidate tree and observed promoted commit tree.',['CandidateReceipt','MainReceipt'],['SourceChainVerdict'],['Exact tree']],
  ['artifact','Verify build artifact association','Compare observed build source and deployment artifact digest.',['BuildReceipt','HostingUploadReceipt'],['ArtifactChainVerdict'],['Exact source and artifact']],
  ['host','Verify released host association','Compare host release version and approved upload version.',['HostReleaseReceipt','HostingUploadReceipt'],['HostChainVerdict'],['Exact provider target/version']],
  ['live','Verify public parity association','Compare independently observed live artifact parity with released manifest.',['LiveArtifactParityReceipt','HostArtifactManifest'],['LiveChainVerdict'],['Every required live file exact']],
 ]],
 ['live-required-rollup',[
  ['required','List current required acceptance gates','Read frozen required gate set from authorized workflow.',['ReleaseGatePolicy','ReleaseScope'],['RequiredGateIds'],['Optional conditional paths separate']],
  ['match','Match each required gate receipt','Resolve verified actual receipt for each required gate ID.',['RequiredGateIds','ObservedReceiptSet'],['RequiredGateReceiptMap'],['No missing or stale evidence']],
  ['derive','Derive truthful final gate state','Evaluate each verified required gate status and roll up.',['RequiredGateReceiptMap'],['ReleaseQualificationVerdict'],['Any failure/unknown blocks']],
 ]],
 ['recovery-classify',[
  ['extract','Extract sanitized observed failure code','Read actual provider/compiler diagnostic code and phase.',['ObservedErrorReceipt'],['FailureFact'],['No secret-bearing log output']],
  ['match','Match recognized failure class','Compare actual failure fact to configured known classes.',['FailureFact','FailureClassifierPolicy'],['FailureClass'],['Unknown remains unknown']],
  ['route','Resolve applicable conditional recovery branch','Map recognized category to approved response contract.',['FailureClass','RecoveryPolicy'],['RecoveryPathDecision'],['No automatic write or retry']],
 ]],
 ['rollback-impact-check',[
  ['current','Read actual current data/schema version','Read metadata only for owner-approved target.',['SiteDataScope'],['CurrentSchemaPin'],['No data payload export']],
  ['prior','Read prior artifact compatibility contract','Resolve previously qualified data schema expectations.',['PriorArtifactPin'],['PriorSchemaContract'],['Exact prior release']],
  ['compare','Evaluate compatibility','Compare current schema and prior artifact requirements.',['CurrentSchemaPin','PriorSchemaContract'],['RollbackCompatibilityVerdict'],['Destructive or unknown blocks']],
  ['risk','Record explicit migration impact','List incompatible data effects needing separate approval.',['RollbackCompatibilityVerdict'],['RollbackImpactRecord'],['No auto migration/delete']],
 ]],
 ['handoff-receipt-verify',[
  ['identity','Verify receipt scope and operation identity','Match owner/project/leaf/execution pins.',['OperationReceipt','ExpectedScope'],['ReceiptScopeVerdict'],['Exact identity']],
  ['canonical','Canonicalize receipt body','Serialize exact receipt fields using registered schema.',['OperationReceipt','ReceiptSchema'],['CanonicalReceiptBody'],['No unapproved fields or credential values']],
  ['digest','Compare receipt digest','Recompute SHA-256 and compare immutable expected digest.',['CanonicalReceiptBody','ReceiptDigest'],['ReceiptIntegrityVerdict'],['Hash exact']],
 ]],
 ['handoff-recover-reconcile',[
  ['target','Resolve reservation target','Read exact operation target and expected provider identity.',['OperationReservation'],['RecoveryTargetPin'],['No alternate repository/site']],
  ['read','Read current provider resource','Perform approved read-only provider lookup by exact resource identity.',['RecoveryTargetPin'],['ObservedProviderRecord'],['Actual readback only']],
  ['compare','Compare reservation and provider state','Match confirmed result or mark still uncertain.',['ObservedProviderRecord','OperationReservation'],['ReconciliationVerdict'],['Uncertain is not retry permission']],
 ]],
 ['subsite-schema-compat',[
  ['current','Read exact site schema metadata','Read current owner-scoped database schema version.',['SiteDataConnection'],['CurrentSiteSchemaPin'],['No raw customer record access']],
  ['candidate','Read reviewed candidate schema contract','Resolve intended schema change contract.',['CandidateManifestDigest','SchemaPlan'],['CandidateSchemaPin'],['Exact reviewed revision']],
  ['compare','Check migration compatibility','Compare allowed additions/changes against protected data policy.',['CurrentSiteSchemaPin','CandidateSchemaPin'],['SchemaCompatibilityVerdict'],['Destructive or unknown blocked']],
 ]],
]
export function refineExactReleaseContracts(base:readonly PlannedMatrixContract[]):readonly PlannedMatrixContract[]{
 const byId=new Map(refinement.map(([target,steps])=>[releaseId(target),steps] as const))
 const found=new Set<string>(),out:PlannedMatrixContract[]=[]
 for(const row of base){const steps=byId.get(row[0]);if(!steps){out.push(row);continue}if(row[3].length||row[4])throw Error('Refinement must replace a terminal contract: '+row[0]);found.add(row[0]);const ids=steps.map(s=>row[0]+'-detail-'+s[0]);out.push([row[0],row[1],row[2],ids,row[4],row[5],row[6],row[7],row[8],row[9]])
 for(let i=0;i<steps.length;i++){const [,label,purpose,inputs,outputs,checks]=steps[i];out.push([ids[i],label,'protected',[],null,i===0?[]:[ids[i-1]],purpose,inputs,outputs,checks])}
 }
 if(found.size!==byId.size)throw Error('Missing exact release refinement target.')
 return out
}
