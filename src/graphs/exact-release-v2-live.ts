import {branch as b,leaf as l,flow as f,rows} from './exact-release-v2-types'
const transport=f([
 ['live-transport','Independent HTTPS deployment proof','Confirm observed public origin serves exact released content.',['VerifiedHostRelease','Expected domain'],['HttpsReleaseProof'],['Provider success alone is not live']],
 ['live-transport-origin','Resolve actual approved origin','Verify site domain and secure transport.',['ApprovedDomainPin'],['OriginEvidence'],['No invented URL or fallback staging']],
 ['live-transport-tls','Validate TLS and redirect chain','Read actual network response for approved domain.',['HTTPS origin','Allowed redirects'],['SecureOriginReceipt'],['No wrong-origin redirect']],
 ['live-transport-response','Fetch live response independently','Use independent read-only HTTPS observer.',['Secure origin','Required route manifest'],['RouteResponseEvidence'],['No credentials on public checks']],
 ['live-transport-atoms','Atomic live transport checks','Record exact response and route evidence.',['Actual HTTPS responses'],['LiveTransportReceipt'],['No provider status substitution']],
],[
 l('live-dns-target','Verify authorized DNS target','Resolve domain and verify approved provider binding.',['DomainTargetPin','DNS response'],['DnsTargetReceipt'],['No DNS modification']),
 l('live-tls-cert','Verify TLS certificate','Check actual HTTPS handshake for hostname and validity.',['Host name','Peer certificate evidence'],['TlsVerdict'],['Exact valid host certificate']),
 l('live-redirect','Verify allowed redirect destination','Check each actual redirect against frozen origin policy.',['HTTPS Request','Redirect response'],['RedirectVerdict'],['No unapproved origin']),
 l('live-fetch-route','Fetch one required route','Read actual approved live HTTPS path.',['RequiredRoute','OriginPin'],['RouteHttpReceipt {status,finalUrl,bodyHash}'],['Expected status and exact origin'],['matrix-v5-586']),
 l('live-transport-hash','Hash live response bytes','Hash one fetched response or asset independently.',['Actual HTTPS response bytes'],['ObservedBodyDigest'],['Hash actual bytes']),
])
const artifacts=f([
 ['live-artifacts','Independent artifact parity','Compare live bytes and routes with approved deployment manifest.',['ArtifactManifest','Observed live files'],['LiveArtifactParity'],['Required file omissions block']],
 ['live-artifacts-inventory','Map expected live artifacts','Enumerate every required public file/route.',['DeploymentArtifactManifest'],['ExpectedLiveInventory'],['Bounded pagination, no silent exclusion']],
 ['live-artifacts-fetch','Read live artifact inventory','Fetch each required file from approved origin.',['ExpectedLiveInventory','VerifiedOrigin'],['ObservedArtifactInventory'],['Actual responses only']],
 ['live-artifacts-compare','Compare exact output bytes','Match live file content or defined route behavior.',['Expected and observed bytes'],['ArtifactParityReport'],['Mismatched exposure blocks']],
 ['live-artifacts-atoms','Atomic parity operations','Compare each asset and roll up coverage proof.',['Per-file observed hash'],['Coverage and match receipts'],['No skipped required file']],
],[
 l('live-asset-fetch','Fetch one expected asset','Read exact public asset path from qualified origin.',['ExpectedAssetPath','Verified HTTPS origin'],['AssetFetchReceipt'],['No arbitrary external path']),
 l('live-asset-match','Compare live asset SHA','Compare actual asset hash to approved manifest.',['ExpectedAssetSHA','ObservedAssetSHA'],['AssetParityVerdict'],['Exact hash match'],['matrix-v5-587']),
 l('live-route-contract','Check one route response contract','Validate status/content identity for required generated route.',['Route contract','Actual route response'],['RouteContractVerdict'],['No fallback masquerading as route']),
 l('live-inventory-count','Reconcile coverage count','Compare expected and observed required inventory counts.',['ExpectedLiveInventory','ObservedInventory'],['CoverageReceipt'],['No missing required entries']),
 l('live-parity-seal','Seal independent artifact parity','Hash complete independent live parity report.',['AssetVerdicts','RouteVerdicts','CoverageReceipt'],['LiveArtifactParityDigest'],['All required pass']),
])
const behavior=f([
 ['live-behavior','End-to-end workflow proof','Exercise actual site/admin functionality in authorized scope.',['Verified live artifact','Required acceptance scenarios'],['LiveAcceptanceEvidence'],['No synthetic demo substitutes']],
 ['live-behavior-scope','Select authorized live scenario','Verify safe read-only or explicitly authorized scenario.',['ScenarioPolicy','Owner test scope'],['ScenarioScopePin'],['No customer data write or new charges']],
 ['live-behavior-browser','Observe actual browser interactions','Run required verified public/admin view actions.',['Exact release origin','Scenario steps'],['ObservedBrowserEvidence'],['No fake sign-in or status']],
 ['live-behavior-validate','Match outcome to expected acceptance contract','Compare actual UI and runtime state with required behavior.',['Browser observation receipt','Acceptance criteria'],['ScenarioVerdict'],['No session/tenant crossover']],
 ['live-behavior-atoms','Atomic end-to-end checks','Record each required response, scope and control result.',['Observed BrowserEvent'],['AcceptanceStepReceipt'],['Evidence-backed actual results']],
],[
 l('live-public-load','Verify actual Home loads','Inspect live public Home in an independent browser.',['Release origin','Expected public route'],['HomeLoadReceipt'],['Actual content and no blocking errors']),
 l('live-owner-session','Verify authorized owner workspace','Observe exact existing signed-in owner session without exposing credentials.',['Owner-approved browser session','Expected project'],['OwnerWorkspaceReceipt'],['Owner scope verified'],['matrix-v5-588']),
 l('live-graph-view','Open exact required graph view','Navigate authorized live dependency graph and verify bound graph identity.',['OwnerWorkspaceReceipt','GraphId'],['LiveGraphViewReceipt'],['Correct graph and expected revision']),
 l('live-control-check','Verify requested live control','Exercise one approved non-destructive required editor interaction.',['AcceptanceStep','Authorized workspace'],['ObservedControlReceipt'],['Actual expected result'],['matrix-v5-589']),
 l('live-error-capture','Capture actual browser errors','Collect scoped runtime error counts and sanitized diagnostic deltas.',['Browser observation'],['RuntimeErrorReceipt'],['No sensitive source/token dump'],['matrix-v5-590']),
])
const final=f([
 ['live-final','Release evidence rollup','Combine independent source, host and live evidence into final report.',['All required observed gate receipts'],['LiveReleaseReceipt or blocker'],['No green on partial evidence']],
 ['live-final-reconcile','Reconcile release identity','Match repo commit/tree, artifact, provider release and live digest.',['Main receipt','Host receipt','HTTPS receipt'],['ReleaseIdentityChain'],['Every stage same candidate']],
 ['live-final-gates','Evaluate required acceptance closure','Check each mandatory stage before final live status.',['Gate receipt set'],['ReleaseQualificationVerdict'],['Unsupported or unknown required gate blocks']],
 ['live-final-seal','Seal durable proof','Hash exact immutable final result and owner scope.',['Release identity chain'],['Final release evidence digest'],['No credential or raw private source']],
 ['live-final-atoms','Atomic final status operations','Verify and record observed final release status.',['Final gate verdict'],['Live release status receipt'],['No inferred deployment']],
],[
 l('live-chain-match','Match release identity across stages','Compare candidate/tree, exact artifact and released version.',['Repo, artifact, hosting, HTTPS receipts'],['IdentityChainVerdict'],['All pins agree']),
 l('live-required-rollup','Roll up required release gates','Summarize actual required leaf statuses and evidence.',['RequiredGateReceipts'],['RequiredGateSummary'],['Unknown/unverified never green']),
 l('live-final-digest','Hash final release proof','Hash canonical owner-safe release proof bundle.',['ReleaseProofBody'],['ReleaseProofDigest'],['All required receipt IDs retained']),
 l('live-final-save','Persist final release receipt','Store immutable owner-scoped receipt and verify readback.',['ReleaseProofDigest','Receipt body'],['DurableReleaseReceipt'],['No overwrite of history'],['matrix-v5-591']),
])
export const exactReleaseLive=rows(b('live','Independent live end-to-end evidence','Verify HTTPS, exact artifact parity and actual authorized workflow before truthful live status.',['VerifiedHostRelease','Exact approved artifact','Acceptance policy'],['LiveReleaseReceipt or explicit blocker'],['No live status merely from successful push/deploy'],[transport,artifacts,behavior,final]))
