import {branch as b,leaf as l,flow as f,rows} from './exact-release-v2-types'
const authority=f([
 ['host-admission','Owner hosting authority','Qualify destination separately from GitHub authorization.',['Approved project and host target'],['ScopedHostingGrant'],['Repo grant does not authorize hosting']],
 ['host-admission-provider','Resolve hosting provider','Select configured site-local provider, Firebase or owner hosting.',['Hosting connection record'],['ProviderScopePin'],['No fallback platform account']],
 ['host-admission-project','Verify provider target','Pin approved host project/site/channel/domain.',['Provider metadata'],['HostTargetPin'],['Exact site owner and service']],
 ['host-admission-quota','Check safety and quota policy','Read budget limits and approved deployment capabilities.',['Hosting grant','Cost policy'],['HostAdmissionVerdict'],['No paid operation without explicit grant']],
 ['host-admission-atoms','Atomic host entitlement checks','Verify separate approved scope and safe limits.',['Hosting metadata'],['HostScopeReceipt'],['No secret values in graph']],
],[
 l('host-firebase-project','Verify Firebase project identity','Read exact authorized Firebase project ID.',['Approved Firebase connection','Provider project ID'],['FirebaseProjectReceipt'],['Per-site owner project exact']),
 l('host-firebase-site','Verify Firebase hosting site target','Read provider site ID under approved project.',['FirebaseProjectPin','HostingSiteId'],['FirebaseHostingTargetReceipt'],['Exact project/site only']),
 l('host-owner-endpoint','Verify owner hosting endpoint','Verify approved self-hosted endpoint identity and capability.',['OwnerHostingConnection','HostFingerprint'],['OwnerHostScopeReceipt'],['No unapproved endpoint']),
 l('host-domain-pin','Verify configured domain target','Read approved domain binding without mutation.',['HostSitePin','DomainRecord'],['DomainTargetReceipt'],['No registrar writes'],['matrix-v5-577']),
 l('host-quota-check','Check provider quota and release budget','Read quota and allowed resource envelope.',['HostQuotaPolicy','Provider limits'],['QuotaVerdict'],['No implicit paid upgrade']),
])
const build=f([
 ['host-build','Artifact build and identity','Build exact promoted main into immutable deployment artifact.',['VerifiedMainRevision','QualifiedBuildRecipe'],['DeploymentArtifactPin'],['Same source tree and pinned build config']],
 ['host-build-source','Pin promoted source','Verify expected source revision before building.',['PromotedMainSHA','Expected tree'],['BuildSourcePin'],['No other branch']],
 ['host-build-toolchain','Qualify isolated build tools','Verify approved dependency lock and build recipe.',['Package lock','Toolchain policy'],['BuildToolchainPin'],['No unapproved package install']],
 ['host-build-outputs','Capture immutable build outputs','Enumerate all required output assets and routes.',['Build results'],['ArtifactManifest'],['No omitted output or synthetic artifact']],
 ['host-build-atoms','Atomic artifact evidence checks','Hash selected output and pin manifest.',['Observed build outputs'],['ArtifactVerificationReceipt'],['Actual build complete']],
],[
 l('host-build-main','Verify main build source','Read promoted main commit SHA and tree before build.',['VerifiedMainRevision'],['BuildInputReceipt'],['Exact approved tree'],['matrix-v5-575']),
 l('host-build-lock','Verify package lock','Check hash against selected reviewed source lock.',['Main lockfile','QualifiedToolchain'],['ToolchainLockReceipt'],['Pinned dependency bytes'],['matrix-v5-576']),
 l('host-build-run','Run approved production build','Execute configured build pipeline on exact source.',['MainSourcePin','BuildRecipe'],['ObservedBuildExit'],['Actual exit and logs; no source change']),
 l('host-artifact-list','Enumerate deployment artifact files','List bounded build output paths/sizes/hashes.',['BuildOutputDirectory'],['ArtifactFileManifest'],['No path traversal or secret files']),
 l('host-artifact-digest','Hash deployment manifest','Compute canonical artifact-manifest digest.',['ArtifactFileManifest','Expected routes'],['DeploymentArtifactDigest'],['Exact immutable artifact'],['matrix-v5-579']),
])
const deploy=f([
 ['host-release','Exact deployment release','Upload and finalize exact artifact to approved owner site.',['ArtifactPin','HostingGrant','Explicit approval'],['HostReleaseReceipt'],['No automatic deploy outside approval']],
 ['host-release-preflight','Recheck destination and previous release','Pin current target and last qualified deploy.',['HostTarget','Prior release state'],['ReleaseBasePin'],['No cross-site rollback or release']],
 ['host-release-upload','Upload immutable artifact','Transfer exact reviewed artifact through approved provider.',['ArtifactManifest','Provider target'],['UploadReceipt'],['No arbitrary files or remote secrets']],
 ['host-release-finalize','Finalize provider release','Use authorized exact release mutation.',['UploadReceipt','ReleaseReservation'],['ProviderReleaseId'],['Only after upload hash readback']],
 ['host-release-atoms','Atomic deployment readback','Record actual provider release association and status.',['Provider release result'],['VerifiedDeploymentReceipt'],['Unknown outcome read before retry']],
],[
 l('host-prior-version','Pin current provider release','Read current exact site release version for possible recovery.',['HostTargetPin'],['PriorHostReleasePin'],['No different site'],['matrix-v5-584']),
 l('host-upload-exact','Upload exact artifact manifest','Upload only approved artifact paths/data to configured provider target.',['ArtifactDigest','HostGrant'],['ProviderUploadReceipt'],['SHA-bound upload'],['matrix-v5-581']),
 l('host-upload-read','Verify uploaded artifact','Read back provider uploaded file/version manifest.',['ProviderUploadReceipt','ArtifactManifest'],['UploadMatchReceipt'],['All approved files present']),
 l('host-finalize','Finalize exact release','Finalize approved provider version and target.',['VerifiedUpload','AuthorizationReservation'],['ProviderReleaseResponse'],['One-use release and correct site'],['matrix-v5-582']),
 l('host-release-read','Verify provider release ID','Read actual provider release ID, status and version association.',['ProviderReleaseResponse','HostTargetPin'],['HostReleaseReadback'],['Released exact artifact, not pending'],['matrix-v5-583']),
])
export const exactReleaseHosting=rows(b('hosting','Owner hosting and artifact release','Resolve separate owner hosting authority and deploy only exact qualified promoted source artifact.',['VerifiedMainRevision','HostTargetPin'],['VerifiedHostRelease or blocker'],['No implicit Firebase billing, account or domain mutation'],[authority,build,deploy]))
