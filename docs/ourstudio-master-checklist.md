# OurStudio — Reconciled Engineering & Frontier-Design Master Checklist

Reconciled against `wwwourstudio/ourstudio-3` ref `7d25e300e3516d12acc841e0a0fc2270372efba9` (30 December 2026) and updated following the owner's explicit lift of the Codrops `HOLD` and full 22-section audit.
Keep `docs/ourstudio-staging-todo.md` as the narrow staging implementation tracker; this file preserves all 22 master sections without lowering any benchmark.

## 0. Evidence Rules
- `[x] LOCAL` — Narrow specified check passed locally. Does not claim real owner login, production authority, unrestricted model capability, or whole-site qualification.
- `[ ] PARTIAL` — Source seam, typed adapter, or fixture present; acceptance incomplete.
- `[ ] OPEN` — Required and not yet demonstrated by available evidence.
- `[ ] BLOCKED` — Known failure or missing qualified authority, runtime, or model capability. Kept honestly unavailable.
- `[ ] HOLD` — Preserved requirement; do not start paused/unapproved work.
- Model evidence reference: canonical Axiom `c2cbb6109e4cbb66a634839ea9ac7df28638344c`; frozen upstream `heads.json d6d49848…` / runtime `9aae6911…` (isolated fixed-head math/Rust/8×8 vision parity only — not installed in this workspace, no website/chat/source-graph qualification).
- No fake AI output, no external LLM fallback, no weakening tests, no counting assistant-authored code as Neo.

## P0 · 1. Product identity, architecture and visual benchmark
- `[ ] OPEN` — Coherent OurStudio website/app builder (homepage, project chooser, independently scrollable chat & preview, editor, true pages/slides, dependency graph, owner dashboard, genuine publishing).
- `[ ] OPEN` — Preserve `#101012` near-black monochrome benchmark, wordmark/logo, typography hierarchy, spacing, and original editor composition across all states and viewports.
- `[x] LOCAL` — Licensed local Kodchasan bold Latin wordmark established and measured against fallback.

## P0 · 2. Homepage and site selection
- `[x] LOCAL` — Shared one-row nonwrapping suggestions rail with native horizontal scroll, clipped-edge masks, keyboard reveal (320/390/1440 px).
- `[ ] PARTIAL` — Suggestion pills and collapsed typewriter derived from live context list without category guesses.
- `[x] LOCAL` — Working-site name disclosure and owner-chosen title preserve active draft.
- `[ ] OPEN` — Project selector reflects latest durable autosave, rename, deletion, reload, and multi-tab consistency; unknown site name remains explicit missing fact.

## P0 · 3. Both composer experiences
- `[x] LOCAL` — Single animated suggestion SVG while idle; focus removes decorative label while preserving accessible field label.
- `[x] LOCAL` — Equal 40×40 Enhance & Send buttons, single 900ms stroke pass on empty→nonempty, scoped inline Enhance with no fake generation.
- `[ ] PARTIAL` — Upward focus expansion, multiline, bottom toolbar, and attach picker.
- `[ ] BLOCKED` — General semantic/creative enhancement awaits a qualified Dojo website capability.
- `[ ] BLOCKED` — Legacy media Generate test (`tests/browser-prompt-enhance.mjs:62`) preserves `aria-label="AI image prompt"` while keeping generation honestly unavailable until a qualified model is installed.

## P0 · 4. Loader, navigation and first-run cinematic tour
- `[ ] PARTIAL` — Logo-only finite prepaint loader, reduced motion, no black flash.
- `[ ] OPEN` — Four optional first-run interactive chapters, deep-link phase/revision restoration, and zero ghost controls.

## P0 · 5. Responsive editor shell, accessibility and design quality
- `[x] LOCAL` — Historical five-pass desktop audit (1440×900: 69px header, ~403px chat, ~1037px preview) and six compact viewports.
- `[ ] OPEN` — Requalify integrated build across `320 / 390 / 768 / 1024 / 1440 / 1920` and landscape, mobile keyboard overlap, focus traps, contrast, and text scaling.

## P0 · 6. Canonical nested graph, atomic dependencies and shared components
- `[x] LOCAL` — Foundation module `src/graphIntegrityDiff.ts` separates containment (`parentId`) from prerequisite DAG (`dependsOn`), rejects cycles/duplicates/missing refs, and computes exact before/after leaf diffs.
- `[ ] PARTIAL` — Existing element graph, compiler, and capability registry cover bounded typed leaves, not universal open-ended site/code planning.
- `[ ] OPEN` — Full recursive first-failing leaf diagnosis, shared header/footer/DNA inheritance verification, and separated static/rendered/media/endpoint qualification.

## P0 · 7. Preview-first A/B creation and contextual questions
- `[ ] PARTIAL` — Initial prompt preview-first A/B pair (horizontal cinematic story vs. vertical conventional, not mere color swaps or fixed templates); signed-owner canonical equality/reload gate remains open.
- `[x] LOCAL` — New local previews render Home, offer, and Contact without bracket copy or generic demo alpine assets; generated requirement-review questions never mutate draft before owner action.
- `[ ] BLOCKED` — Context-menu **A/B AI Builder** remains honestly `Unavailable` (`aiPairAvailable={false}`) and `/api/ai/edit` stays `503` until a qualified Axiom website/source-graph head and trainer exist. Never label deterministic presets as AI/Neo.

## P0 · 8. Site DNA / brand identity — integrated parent dependency
- `[ ] OPEN` — **Owner correction:** No standalone mandatory Brand Kit workflow or duplicate questionnaire. Preserve working swatch/type/radius/logo controls inside integrated **Site DNA**, evolving through the site graph and targeted missing-fact questions only.
- `[x] LOCAL` — Focused near-black lightbox with white visual specimen, keyboard/Escape/no overflow, and exact quoted rename updating durable name and visible text brand while keeping headline and published link unchanged.
- `[x] LOCAL` — Verified signed-in owner atomic CAS + readback save wired for Brand Kit / Site DNA approval (`src/ownerBrandKitCommit.ts`, matching `saveVerifiedOwnerName`). Guest local save path preserved intact; unverified/conflicted/stale sessions fail closed with draft unchanged.
- `[ ] OPEN` — Follow-up: retire standalone mandatory Brand Kit prompt/questionnaire in favor of unified Site DNA evolution.

## P0 · 9. Actual editor interactions and reusable motion/component structure
- `[x] LOCAL` — Exact quoted headline/subtitle edits, 6-digit hex color edits, footer edits without iframe reload, drag/resize persistence, and measured about-text overflow repair.
- `[ ] OPEN` — Full multi-page/slide reordering, direct scene nav, component-level typed style/motion/asset editors, and undo/history parity.

## P0 · 10. Owner account, profile, Google identity and lifecycle
- `[x] LOCAL / STAGING CONFIG` — Staging Google-only sign-in; synthetic verified-owner guest→owner handoff and logical sole-site deletion tested in emulator.
- `[ ] OPEN` — Real authorized staging Google login, cancel/sign-out/expired token, multi-tab handoff, enrolled-device biometrics (future), and protected singleton non-deletability verification.

## P0 · 11. Owner-scoped private storage, backup, recovery and memory
- `[x] LOCAL` — Foundation module `src/archiveVerification.ts` enforces two distinct `storeId` copies restoring identical SHA-256 bytes prior to eviction/cleanup.
- `[ ] PARTIAL` — Guest local storage, synthetic verified-owner CAS/readback, and historical chat roll-up (cloud 100-message / 8MB cap documented).
- `[ ] OPEN` — Encrypted local AES-GCM archive/outbox, two-copy real restore tests, cross-device recovery, and segmented durable chat archive.

## P0 · 12. Real universal owner dashboard, customer sites and app functionality
- `[ ] OPEN` — Customer-owned Firebase/data/permissions, real visitor vs. owner role separation, and independently qualified forms/catalog/orders/bookings/checkout/payments.

## P0 · 13. Protected real OurStudio source project — singleton Super Admin
- `[ ] BLOCKED` — Requires server-verified Super Admin identity and enrolled device; deny-only default intact.
- `[ ] PARTIAL` — Descriptive engineering graph projection with pins/hash checks; no private source/graph/tokens exposed in public bundles.

## P0 · 14. Axiom installed INSIDE the website
- `[ ] BLOCKED` — Target architecture: **Rust/WASM + WebGPU** bundled inside the site using visitor CPU/GPU (no desktop prerequisite, no external AI fallback).
- `[ ] OPEN` — Exact actor hierarchy: **1 Matrix controller → 1 logical Dojo (JEPA) per site → 1 base Neo → scoped short-lived Neo instances** per graph leaf. Only Dojo communicates with user and Matrix; Neo returns independently checked internal notes.
- `[x] LOCAL` — Additive fail-closed `/api/axiom` foundation router (`GET /api/axiom/status`, `POST /api/axiom/frontier`, `POST /api/axiom/instance-descriptor`), strict browser client, and expanded `AxiomFoundationDisclosure` with honest `Unavailable` / `Not installed` / `Opt-in` flags.
- `[ ] BLOCKED` — `server.ts` mounts `/api/private-dojo` without authority config (`503`); `firebaseDojoStagingTransport.ts` has no caller. No `heads.json`, `.wasm`, or WebGPU loader installed in this workspace.

## P0/P1 · 15. Real browser hardware, budgets and distributed execution
- `[x] LOCAL` — Foundation module `src/deviceCapabilityBudget.ts` probes synchronous browser signals and bounded fail-closed WebGPU adapter status to compute conservative resource budgets.
- `[ ] OPEN` — Real Rust/WASM CPU vs. WebGPU numerical parity, physical device frame-time benchmarks, and consented optional distributed leases/budgets.

## P1 · 16. Cinematic motion, normalized scroll story and visual quality
- `[x] LOCAL` — Immutable MIT-pinned **Organic Ink** (`Codrops-Ink-Shader`, `c6cf6c17…`) and **Kinetic Type** (`museum-of-motion`, `74352d38…`) are now directly previewable in the regular builder's **Motion & shader** inspector via `ReviewedMotionPanel` with explicit opt-in WebGL2 compute consent, contrast ≥ 4.5:1 guard, reduced-motion pause, and static fallback. Zero pinned renderer bytes modified.
- `[x] LOCAL HISTORICAL` — Bounded genie image-scroll effect and tiny silent scroll-video pattern.
- `[ ] OPEN` — True horizontal cinematic vs. vertical story choreography, unified idle/scrub/settle poses, single shared RAF scheduler, and measured physical GPU/codec benchmarks (no 4K60 claim without hardware evidence).

## P1 · 17. Images, video, graphics GPU, voice and other media
- `[ ] BLOCKED` — General image/logo/video/voice generation unqualified; only default-off 13 KB `conditional-diffusion-m1-v2` geometric raster weights exist (non-photorealistic, SHA-256 verified). `MediaStudioPanel` surfaces honest inline notices on Generate/Edit tabs.
- `[ ] HOLD` — No copyrighted music reproduction/reconstruction, unauthorized third-party assets, or background microphone capture.

## P1 · 18. Codrops curriculum inventory, Awwwards references and real Neo learning
- `[x] HOLD LIFTED` — Owner explicitly lifted the Codrops `HOLD` on 30 December 2026 to resume planning, metadata governance, and verified motion surfacing.
- `[x] INVENTORY METADATA RECORDED` — Exact counts encoded in `src/codropsCurriculum.ts`: 26 pages (`25×44 + 37`), 1,137 distinct live card IDs, **261 tutorial-linked cards**, 258 distinct tutorial URLs, 1,066 code-icon cards, 1,134 code-icon-or-download cards, **208 `github.com` links** (missing creators: 2; omitted CodeSandbox query: 1; unavailable admin path: 1). Archive ZIP SHA-256: `97945b11af6d16dde57ef24377894d227eb0cb75859b52fc593686a3f87bfa5b` (not yet uploaded to workspace).
- `[x] PROVENANCE RECORDED` — Recovered v2 17-record / 295-node catalog SHA-256 `08d211ce878072d7930d90239c1af31ea96d06559e7ffff282d80cd983b813c7`: 4 scoped original CPU kernels (*Ghost Trails*, *Architecture Pixel*, *cursor field*, *Square Lens*) kept distinct from learned completion; 13 reference-only; separate shape-aware ASCII candidate not silently folded into v2.
- `[x] LOCAL` — `src/codropsCurriculum.ts` enforces per-card unique `cardId` and `instanceId` (26 page shards are logical groupings only, never 26 active instances), DAG acyclicity, missing-prerequisite rejection, and fail-closed license/runtime gates (unverified/CodePen/Webflow/unavailable records stay `reference-only`).
- `[ ] BLOCKED` — Actual 261-record archive file and a qualified Neo website/tutorial/source-graph trainer/runtime are not yet present in this workspace. Zero assistant-authored demos may be labeled as Neo-learned output.
- `[ ] OPEN` — Per-record creator/license review, fixed train/test/held-out split, deterministic baseline, independent scoring, negative controls, fresh-task transfer, and retained error/rejection history.

## P0 · 19. Publishing, real owner hosting/data/domain/HTTPS and rollback
- `[x] LOCAL` — Stable brand/durable site-name slug proposal and compact right-side publish flow tested in synthetic browser flows.
- `[ ] BLOCKED` — Customer-owned hosting, DNS, TLS, real endpoints, independent HTTPS readback, and rollback require explicit owner provider credentials and staging readback.

## P0/P1 · 20. Comprehensive acceptance and release discipline
- `[x] LOCAL` — `firebase-blueprint.json` synchronized with `firestore.rules` (`ProjectV2` / `private-project-v2`, immutable `ProjectSnapshot`, legacy read/delete-only subcollections, and default-deny `/published/{slug}`). `firestore.rules` deployed cleanly.
- `[x] LOCAL` — Private review attachments moved out of Vite's static `public/assets/aistudio/` into `docs/review-attachments/` so they are excluded from public production builds (zero files deleted).
- `[ ] OPEN` — Repeat full acceptance with exact source SHA, locked dependencies, TypeScript/native checks, compiled browser suites across `320–1920px`, real owner auth, staging readback, and screenshot holdouts.

## 21. Verified Local Checkpoint Index
- `tsc --noEmit`: pass (0 errors) prior to this batch.
- `npm run test:dojo`: 6/6 pass (11-operation `503` pre-parse boundary intact).
- `npm run test:advisory`: 6/6 pass (pinned `plan.mjs` + template SHA-256 intact).
- `tests/verifiedMotion.test.ts`: 3/3 pass (immutable Organic Ink & Kinetic Type source pins intact).
- `tests/aistudio-sync-boundary.test.ts`: pass (quarantined files and removed public audit PDF absent).
- Native unit suite (`tests/*.test.ts`): 257/257 pass prior to `tests/codropsCurriculum.test.ts`.

## 22. Ordered Engineering Closeout
1. Keep exact source pins, Dojo `503` boundary, advisory SHA-256, and quarantine intact; verify `ReviewedMotionPanel`, `codropsCurriculum`, and expanded Diagnostics disclosure.
2. Reconcile **Site DNA** (remove mandatory standalone Brand Kit step while preserving swatch/type/radius/logo controls and adding verified-owner CAS + readback save) and verify preview-first horizontal-vs-vertical A/B reload equality.
3. Move private screenshots/notes out of `public/assets/aistudio/` before any public deployment.
4. Close real owner staging lifecycle, encrypted local backup/two-copy restore, protected singleton OurStudio source authority, and customer-owned hosting/DNS/TLS/rollback.
5. Ingest the actual 261-record Codrops archive and v2 17-record/295-node catalog when supplied, classify licenses, and wire the real **Rust/WASM + WebGPU** Axiom runtime and qualified learned Neo heads with held-out scoring.
