import {branch as b,leaf as l,releaseId,rows} from './exact-release-v2-types'
const identity=b('identity','Release identity and authority','Resolve the one owner and exact project before any publish operation.',['ReleaseIntent.v2 {owner,project,candidateDigest}'],['ScopedRelease.v2 or admission blocker'],['No authority from prompts, graph records, or other sites'],[
 b('identity-session','Authenticated owner session','Bind current principal and project scope.',['Current authenticated session','Requested project'],['Principal scope pin'],['Unknown or revoked role blocks'],[
  b('identity-principal','Principal admission','Check identity and request origin.',['AuthContext.v2'],['Authenticated principal'],['No tokens persisted in receipts'],[
   b('identity-token','Credential boundary','Verify identity using the existing scoped verifier.',['Opaque session reference'],['Verified token claims'],['Never expose bearer credentials'],[
    b('identity-token-verified','Session validation','Check verified claims and expiration separately.',['Credential verifier response'],['Claim verdict'],['Revocation and expiry deny'],[
     b('identity-token-claims','Claim verification operations','Resolve principal claims by independent provider read.',['Verifier output'],['Claim evidence'],['No inference from display name'],[
      b('identity-token-claim-checks','Atomic session checks','Extract only minimal release-safe information.',['Verified token response'],['Owner identity and role verdict'],['Each check has its own evidence'],[
       l('identity-verify-issuer','Verify token issuer','Validate issuer against approved provider identity.',['TokenClaim {iss,aud}'],['IssuerVerdict'],['Exact configured issuer and audience']),
       l('identity-verify-owner','Verify owner identity','Match verified UID to requested owner.',['VerifiedPrincipal.uid','ReleaseIntent.owner'],['OwnerMatchReceipt'],['UID equality; no email-only inference']),
       l('identity-verify-role','Verify release role','Check current authorized release role.',['Verified principal claims','Project role policy'],['ReleaseRoleVerdict'],['Role and owner project exact']),
       l('identity-verify-freshness','Verify session freshness','Check current expiry and revocation.',['Session claims','Current verifier timestamp'],['SessionFreshnessReceipt'],['Expired or revoked blocks']),
      ]),
     ]),
    ]),
   ]),
  ]),
  b('identity-project','Project scope','Choose exact protected or project-local route.',['Verified owner','Project identifier'],['ProjectScopeReceipt'],['No cross-site inheritance of accounts'],[
   b('identity-project-route','Resolve scope route','Select the corresponding source and release authority.',['Project registry'],['Owner/project routing pin'],['Super Admin privilege does not grant other projects release'],[
    b('identity-project-owner','Owner project record','Verify the authenticated owner controls the target project.',['ProjectOwnershipRecord'],['Owner project evidence'],['No sample site or fallback project'],[
     b('identity-project-policy','Scope policy','Confirm protected/system or site-local classification.',['Project record','Scope policy'],['Exact scope classification'],['Only approved system site can access protected source'],[
      b('identity-project-claims','Scope claim checks','Check each route and namespace.',['Scoped project identity'],['Scope proof'],['No ambiguous identity'],[
       l('identity-system-scope','Verify protected system site','Resolve OurStudio system source only under dedicated owner claim.',['ProjectId','Dedicated owner UID'],['SystemScopeVerdict'],['Exact system project and owner']),
       l('identity-subsite-scope','Verify site-local project','Match site to its authorized owner account.',['SiteId','Verified owner UID'],['SiteScopeVerdict'],['No central OurStudio provider credentials']),
       l('identity-isolate-history','Verify history scope','Bind candidate and archive owner namespace.',['Candidate owner scope','Project namespace'],['HistoryScopeReceipt'],['Owner digest and project exact']),
      ]),
     ]),
    ]),
   ]),
  ]),
 ]),
 b('identity-target','Target registry','Bind repository and expected release target without disclosing credentials.',['Scoped project','Approved provider records'],['ReleaseTargetPin'],['Exact approved repo/main, host/site/domain'],[
  b('identity-target-repo','Repository authorization','Resolve approved repository and narrow provider grant.',['Repository connection record'],['RepositoryGrantPin'],['No broad personal credentials or cross-site repo'],[
   b('identity-target-repo-install','Installation scope','Read the exact configured app installation/repository grant.',['Owner connection','Repository ID'],['Repo authority proof'],['Grant limited to selected repo'],[
    b('identity-target-repo-check','Grant qualification','Verify target and operation permissions.',['Provider metadata'],['Grant verdict'],['Unknown scope blocks'],[
     b('identity-target-repo-claims','Provider claim verification','Separately check mandatory claims.',['Repository grant claims'],['Minimal permission proof'],['No credential values in receipt'],[
      b('identity-target-repo-actions','Atomic repository checks','Pin exact release repository.',['Repo provider response'],['RepositoryScopeReceipt'],['No name-only match'],[
       l('identity-repo-id','Verify repository identity','Read canonical repository ID and owner.',['Approved repository ID','Provider repo metadata'],['RepoIdentityReceipt'],['Exact immutable ID and owner'],['matrix-v5-540']),
       l('identity-repo-grant','Verify installation grant','Match repository to owner-approved grant.',['Installation ID','Repository ID','Provider grant record'],['GrantMatchReceipt'],['Selected repo only'],['matrix-v5-541']),
       l('identity-repo-permissions','Verify minimum release permission','Test required specific create/check/push rights without writing.',['Provider permission metadata','Operation contract'],['PermissionVerdict'],['No unrelated repository access'],['matrix-v5-542']),
       l('identity-repo-main','Pin expected main ref','Read current canonical main SHA.',['Repository ID','Main ref'],['MainRefPin {commit,tree}'],['Remote readback exact; no force'],['matrix-v5-543']),
      ]),
     ]),
    ]),
   ]),
  ]),
 ]),
])
export const exactReleaseIdentity=rows(identity)
