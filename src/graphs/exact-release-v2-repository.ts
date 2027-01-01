import {branch as b,leaf as l,flow as f,rows} from './exact-release-v2-types'
const candidate=f([
 ['repo-candidate','Candidate repository handoff','Create an exact candidate branch without altering main.',['ReleaseReservation','Approved source changes'],['VerifiedCandidateBranch'],['No direct raw code or generic Git command']],
 ['repo-candidate-build','Construct candidate source tree','Build deterministic tracked tree from verified source manifest.',['Base tree','Exact candidate manifest'],['GitTreePlan'],['Preserve unrelated files and modes']],
 ['repo-candidate-objects','Git object admission','Verify blob/tree identities and parent pin.',['Git object plan'],['CandidateObjectPins'],['No unreviewed file changes']],
 ['repo-candidate-write','Scoped candidate branch write','Use approved narrow repo authority; preserve history.',['Candidate tree','Expected base commit'],['CandidateBranchReceipt'],['Non-force create only']],
 ['repo-candidate-atoms','Atomic candidate Git steps','Reconcile provider write and readback.',['Candidate branch request'],['Exact candidate commit evidence'],['Unknown outcome blocks dependent write']],
],[
 l('repo-verify-bytes','Verify whole candidate bytes','Compare assembled files against reviewed manifest.',['CandidateFiles','CandidateManifestDigest'],['CandidateByteMatch'],['All paths/modes exact'],['matrix-v5-545']),
 l('repo-construct-tree','Construct exact Git tree','Create one candidate tree object from reviewed changed blobs and original untouched tree.',['BaseTree','CandidateBlobs'],['CandidateTreeSha'],['Untouched entries preserved'],['matrix-v5-546']),
 l('repo-tree-digest','Verify candidate tree hash','Read constructed tree and compare resulting manifest.',['CandidateTreeSha','CandidateManifest'],['CandidateTreeReceipt'],['Exact resulting tree'],['matrix-v5-547']),
 l('repo-create-commit','Create candidate commit','Create one commit on expected reviewed parent.',['CandidateTreeSha','ExpectedParentSha','Commit metadata'],['CandidateCommitSha'],['Single intended parent'],['matrix-v5-548']),
 l('repo-create-branch','Create isolated candidate branch','Create deterministic candidate ref only if absent.',['CandidateCommitSha','Expected absent branch','Reservation'],['BranchWriteReceipt'],['No force update or unrelated ref']),
 l('repo-read-branch','Verify remote candidate ref','Read back candidate ref and immutable commit tree.',['CandidateBranch','CandidateCommitSha'],['VerifiedCandidateRef'],['Ref/commit/tree exact']),
])
const checks=f([
 ['repo-checks','Independent repository checks','Require actual provider checks for exact candidate.',['VerifiedCandidateRef','Required CI policy'],['CandidateCiEvidence'],['Queued/running is not passed']],
 ['repo-checks-run','Locate exact check run','Resolve workflow and SHA-bound check records.',['Repo ID','Candidate SHA','CheckPolicy'],['ExactCiRunPin'],['No unrelated successful run']],
 ['repo-checks-status','Read actual CI status','Poll boundedly, preserve uncertain provider outcome.',['CiRunPin'],['ObservedCheckStates'],['Do not auto-rerun unknown dispatch']],
 ['repo-checks-validate','Validate required checks','Match exact required jobs and conclusions.',['Observed checks','Frozen required rules'],['RequiredCheckVerdict'],['Missing/skipped/failed required blocks']],
 ['repo-checks-atoms','Atomic check evidence','Verify each check and bound summary.',['Observed provider records'],['CiQualificationReceipt'],['Independent readback']],
],[
 l('repo-ci-identify','Locate exact workflow run','Read check run associated with candidate commit SHA.',['Repo ID','CandidateCommitSha'],['CiRunId'],['Exact commit and approved workflow']),
 l('repo-ci-required','Resolve required check names','Read branch protection/CI policy checks.',['RepositoryRulesPin'],['RequiredCheckSet'],['No omitted mandatory checks']),
 l('repo-ci-read','Read check conclusion','Read one actual check result and timestamp.',['CiRunId','RequiredCheckName'],['CheckConclusionReceipt'],['Succeeded only if observed']),
 l('repo-ci-qualify','Evaluate required checks','Confirm all required checks passed on candidate SHA.',['RequiredCheckSet','CheckConclusionReceipts'],['CandidateChecksVerdict'],['Fail, missing, unknown block'],['matrix-v5-572']),
])
const main=f([
 ['repo-main','Main promotion CAS','Promote exact approved candidate to main with non-force CAS.',['VerifiedCandidateRef','Owner reservation','RequiredCheckVerdict'],['MainPromotionReceipt'],['Expected main and exact tree']],
 ['repo-main-base','Confirm expected remote main','Re-read ref just before mutation.',['ExpectedMainSha','Repo identity'],['CurrentMainPin'],['Drift requires new review']],
 ['repo-main-lineage','Prove candidate ancestry','Verify candidate commit derives from current approved main.',['CandidateCommit','CurrentMainPin'],['FastForwardProof'],['No rewritten or unrelated history']],
 ['repo-main-write','Perform exact non-force update','Use existing approved provider operation only.',['FastForwardProof','ReleaseAuthorization'],['ProviderUpdateResponse'],['No bypass, force, or unrelated branch']],
 ['repo-main-readback','Atomic CAS and readback','Independently confirm remote target after provider response.',['UpdateResponse','ExpectedCandidateSha'],['MainCommitEvidence'],['Unknown response reconciled before retry']],
],[
 l('repo-main-recheck','Read current remote main','Fetch current canonical main ref.',['Repo ID','MainRef'],['CurrentMainSha'],['Exact expected parent'],['matrix-v5-551']),
 l('repo-main-ancestor','Verify fast-forward ancestry','Check main commit is ancestor of reviewed candidate commit.',['ExpectedMainSha','CandidateCommitSha'],['FastForwardVerdict'],['No rewritten history'],['matrix-v5-549']),
 l('repo-main-cas','Request non-force main update','Update main only from expected SHA to reviewed candidate SHA.',['ExpectedMainSha','CandidateCommitSha','One-use approval'],['RefUpdateResponse'],['Nonforce and no stale CAS'],['matrix-v5-552']),
 l('repo-main-post-read','Read actual main ref','Independently fetch remote main SHA after update.',['Repository ID','MainRef'],['ObservedMainSha'],['Equals reviewed candidate SHA'],['matrix-v5-555']),
 l('repo-main-tree-match','Verify promoted tree','Read main commit tree and compare exact approved manifest.',['ObservedMainSha','ApprovedCandidateTree'],['PromotedTreeReceipt'],['Same bytes; mismatch blocks deploy'],['matrix-v5-570']),
])
export const exactReleaseRepository=rows(b('repository','GitHub candidate and main promotion','Create verified candidate commit, pass CI and promote exact tree by nonforce CAS.',['Approved release reservation','Exact candidate manifest'],['VerifiedMainRevision or blocker'],['No main update before separate release authorization'],[candidate,checks,main]))
