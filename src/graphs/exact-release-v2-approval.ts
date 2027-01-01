import {branch as b,leaf as l,flow as f,rows} from './exact-release-v2-types'
const review=f([
 ['approval-review','Owner release review','Show frozen reviewed source and release target.',['QualifiedCandidate','TargetPin'],['ReleaseReviewDocument'],['No source code dump or secrets by default']],
 ['approval-review-freeze','Freeze reviewed evidence','Pin exact candidate, source tree, compile and benchmark results.',['CandidateDigest','QualificationReceipt'],['ReviewDigest'],['Every actual receipt bound']],
 ['approval-review-diff','Present exact scope and diff','Expose changed source and declared limits on expansion.',['Before/after manifest','Release target'],['Reviewable diff summary'],['No unreviewed changes hidden']],
 ['approval-review-readback','Review bundle verification','Verify current source and authority before enable.',['ReviewDigest','Current owner target'],['ReviewAdmissionVerdict'],['Stale candidate must be reviewed again']],
 ['approval-review-atoms','Atomic review checks','Confirm exact release proposal information.',['Review document'],['Review proof set'],['No consent inferred']],
],[
 l('approval-pin-candidate','Pin selected candidate digest','Bind exactly one reviewed candidate.',['CandidateManifestDigest'],['SelectedCandidatePin'],['No latest-candidate fallback'],['matrix-v5-533']),
 l('approval-pin-diff','Hash reviewed diff','Bind displayed changed files/ranges to exact candidate.',['ExactFileDiff'],['ReviewedDiffDigest'],['No omitted changed file'],['matrix-v5-534']),
 l('approval-pin-compile','Bind compiler receipt','Attach actual exact compile result to review.',['CompileReceipt','CandidateDigest'],['ReviewCompilePin'],['Clean verified exact candidate'],['matrix-v5-535']),
 l('approval-pin-benchmark','Bind benchmark receipt','Attach measured required benchmark verdict.',['BenchmarkReceipt','CandidateDigest'],['ReviewBenchmarkPin'],['Required threshold met'],['matrix-v5-536']),
 l('approval-pin-target','Bind destination summary','Show approved repo/branch, host/site/domain separately.',['RepositoryPin','HostTargetPin'],['ReviewedTargetDigest'],['No unspecified provider write']),
])
const confirm=f([
 ['approval-confirm','Explicit publish authorization','Separate Publish press from planning, compile, preview, or chat approval.',['FrozenReview','Current owner session'],['AuthorizationReservation'],['Explicit action only']],
 ['approval-confirm-event','Capture deliberate owner event','Record exact publish intent for reviewed digest.',['UI Publish event','ReviewDigest'],['OwnerPublishIntent'],['No inferred or automatically clicked approval']],
 ['approval-confirm-scope','Authorize narrow operation','Bind approval to one exact target and candidate.',['OwnerPublishIntent','TargetPin'],['ReleaseAuthorization'],['No broader account grant']],
 ['approval-confirm-reservation','Reserve one-use release','Prevent duplicate dispatch or replay of uncertain approval.',['ReleaseAuthorization','IdempotencyKey'],['DurableReleaseReservation'],['Atomic CAS reservation']],
 ['approval-confirm-atoms','Approval and reservation checks','Check session, exact review, reservation and action.',['Approved release intent'],['AdmissionReceipt'],['Failure blocks; no write']],
],[
 l('approval-owner-event','Capture actual Publish action','Record deliberate owner interaction receipt.',['UI event','ReviewDigest'],['PublishActionReceipt'],['Exact action and selected digest'],['matrix-v5-537']),
 l('approval-check-freshness','Recheck approved review freshness','Re-read candidate, Matrix and canonical main pin.',['ReviewDigest','Current scope pins'],['ReviewFreshnessVerdict'],['Any drift invalidates approval']),
 l('approval-idempotency','Derive release idempotency key','Hash owner/project/candidate/expected-main/target/approval.',['ReleaseApprovalPins'],['IdempotencyKey'],['Deterministic identity; no token values']),
 l('approval-reserve','Reserve release once','Atomically create encrypted release reservation.',['IdempotencyKey','ApprovalReceipt'],['ReservationReceipt'],['Existing reservation never dispatches automatically']),
 l('approval-confirm-role','Recheck owner role at dispatch','Read current verified role immediately before handoff.',['CurrentSession','ReleaseScope'],['AuthorizationFreshnessReceipt'],['Revoked or changed owner blocks']),
])
export const exactReleaseApproval=rows(b('approval','Review and explicit publish approval','Freeze exact qualified candidate and obtain separate one-use owner release authorization.',['QualifiedCandidate','ScopedTarget'],['ReleaseAuthorizationReservation'],['No publication until actual explicit approval and fresh gates'],[review,confirm]))
