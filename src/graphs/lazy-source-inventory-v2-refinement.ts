import type {PlannedMatrixContract} from './autonomous-planner-types'
const root='matrix-v5-lazy-source-inventory-v2'
type Step=readonly [suffix:string,label:string,purpose:string,inputs:readonly string[],outputs:readonly string[],checks:readonly string[]]
type Expansion=readonly [path:string,steps:readonly Step[]]
/** Code-aligned atomic planned contracts. Existing IDs and requirement edges
 * stay intact. A real observed receipt is required before runtime qualification. */
const expansion:readonly Expansion[]=[
 ['01-01-01-01-01-01-01',[
  ['enumerate','Enumerate tracked source entries','Collect source and non-source path/blob entries.',['Exact manifest'],['ManifestEntrySet'],['No silent exclusion']],
  ['order','Canonicalize manifest entries','Sort path/blob/category records deterministically.',['ManifestEntrySet'],['CanonicalManifestBody'],['Unique paths and categories']],
  ['hash','Hash canonical manifest','Compute SHA-256 of canonical manifest body.',['CanonicalManifestBody'],['SourceManifestDigest'],['Exact canonical serialization']],
 ]],
 ['01-01-01-01-01-01-02',[
  ['bounds','Check one region bounds','Validate integer start/end against source length.',['SourceLength','RegionDescriptor'],['RegionBoundsVerdict'],['No negative/reversed/out-of-bounds']],
  ['contiguous','Check adjacent region continuity','Compare prior end and next start.',['AdjacentRegionDescriptors'],['ContinuityVerdict'],['No gap or overlap']],
  ['coverage','Reconcile region sequence coverage','Match first start, last end and exact count.',['OrderedRegionDescriptors','SourceLength'],['RegionCoverageReceipt'],['Full byte/character coordinate space as defined by parser']],
 ]],
 ['01-01-01-01-01-01-03',[
  ['partition','Partition exact ordered region records','Select bounded consecutive records for ordinal.',['RegionSequence','PageOrdinal','PageSize100'],['PageRecordSet'],['At most 100 records']],
  ['boundary','Verify first/last record metadata','Bind ordinal, first region index, start/end and count.',['PageRecordSet'],['PageBoundary'],['No reordered or missing region']],
  ['hash','Digest page receipt body','Canonicalize page record metadata and hash exact body.',['PageBoundary','PageRecords','SourcePin'],['PageDigestReceipt'],['Exact immutable page identity']],
 ]],
 ['01-01-01-01-01-01-04',[
  ['strip','Exclude region payloads from index','Project file metadata, function metadata and page receipts only.',['Full parser graph'],['CompactIndexBody'],['No region body array']],
  ['counts','Reconcile exact index totals','Sum file, function, edge, page and region counts.',['CompactIndexBody'],['IndexTotalsVerdict'],['Counts equal actual descriptors']],
  ['hash','Hash compact index body','Compute SHA-256 using canonical index serialization.',['CompactIndexBody'],['IndexDigest'],['Do not self-trust unverified response']],
 ]],
 ['02-01-01-01-01-01-01',[
  ['manifest','Read current owner source manifest','Read exact selected canonical source revision/tree via scoped read port.',['ApprovedRepoScope'],['CurrentManifestPin'],['No arbitrary path or repo']],
  ['match','Compare immutable revision and tree','Match index pin and current approved source snapshot.',['IndexRevisionTree','ManifestRevisionTree'],['RevisionTreeVerdict'],['Mismatch blocks adoption']],
  ['fresh','Check envelope expiration','Verify current time is before pinned pager expiry.',['InventoryEnvelope.expiresAt','CurrentTime'],['FreshnessVerdict'],['Historical page pin, not assertion of newer main']],
 ]],
 ['02-01-01-01-01-01-02',[
  ['schema','Validate compact index shape','Validate bounded exact schema and version from untrusted response.',['RawIndex'],['ValidatedIndexShape'],['Reject unknown fields and invalid bounds']],
  ['graph','Compare canonical graph digest pin','Compare provided digest to separately trusted expected graph pin.',['Index.sourceGraphDigest','ExpectedPin'],['GraphDigestVerdict'],['No inferred graph qualification']],
  ['recompute','Recompute compact index digest','Hash canonical index body and compare expected digest.',['ValidatedIndex','TrustedIndexDigest'],['IndexDigestVerdict'],['Exact digest equality']],
 ]],
 ['02-01-01-01-01-01-03',[
  ['file','Reconcile per-file page count','Check file regionCount and expected page count.',['FileIndexEntry','PageSize'],['FilePageCountVerdict'],['No omitted ordinal']],
  ['ordinal','Verify page ordinal sequence','Verify every page starts at expected first region and count.',['FilePageReceipts'],['PageOrdinalVerdict'],['Unique contiguous sequence']],
  ['total','Reconcile index-wide coverage','Sum file page totals, region counts and manifest inventory.',['VerifiedFileEntries'],['IndexCoverageReceipt'],['Exact published metadata count']],
 ]],
 ['02-01-01-01-01-01-04',[
  ['origin','Verify loopback host and origin','Check actual 127.0.0.1 listener, Host, approved HTTPS origin and allowed method.',['HTTPRequest'],['LoopbackRouteVerdict'],['No foreign origin or method']],
  ['principal','Authenticate current dedicated owner','Verify current token/role/UID without retaining bearer.',['Opaque bearer','Dedicated owner policy'],['OwnerScopeVerdict'],['Ordinary, guest, revoked denied']],
  ['limit','Enforce index admission rate and busy gate','Check index 15-second rate limit and shared compiler gate.',['IndexRequestState'],['IndexAdmissionVerdict'],['No duplicate unbounded audit']],
  ['post','Recheck owner before response','Reauthenticate current request after asynchronous index/page work.',['CurrentOwnerRequest'],['OwnerFreshnessVerdict'],['Revoked/cancelled result denied']],
 ]],
 ['03-01-01-01-01-01-01',[
  ['schema','Validate bounded page request shape','Check exact request key set and source path policy.',['RawPageRequest'],['TypedPageRequest'],['Strict 1kb body and no arbitrary filesystem path']],
  ['ordinal','Validate page ordinal','Check integer ordinal within protocol and file page receipts.',['TypedPageRequest','FilePageMetadata'],['OrdinalVerdict'],['No negative or out-of-range']],
  ['scope','Bind ordinal to exact selected file','Find exact case-sensitive path in verified index.',['FilePath','VerifiedIndex'],['FilePageSelection'],['No absent/ambiguous path']],
 ]],
 ['03-01-01-01-01-01-02',[
  ['pin','Bind current index and graph digests','Match request revision/tree/sourceGraphDigest/indexDigest.',['PageRequest','CurrentPagerPin'],['RequestPinVerdict'],['No other snapshot']],
  ['key','Derive file+ordinal cache key','Create exact path and ordinal identity.',['FilePath','Ordinal'],['PageCacheKey'],['No case folding or ambiguous key']],
  ['dedup','Reuse exact in-flight request if present','Join matching pending request rather than dispatch duplicate.',['PageCacheKey','PendingRequests'],['PagePromiseSelection'],['Only exact same pin/file/ordinal']],
  ['capacity','Enforce bounded concurrency','Check browser two in-flight limit and server page budget.',['PendingRequests','PageRateWindow'],['PageCapacityVerdict'],['No unbounded queue, server 2 concurrent/120 per minute']],
 ]],
 ['03-01-01-01-01-01-03',[
  ['schema','Validate returned page schema','Check exact page fields and record count limits.',['RawPageResponse'],['ValidatedPage'],['Bounded 100 region records']],
  ['match','Compare returned page pins','Match revision/tree/graph/path/blob/ordinal/count/firstRegion.',['ValidatedPage','RequestedPin','ExpectedReceipt'],['PageIdentityVerdict'],['No stale/mismatched page']],
  ['digest','Recompute page digest','Hash exact page body and compare trusted receipt digest.',['ValidatedPageBody','ExpectedPageDigest'],['PageDigestVerdict'],['Exact independently verified checksum']],
 ]],
 ['03-01-01-01-01-01-04',[
  ['lookup','Locate page by exact source start','Binary-search file page metadata for requested source coordinate.',['VerifiedFileIndex','StartOffset'],['PageOrdinal'],['Bounds exact']],
  ['fetch','Load selected page from pager','Request only matching bounded page via verified transport.',['PageOrdinal','PagerPin'],['VerifiedPage'],['No full graph reconstruction']],
  ['region','Find exact matching region record','Select region with exact requested start in verified page.',['VerifiedPage','ExactStart'],['RegionDescriptor or missing'],['No nearest guessed leaf']],
 ]],
 ['04-01-01-01-01-01-01',[
  ['file-read','Read exact tracked source bytes','Use existing owner-authorized read-only source file port.',['SourcePin','ExactFilePath'],['PinnedSourceFile'],['No arbitrary file access']],
  ['blob','Recompute Git blob from exact text','Compute Git blob identity with original UTF-8 bytes.',['PinnedSourceFile.text'],['ComputedBlob'],['No normalization of bytes']],
  ['match','Compare computed and indexed blob','Match original file path/revision/tree/blob/length.',['ComputedBlob','FileIndexEntry'],['FileBlobVerdict'],['Stale or mismatched refuses']],
 ]],
 ['04-01-01-01-01-01-02',[
  ['scope','Match exact page response to file','Verify page and source file identities.',['VerifiedPage','PinnedSourceFile'],['PageFileMatch'],['Exact path and blob']],
  ['bounds','Verify region range inside file','Check region start/end against exact source text length.',['RegionDescriptor','SourceLength'],['RegionBoundsProof'],['No out-of-bounds']],
  ['slice','Extract exact original region slice','Take immutable source substring at verified offsets.',['SourceText','RegionRange'],['RegionBytes'],['No transformed or guessed code']],
 ]],
 ['04-01-01-01-01-01-03',[
  ['hash','Compute SHA-256 over exact region','Hash source substring exactly.',['RegionBytes'],['ComputedRegionDigest'],['Actual bytes only']],
  ['match','Compare expected region digest','Compare computed region digest with verified page metadata.',['ComputedRegionDigest','ExpectedSHA'],['RegionDigestVerdict'],['Mismatch refuses']],
 ]],
 ['04-01-01-01-01-01-04',[
  ['verify','Complete page byte verification','Require independent per-region digest matches for all records on page.',['PageDigestVerdict','RegionDigestVerdicts'],['PageByteVerificationReceipt'],['Metadata digest alone is not source-byte proof']],
  ['scope','Recheck current authorized source scope','Check current owner and requested source pin after read.',['CurrentOwnerScope','SourceRequestPin'],['SourceReadFreshnessVerdict'],['Revoked/stale refuses']],
  ['return','Return selected verified region bytes','Return only the exact authorized requested source content.',['RegionBytes','PageByteVerificationReceipt'],['VerifiedRegionArtifact'],['Never promote read-only region to execution authority']],
 ]],

 ['05-01-01-01-01-01-01',[
  ['lookup','Check exact resident page cache','Lookup file+ordinal key in pinned bounded resident cache.',['PageCacheKey','ResidentMap'],['ResidentHit or miss'],['Same pin and key only']],
  ['touch','Update resident LRU order','Move accessed page to most recent position.',['ResidentHit','LRUState'],['UpdatedLRUState'],['No duplicate page']],
  ['evict','Evict over-capacity resident pages','Remove oldest resident pages beyond configured eight-page limit.',['ResidentMap','MaxResidentPages8'],['BoundedResidentMap'],['Do not delete independent verified receipt count']],
  ['count','Count actual resident regions','Sum resident page record counts.',['BoundedResidentMap'],['ResidentRegionCount'],['Never reported as total indexed regions']],
 ]],
 ['05-01-01-01-01-01-02',[
  ['admit','Record only independently verified page identity','Add page key after exact digest verification.',['VerifiedPage','VerifiedPageSet'],['UpdatedVerifiedSet'],['No failed/cancelled page counted']],
  ['dedup','Deduplicate verified page identities','Check unique exact file+ordinal pin keys.',['VerifiedPageSet'],['UniqueVerifiedPageCount'],['Revisit does not double count']],
  ['compare','Compare verified and indexed page totals','Report verified receipt count against expected indexed page count.',['VerifiedPageCount','IndexPageCount'],['CoverageStatus'],['Verified receipt differs from resident and full-byte verified']],
 ]],
 ['05-01-01-01-01-01-03',[
  ['cancel','Abort actual pending page operations','Abort each pending request controller on scope change/close.',['PendingRequests','CancellationEvent'],['CancelledRequests'],['No late result adoption']],
  ['clear','Clear resident and verified pager state','Drop cached payloads and page lookup tables.',['ClosedPagerState'],['ReleasedPagerState'],['No cross-owner state retained']],
  ['expire','Expire native snapshot cache','Discard expired or replaced server pager after TTL.',['NativePagerPin','Expiry/ReplacementEvent'],['NativeSnapshotReleased'],['One native snapshot, 120s TTL']],
  ['scope','Reject stale in-flight results','Check current owner + pin and active signal before adoption.',['AsyncPageResult','CurrentScope'],['ResultAdmissionVerdict'],['No revoked/changed scope result']],
 ]],
 ['05-01-01-01-01-01-04',[
  ['serialize','Measure compact index payload bytes','Serialize actual metadata index response body in UTF-8.',['ObservedCompactIndex'],['IndexPayloadByteCount'],['Measured, not projected']],
  ['baseline','Measure full graph baseline payload','Measure actual same-pin complete graph serialization.',['SamePinFullGraph'],['FullGraphPayloadByteCount'],['Same exact source revision']],
  ['compare','Compare measured payload sizes','Calculate bounded ratio of observed index and full graph bytes.',['IndexBytes','FullGraphBytes'],['PayloadReductionMeasurement'],['Do not claim browser RSS causality']],
 ]],
 ['06-01-01-01-01-01-01',[
  ['expected','Enumerate all expected exact page keys','Derive file+ordinal key set from pinned index.',['VerifiedIndex'],['ExpectedPageSet'],['No missing expected page']],
  ['actual','Collect exact actual page key set','Derive verified supplied page identities.',['PageReceiptList'],['ActualPageSet'],['Reject duplicates']],
  ['difference','Compare exact page set equality','Compute missing and unexpected page keys.',['ExpectedPageSet','ActualPageSet'],['CompletePageCoverageVerdict'],['Any missing/extra blocks full audit']],
 ]],
 ['06-01-01-01-01-01-02',[
  ['pin','Check every page shares exact pin','Match revision/tree/graph/path/blob to trusted index.',['PageReceiptList','IndexPin'],['PageScopeVerdicts'],['Mixed source snapshots refused']],
  ['digest','Recompute each page digest','Independently verify page body and expected digest.',['PageReceipt','TrustedPageDigest'],['PageDigestVerdict'],['All pages individually verified']],
  ['bounds','Verify collected page boundaries','Check counts, ordinals and contiguous file coverage.',['VerifiedPages','FileMetadata'],['CollectedCoverageProof'],['No duplicate, out-of-order or missing record']],
 ]],
 ['06-01-01-01-01-01-03',[
  ['order','Sort verified pages by original ordinal','Restore exact per-file order using metadata.',['CompleteVerifiedPages'],['OrderedFilePages'],['Stable deterministic order']],
  ['join','Reconstruct file region list','Concatenate ordered verified descriptors.',['OrderedFilePages'],['ExactFileRegions'],['Exact counts and boundaries']],
  ['restore','Reconstruct canonical graph object','Combine original file/function/import/inventory metadata with exact regions.',['ExactFileRegions','PinnedIndexMetadata'],['FullGraphObject'],['Original v1 schema, no inferred fields']],
 ]],
 ['06-01-01-01-01-01-04',[
  ['schema','Validate reconstructed full graph schema','Run independent source-module-graph validator.',['ReconstructedFullGraph'],['FullGraphSchemaVerdict'],['All region/file/edge caps and invariants']],
  ['hash','Hash reconstructed full graph','Compute canonical graph digest.',['ValidatedFullGraph'],['ReconstructedGraphDigest'],['Exact canonical original schema']],
  ['match','Compare original trusted graph digest','Compare independently reconstructed and pinned full digest.',['ReconstructedGraphDigest','TrustedGraphDigest'],['FullAuditEquivalenceVerdict'],['Metadata-only cannot claim full graph']],
 ]],
]
/** Separate metadata-first UI/load workflow, kept planned until actual qualified
 * browser observation. Each named card below owns its actual code seam. */
const viewPath='07'
const viewNodes:readonly PlannedMatrixContract[]=[
 [root+'-'+viewPath,'Default Matrix metadata-first, explicit full audit','protected',[root+'-07-01',root+'-07-02',root+'-07-03'],null,[],'Default protected Matrix mounts metadata-only inventory, retains exact full source audit only for selected explicit Dojo workflows and optional full code map. No protected data load on ordinary Home/guest.',['Authorized owner scope','Default Matrix route'],['Bounded metadata inventory and optional exact audit view'],['No automatic full v1 diagnostics; no fake source qualification from metadata']],
]
const viewFlows:readonly (readonly [id:string,groups:readonly (readonly [label:string,purpose:string,inputs:string,output:string,check:string])[],steps:readonly Step[]])[]=[
 ['07-01',[
  ['Metadata-first routing','Mount compact source inventory only inside protected Matrix.','Authorized protected graph route','Metadata-only default view','Ordinary Home/guest never mounts'],
  ['Defer full source audit','Do not queue Audit source code automatically for map navigation.','Current view and scope','Default request policy','Full v1 diagnostics only explicit'],
  ['Lazy import inventory surface','Load existing paged browse component by Suspense outside normal Home bundle.','Protected view','Lazy inventory module','No eager owner-only panel in guest'],
  ['Compact index display','Show current index counts/status with collapsed file browser.','Verified SourceInventoryIndex','Metadata summary','Zero region pages until selection'],
  ['Bounded actual graph presentation','Keep planned Matrix and actual source data separate.','Planned graph and metadata','Default minimal graph tree','No global source module/region expansion'],
 ],[
  ['route','Verify protected Matrix view','Check authorized owner and dependencies/todo view before mounting inventory.',['OwnerScope','ViewRoute'],['ProtectedInventoryMountVerdict'],['No guest/subsite protected request']],
  ['noauto','Suppress automatic full diagnostics','Ensure map entry does not enqueue full Audit source code.',['ViewTransition','RequestedDojo'],['DefaultAuditDispatchVerdict'],['No automatic v1 module graph download']],
  ['lazy','Load existing lazy pager component','Resolve existing dynamic component import only on protected map.',['ProtectedInventoryMountVerdict'],['InventoryModuleLoad'],['No duplicate custom inventory implementation']],
  ['summary','Render compact verified metadata counts','Show file/region/page counts and read-only status from verified index.',['VerifiedIndexMetadata'],['IndexSummaryView'],['Not full source-byte/compile proof']],
  ['defer','Skip eager source tree conversion','Do not call sourceModulesAsDependencyTree without explicit full map opt-in.',['FullMapRequested','SourceDiagnostics'],['SourceTreeConversionVerdict'],['No metadata-driven 190k node materialization']],
 ]],
 ['07-02',[
  ['Bounded search and navigation','Search metadata without constructing all region cards.','Verified source index','Filtered metadata view','No unbounded DOM'],
  ['Filter exact file paths','Filter source metadata paths with normalized text.','FileMetadata and filter','MatchingFileList','No silent result omission'],
  ['Paginate file choices','Display only 50 file metadata choices per page.','MatchingFileList and page','VisibleFileWindow','Bounded UI'],
  ['Select exact region page','Select exact file and page on deliberate interaction.','SelectedPath and ordinal','PageRequest','Verify exact page before display'],
  ['Inspect exact authorized source','Route selected file/region to existing inspector or explicit exact audit.','Selected source identity','Read-only inspector or audit request','Never synthesize full source from metadata'],
 ],[
  ['filter','Filter file metadata paths','Filter actual verified file list using user query.',['FileMetadata','SearchText'],['MatchedFilePaths'],['No full region scan']],
  ['window','Slice bounded visible file window','Return 50 selected results per metadata page.',['MatchedFilePaths','PageIndex'],['VisibleFileWindow'],['No unbounded DOM choices']],
  ['select','Select exact metadata file','Bind chosen path to exact index entry.',['SelectedPath','VerifiedIndex'],['FileSelection'],['No guessed path']],
  ['paged','Request selected exact page','Fetch only selected ordinal after explicit user browsing.',['FileSelection','PageOrdinal'],['VerifiedPage'],['Bounded 100 region records']],
  ['inspect','Resolve exact source inspector path','Route existing exact path/candidate diagnostic to authorized source inspector.',['ExactSourceModuleId','CurrentSourceAudit'],['ReadOnlyInspector'],['Path must be authorized, no metadata-only source proof']],
 ]],
 ['07-03',[
  ['Explicit audit and fallback','Separate exact Dojo/Neo source audit from default map.','Owner explicit audit or full map request','Scoped audit decision','No silent fallback on pager failure'],
  ['Read-only qualified audit','Invoke existing owner-local full diagnostics only on explicit request.','Audit source code intent','Actual diagnostic module graph','No source change'],
  ['Preserve current Dojo exact graph','Keep actual full graph available to typed operation admission without rendering it.','Verified moduleGraph','Exact Dojo source graph','No index substitute for exact operation'],
  ['Opt-in full graph presentation','Construct full dependency map only when owner explicitly chooses it.','Full map opt-in and exact audit','Full source tree','No automatic huge map after audit'],
  ['Scope and stale fallback','Handle missing pager/audit or owner revocation explicitly.','Current scope and availability','Unavailable or exact view','No guessed green or cross-owner data'],
 ],[
  ['audit','Dispatch explicit read-only source audit','Queue existing Audit source code from deliberate button or chat command.',['OwnerAuditIntent'],['AuditRequest'],['No mutation/provider dispatch']],
  ['retain','Retain exact audit for admitted Dojo operations','Keep verified full moduleGraph in owner scope for existing typed workflows.',['ActualSourceDiagnostics'],['DojoExactGraph'],['No full map conversion by default']],
  ['full','Construct full code tree on explicit opt-in','Run existing sourceModulesAsDependencyTree only when opted in.',['ExactModuleGraph','ShowFullSourceGraph'],['OptInFullTree'],['Actual exact audit required']],
  ['hide','Release eager full code tree on hide','Drop memoized presentation tree when full map opt-in cleared.',['FullMapVisibilityChange'],['MetadataFirstTree'],['Keep exact source audit only for active Dojo scope']],
  ['fallback','Report unavailable metadata/audit safely','Expose explicit unavailable and Retry or Audit choice, without automatic full fetch.',['PagerFailure','OwnerScope'],['FallbackStatus'],['No untrusted or cross-scope fallback']],
 ]],
]
for(const [id,groups,steps] of viewFlows){
 for(let i=0;i<groups.length;i++){const [label,purpose,inputs,output,check]=groups[i],nodeId=root+'-'+id+'-layer-'+i,next=i+1===groups.length?steps.map(s=>root+'-'+id+'-atom-'+s[0]):[root+'-'+id+'-layer-'+(i+1)];viewNodesMutable().push([i===0?root+'-'+id:nodeId,label,'protected',next,null,[],purpose,[inputs],[output],[check]])}
 for(const [suffix,label,purpose,inputs,outputs,checks] of steps)viewNodesMutable().push([root+'-'+id+'-atom-'+suffix,label,'protected',[],null,[],purpose,inputs,outputs,checks])
}
function viewNodesMutable(){return viewNodes as PlannedMatrixContract[]}
export function refineLazySourceInventory(base:readonly PlannedMatrixContract[]):readonly PlannedMatrixContract[]{
 const byId=new Map(expansion.map(([id,steps])=>[root+'-'+id,steps])),seen=new Set<string>(),rows:PlannedMatrixContract[]=[]
 for(const row of base){if(row[0]===root){rows.push([row[0],row[1],row[2],[...row[3],root+'-07'],row[4],row[5],row[6],row[7],row[8],row[9]]);continue}const steps=byId.get(row[0]);if(!steps){rows.push(row);continue}if(row[3].length||row[4])throw Error('Expected terminal lazy source inventory contract.');seen.add(row[0]);const ids=steps.map(s=>row[0]+'-detail-'+s[0]);rows.push([row[0],row[1],row[2],ids,row[4],row[5],row[6],row[7],row[8],row[9]]);for(let i=0;i<steps.length;i++){const [,label,purpose,inputs,outputs,checks]=steps[i];rows.push([ids[i],label,'protected',[],null,i===0?[]:[ids[i-1]],purpose,inputs,outputs,checks])}}
 if(seen.size!==byId.size)throw Error('Missing original lazy inventory atomic ids.')
 return [...rows,...viewNodes]
}
