# OurStudio login and account workflow audit

Baseline exact local integration tree `a2dbc9161ddb4d0d6a6caa3e956f371391b3e2a8` (`4c3361f`). This audit is source evidence and local offline browser tests, not a claim that production account sign-in, Firebase deployment or hosting was exercised.

## Recommended product boundary

- No login to see home, describe a site, answer clarification questions, build a qualified local draft, edit preview, create/reorder pages, or save/export a guest draft on the device. Ask for identity once users have something valuable, with a small non-modal chat reminder.
- Sign in to open My sites and Profile, sync private work across devices, import a guest backup, and view owned releases. Verified email is required by cloud write rules/release authority; check actual sync result separately rather than implying authentication equals successful save.
- Separate provider connection from identity. Google/GitHub login authenticates the account; it does not connect hosting, repository, database or a domain. Ask for provider permissions only at the appropriate action, after showing scope. Never copy guest projects into an account automatically. Explicit project backup export/import is the current supported transfer path.
- Publish only after owner identity, exact stored revision, server-side graph/evidence, real required endpoint checks, and deployment readback. Protected admin requires separate server authorization, not a client label or merely signing in. Public published sites should remain accessible without editor login.

## Current source census

| Operation | Current actual gate | Source |
|---|---|---|
| Home + guest draft | Guest identity null, safely loads guest-v2 store; neutral planning seed; no copied account projects | App.tsx App/WorkspaceApp, projectStorage.ts loadProjectsState/freshProjectsState |
| Local edit and save | Guest-only persistence checks no auth.currentUser; localStorage best effort, failure notice; browser storage isn't durable cloud backup | App.tsx persistGuestProjects and version effects, projectStorage.ts saveProjectsState |
| Sign-in/signup | Firebase SDK Google/GitHub popup and email/password; password reset, verification, profile name, password change, sign-out/delete SDK calls | firebase.ts, AuthModal.tsx |
| Scope change | WorkspaceApp keyed by UID, fresh private store, server-only owner query, UID checks after await, previous guest storage not loaded into authenticated account | App.tsx, cloudProjects.ts loadCloudProjects, projectStorage.ts |
| Private account read | Authenticated and owner-filtered Firestore get/list; profile self get; current rule source not production verified | firestore.rules |
| Private account writes | Verified identity required, immutable history snapshots + manifest transaction, owner checks, actual serverTimestamp | firestore.rules /projects and /users, cloudProjects.ts saveCloudProject and syncUserProfile |
| Explicit guest transfer | Guest export is private JSON; signed-in import requires current same UID, cloud hydration, valid bounded backup and acknowledged cloud transaction; creates distinct scoped project ID | App.tsx downloadPrivateBackup/importPrivateBackup, projectStorage.ts |
| My sites working | Same lifecycle workspace owner projects, no empty seed. Working never falsely claims a live release. Existing local project `updatedAt` is a time string/overwritten by active-state effects and cloud restore currently sets now; do not present as edited timestamp. Version and planning/cloud project status shown instead. | App.tsx, cloudProjects.ts, MySitesPage.tsx |
| My sites published | Release `/owned` returns authenticated authority-owned summary only; client confirms UID pre/post request, URL generated same origin from slug. State owner bound, errors remove rows. Published date shown only from date-like authoritative update label. Current summary has no project ID/revision digest, so do not match to draft by title. | releaseClient.ts, server/releaseRoutes.ts, MySitesPage.tsx |
| Repo connect | Firebase GitHub scopes only read:user and user:email; composer connection explicitly unavailable in this tree. Separate owner-authorized repository connector is required; no raw tokens in UI. | firebase.ts, ComposerAttachmentButton.tsx |
| Publish | Client modal gates compiled/responsive/signed-in and authority status; only exact revision identity sent. Server requires verified owner and checks stored manifest/version/provenance, graph, real endpoints, atomic commit/readback. Default without authority returns 503. Current demo dynamic modules are prohibited by releaseGate. | PublishModal.tsx, releaseClient.ts, server/releaseRoutes.ts, server/releaseGate.ts |
| Public render | Slug public endpoint returns only artifact fields, not private project/owner/history; client verifies artifact SHA. | releaseRoutes.ts, releaseClient.ts |
| Production deployment | Not proven here, no real Google/GitHub/hosting/domain transaction or authentication; staging authority explicitly pinned to approved owner/project/slug. | firebaseStagingAuthority.ts, server mount |

## Remaining login qualification and risks

1. Firebase SDK sign-in changes UID, which remounts WorkspaceApp and destroys old AuthModal session. Email signup's verification email and success-view logic occurs after async account creation inside that old modal session. This is a source-level lifecycle risk (not reproduced against real credentials); test real signup and route new unverified owner to verification consistently before declaring login qualified. Current verification send catches errors and may say link sent although send failed. Correct that independently and use a delivered/requested distinction.
2. Cloud profile and project write rules require verified email; account hydration sets `synced` before profile write and may report sync error on unverified identity. Separate identity confirmed, workspace loaded, verification required, and actual save acknowledged. Do not make a new user's protected read failure look like an empty successful account.
3. `updatedAt` working project metadata is unreliable due mount/update and read-time timestamps above. Use actual persisted server timestamp or committed version metadata when separately corrected; no fabricated last-edited shown.
4. Account deletion SDK deletes credentials only; source rules prohibit deleting user document and do not demonstrate a complete private-account data erasure. Do not equate credential deletion with data deletion. Establish re-auth + explicit policy, approved server-side cascading data handling and release checks before declaring complete account deletion.
5. Future qualification requires authorized separate test account(s), provider configuration, email verification/reset delivery, private cloud rules against two tenants, cross-device exact save/load, sign-out and restore, provider failure/permissions, intentional guest transfer, and verified backend publishing. No production identity/provider actions are performed by these tests.

## Local evidence

- TypeScript and production build pass.
- `browser-account-pages.mjs`: actual React UI rendering at 1440, 390, 320. Signed-in-looking Profile/account menu use an explicitly synthetic user without Firebase identity. Real MySitesPage rejects UID mismatch; MySitesContent fixtures exercise working and published row rendering, loading/error/retry, no stale links, action routing and responsive bounds. This is not signed-in production evidence.
- `browser-guest-save-reminder.mjs`: compiled app at all three widths, real local storage fixture; no home modal, exactly one guest save reminder, accessible sign-in dialog, explicit no-auto-transfer wording, Escape preserves draft. All external calls blocked.
- `browser-auth-dialog.mjs`: existing compiled-app focus trap, signup/signin navigation, password clear on close, 1440/390/320. Updated old home path to exact builder route; no provider requests completed.

## Follow-up: verified identity transition remediation (isolated patch)

The signup verification request now belongs to the owner-bound SDK flow, not the old guest dialog's lifecycle. The in-memory receipt contains UID and status only, is cleared on identity change, prevents duplicate in-flight sends, and cannot be updated by an earlier completion after a switch or logout/re-entry. New unverified identities mount a verify-only screen with sign-out available; private project reads/writes are held until the email is verified and a refreshed ID token is obtained. The UI reports successful *request*, not actual inbox delivery. An unsuccessful request remains retryable. If token refresh fails after the user record says email is verified, the gate remains retryable. Cloud profile sync acknowledgment is kept separate. Credential deletion is accurately labeled and requires explicit confirmation; the UI says no cloud project/history/release is automatically deleted and warns of possible loss of access. No account or data deletion was attempted.

Local qualification: four synthetic SDK tests cover remount before send, pending deduplication, failure/retry, cross-owner and same-UID stale completion. Actual AuthModal rendered in Chromium (synthetic identity, fixture-controlled SDK promise) exercises pending, rejected, confirmed request, retryable verified-email-but-unconfirmed-session, deletion warning/confirmation without executing deletion, at 1440, 390 and 320. All external traffic blocked. Production provider delivery, real login, token claim refresh and cloud rules still need an approved test account and environment.
