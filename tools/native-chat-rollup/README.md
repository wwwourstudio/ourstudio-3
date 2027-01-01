# Native chat-history rollup (CPU leaf)

A deterministic, in-process Rust library for an authorized owner-local adapter. It does **not** authenticate users, expose an endpoint, open a file or IndexedDB, start a service, modify a source tree, publish, or contact a provider. The existing native Neo IPC admits only qualified teacher/source-replacement contracts; it does not yet admit chat-history rollups. This crate provides the core, not a claim that that connection is running.

## Contract

1. The trusted adapter authenticates the current owner/project, pins an immutable archive revision and obtains the exact ordered metadata and expected archive digest from the authoritative snapshot. Raw message bodies are not part of the index. Evidence carries IDs, scope/revision and digests; the caller is responsible for their actual verification. `Recorded verification reference` is not a new verification or live release.
2. `RollupIndex::new` rejects invalid scopes, duplicate IDs, noncontiguous or incorrect record counts, missing evidence for claimed verified events, cross-owner or cross-revision evidence, altered archive digest, and excessive record/evidence/metadata size. Retain latest 24 entries, ordinary threshold 80, protected threshold 40. An associated run is grouped and stays visible unless terminal compile and no outstanding review are present. Untraced historical text has no inferred execution state. All run events including the originating request must share its validated run reference in the adapter.
3. `plan(Cursor)` returns ten existing original IDs, positions and digests at a time. The cursor is tied to the precise index digest. The adapter fetches those originals only, checks current authority, then calls `build_page`; the library validates exact owner, position, IDs, text digests and total original byte budget. The resulting page is bounded readable excerpts and recorded evidence references, not the raw transcript. Technical text stays hidden in excerpts.
4. `build_reconstruction` is separate and should be invoked only on an explicit owner copy request. Its output quotes the exact bounded page requirements, requests and replies and includes recorded revision and evidence references. It is inert reference text, explicitly tells the receiver to verify the current graph and not publish automatically, and never executes or sends a command. Retain and recover originals via the original adapter, not through a mutation here.
5. Every output is deterministic, scope/snapshot bound, length-prefixed SHA-256 fingerprinted, and `production_authorized: false`. Error variants do not include private text, raw owner IDs, tokens or filenames. Raw originals are held only in the caller-supplied bounded page; the library performs no logging. This is an evidence-based projection, not a learned model or arbitrary prose summarizer.

## Limits and parity

- 10,000 metadata records and 8 MiB charged metadata; at most 16 evidence refs per entry, identifiers at most 200 bytes.
- Ten originals per page, 16 KiB per original and 96,000 bytes aggregate. More than 32 requirements rejected. Oversized originals remain recoverable by the authoritative UI, not truncated into a false exact prompt.
- Digests use SHA-256, UTF-8 and domain-specific tags. Each field is prefixed with an unsigned 64-bit big-endian byte count; numeric fields themselves are unsigned 64-bit big-endian. Original digests bind scope, identity, ordinal, actor, request, reply and ordered requirements. The archive binds ordering, outcomes, evidence and exact revision references; index digest includes selected indices. This protocol requires a qualified adapter to map browser archive receipt/digest formats; the browser reference and Rust library have not been connected or parity-qualified end to end.
- No GPU, external model, new service or provider writes. The Rust crate is separate from the wgpu/Metal native teacher so existing authority is unchanged.

## Reproduce

With Rust and cached `sha2` dependencies already installed:

```sh
cargo check --offline --locked
cargo test --offline --locked
```

Tests cover scope/revision isolation, stale cursor and archive, missing/duplicated records, digest tamper, active/review/recent retention, stable pagination and reconstruction, byte budgets, and technical text disclosure boundary. No real user transcript is used.

## Optional owner-local transport (source candidate)

`chat-rollup` reads a bounded `OSCR1` binary frame on stdin and returns only 64 bytes: independently computed index digest and operation content digest. It never accepts paths or command arguments and produces no transcript logs. Plan requests include only metadata, summary/reconstruction requests only the exact selected page originals. Reconstruction strings use deterministic JSON quoting, including control characters and Unicode. The Node adapter rejects anything other than the independent matching digest pair, pins the executable before and after execution, and kills on request closure, deadline or elapsed lease. It returns browser-compatible reference output only after native parity verification.

The optional `startOwnerLocalProtectedSource(..., {chatRollup: createNativeChatRollup(...)})` mount reuses the existing loopback and exact-origin protections, optional paired bridge, dedicated verified owner auth, and an enrolled unexpired device lease. It requires the actual current protected source revision and rechecks identity, device lease and source before delivering results. It is **not** mounted in hosted admin routes or the teacher-only native listener. There is intentionally no startup config, service install/restart, or live browser wiring: the owner operator must separately qualify and opt into the pinned executable and the frontend's archive adapter. This route is restricted to `system:ourstudio`; ordinary site owners are not routed through the dedicated Super Admin owner.

The receipt labels `archiveAuthority: client-supplied-scoped-evidence`: native parity proves the projection of authenticated caller-supplied snapshot bytes, not independent authority over the original encrypted archive. It does not establish that historical work was published. No original record is changed or retained by the transport. The independently tested browser-compatible protocol is in `src/nativeChatRollup`; the existing editor rollup remains its fallback and is not automatically connected by this source-only candidate.

To verify with the already installed local Rust/Chromium toolchain, build `cargo build --offline --locked` in this crate, and run the isolated `tests/native-chat-rollup-bridge.mjs` fixture from the repository using the existing Playwright/Chromium executable paths. This fixture starts only ephemeral localhost listeners with fake owner/device identity and synthetic messages and blocks all external browser requests.

### Browser-native selection (default remains browser)

The protected editor can now make the optional local request when its existing owner-local connection is established. `localChatRollupFetch` accepts only the exact rollup status/operation paths, uses the fixed loopback origin or the existing explicitly paired OurStudio origin, rejects redirects, and never falls back to a relative remote URL. A metadata-free status GET proves the configured pinned executable, exact current protected source revision, authenticated owner digest and unexpired enrolled device lease before any archive metadata is constructed. Ordinary site history does not use this dedicated owner transport.

The browser hashes the existing authenticated local transcript to an immutable metadata-only snapshot; historical text without a source reference is marked `historical-unpinned`. Native plan eligibility must exactly match the existing browser historical indices (count and selected IDs); a mismatch falls back without sending page originals. Only a verified native plan allows ten selected exact originals to reach the fixed loopback service. The browser independently recomputes the plan/summary/reconstruction result, wire and content digests, then checks the actual receipt and executable pin. The index is cached only while the same scoped dialog is open; subsequent pages reuse it while rechecking capability and lease. A reconstruction is separate and only requested by an explicit Copy action. The UI labels native verification only for the matching page and receipt. Revocation, disconnect, expiry, mismatched pin/source/archive/evidence, oversized data, or missing service immediately remains on the existing browser summary. No archive is changed, no claim of publication or independent archive authority is created.

`tests/browser-native-chat-rollup-ui.mjs` exercises the actual shared summary component against a pinned real Rust executable with an isolated fake owner/device runtime. It confirms capability-before-content, selected-page-only originals, native receipt and text, explicit copy request, revoked/denied/unconfigured/mismatched pin or eligibility, one native operation per next page, and zero native requests from an unpaired remote origin. The fixture substitutes only the fixed local origin with its ephemeral loopback address; outside traffic is blocked. This does not install or configure the actual owner's service.
