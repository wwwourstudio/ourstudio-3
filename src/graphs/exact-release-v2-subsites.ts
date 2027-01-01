import {branch as b,leaf as l,flow as f,rows} from './exact-release-v2-types'
const project=f([
 ['subsite-project','Site-local release namespace','Run each project admin release under its own owner, not central Matrix provider account.',['AuthorizedSiteId','SiteOwnerScope'],['SiteReleaseScope'],['Project-local data and source isolation']],
 ['subsite-project-reference','Shared capability reference admission','Resolve approved Axiom workflow version without copying protected source.',['Site reference','Approved capability version'],['AuthorizedCapabilityReference'],['Read-only shared contracts; local owner release']],
 ['subsite-project-owner','Resolve site owner provider authority','Bind site repo, hosting and domain to its own connection.',['Site owner connection records'],['SiteProviderPins'],['No Nathan/system credentials on customer site']],
 ['subsite-project-release','Select site-specific release workflow','Confirm platform type and required release gates.',['Site type','Platform contract'],['SiteReleaseGateSet'],['Web/app/custom target distinct']],
 ['subsite-project-atoms','Atomic site isolation checks','Verify exact project identity and provider scope.',['Site-local release context'],['SiteIsolationReceipt'],['No cross-tenant adoption']],
],[
 l('subsite-owner-scope','Verify site owner','Match verified principal to authorized site ID.',['Owner UID','SiteOwnershipRecord'],['SiteOwnerMatch'],['Exact site scope']),
 l('subsite-capability-ref','Verify approved Axiom reference','Resolve exact shared capability version allowed for site.',['RequestedCapabilityVersion','ReferencePolicy'],['CapabilityReferenceReceipt'],['No privileged source access']),
 l('subsite-own-repo','Verify site-owned repository','Verify current selected site repository grant.',['SiteRepoConnection','Scoped owner'],['SiteRepoGrant'],['No central owner fallback']),
 l('subsite-own-host','Verify site-owned hosting','Verify selected site host provider/project/site target.',['SiteHostConnection'],['SiteHostGrant'],['No shared OurStudio Hosting target unless owner approved']),
 l('subsite-own-domain','Verify site domain binding','Read owner-approved site domain and hosting association.',['SiteDomainPin','SiteHostPin'],['SiteDomainVerdict'],['No registrar mutation']),
 l('subsite-platform-check','Resolve platform release requirements','Select site-local web/native/custom release contract.',['PlatformKind','QualifiedCapabilityVersion'],['PlatformGateSet'],['Unavailable platform explicit blocked']),
])
const privacy=f([
 ['subsite-privacy','Per-site private data boundaries','Preserve customer data and owner-owned endpoints during release.',['SiteScope','Current data policy'],['SitePrivacyEvidence'],['No transfer to Matrix or other customer']],
 ['subsite-privacy-config','Configuration and secret bindings','Resolve site-local secret references without exposing values.',['SiteConfigManifest','Owner SecretRef'],['CredentialUsePin'],['No raw credentials in graph/notes']],
 ['subsite-privacy-data','Database and storage scope','Verify each generated data connection and schema version.',['SiteDatabaseConnection','Schema policy'],['DataScopePin'],['No shared credential or destructive reset']],
 ['subsite-privacy-compatibility','Review persisted-data compatibility','Check data migrations, backups and disable-not-delete requirements.',['Prior deployed version','Candidate schema'],['DataCompatibilityVerdict'],['No unapproved data mutation']],
 ['subsite-privacy-atoms','Atomic privacy and safety checks','Validate each provider and persisted-data requirement.',['Provider/data policy record'],['SitePrivacyReceipt'],['No release if required check unknown']],
],[
 l('subsite-secret-reference','Verify site secret reference','Confirm secret handle belongs to selected project without resolving value into graph.',['SecretRef','SiteScope'],['SecretScopeVerdict'],['No raw token exposure']),
 l('subsite-data-connection','Verify site data connection','Read exact owner-selected database namespace metadata.',['SiteDatabaseConnection'],['DataConnectionReceipt'],['No other tenant database']),
 l('subsite-schema-compat','Check migration compatibility','Compare candidate schema contract to observed current schema.',['CurrentSchema','CandidateSchema'],['MigrationCompatibilityVerdict'],['Destructive changes require separate explicit review']),
 l('subsite-backup-check','Verify authorized backup readiness','Read actual owner-configured backup evidence when policy requires.',['BackupPolicy','BackupReceipt'],['BackupReadinessVerdict'],['No fake backup or paid provisioning']),
 l('subsite-disable-retain','Verify disabled feature data retained','Check candidate capability disable does not delete persisted records.',['Prior capability state','Candidate disable plan'],['DataRetentionVerdict'],['No auto-delete']),
])
export const exactReleaseSubsites=rows(b('subsites','Site-local owner publishing and isolation','Apply shared Axiom release contracts through each project’s own owner-approved repository, hosting, domain and data authority.',['Site-local owner release intent'],['Scoped site release evidence'],['No central credential sharing or cross-tenant release'],[project,privacy]))
