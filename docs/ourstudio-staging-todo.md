# OurStudio staging checklist

The OurStudio design and dependency audit defines the priorities. Checked items below were verified in Chromium against local builds. [Firebase staging](https://ourstudio-dojo-staging.web.app/) needs a separate deployment and readback.

## P0 · Composer and builder

- [x] Keep suggestions on one line in both composers. Fade only the edges with more content. Check horizontal scrolling and keyboard access at 320, 390 and 1440 pixels.
- [x] Hide the placeholder on focus. Keep the prompt editable after Enhance and require Send before building.
- [x] At 320, 390 and 1440 pixels, both composers use a single visible placeholder; empty Enhance matches Send's idle color; populated Enhance has one 900 ms sheen, not a loop or hover animation. Reduced motion stays static. Local Chromium only.
- [x] Check the four custom app suggestions. Sending Add Hero Subtitle or Add Footer Brand opens the matching editor. Sending Add Brand Mark or Complete Brand Kit opens the Brand Kit workflow.
- [x] Show the current draft’s publishing requirements with links to the corresponding checks.
- [ ] Deploy the reviewed build to Firebase Hosting and verify the served files, homepage, builder and loader on desktop and mobile.
- [x] Local editor fixture verifies three slow footer text edits with zero iframe navigation and unchanged scroll/element position; real drag and resizing persist exact transform/width through reload.
- [x] Fix measured about-text drag overflow from the dependency map only after exact diagnostics and full rendered checks. Current fixture repairs just the translation (renderer already clamps width), passes 15/15 page/width observations, preserves text/color, and saves exact private revision in guest and synthetic verified owner with reload. No arbitrary CSS or unsupported geometry automatically repaired. Full renderer still runs on structural/project/exit boundaries.
- [ ] Recheck media drag and drop, hover, focus, account transitions, project switching and long chat scrolling on staging. The legacy local media Generate test still times out locating its AI image prompt; composer-focused regression tests passed.

## P0 · Account and storage

- [x] Offer only Google sign-in on staging while GitHub and password sign-in are unavailable.
- [x] Test automatic current-editor guest-to-owner saving with a synthetic verified Google owner at 320, 390 and 1440 pixels: exact readback, reload, no duplicate/banner, failed copy and retry, original retained, mismatched owner blocked and two-tab claim race accepts exactly one owner. Local Chromium only.
- [ ] Verify the new automatic guest-to-owner handoff with the authorized Google account on staging. The owner confirmed the preceding builder and latest autosave; new handoff, recovery and backup restoration still require staging checks.
- [ ] Keep one Google sign-in provider for staging. Device enrollment, recovery and biometric authentication remain later work. Verify separate GitHub repository grants without enabling another sign-in provider.
- [x] Verify working-site name display, stable owner-chosen titles, compact site menus and accessible disclosure at 320, 390 and 1440 pixels (local Chromium).
- [x] Verify owner-only site deletion: confirmation cancel no-op, rejected attempt retains site, verified logical removal of the sole site, no resurrection after reload (local Chromium at 390 and 1440); exact-revision races, foreign-owner denial and retained history pass the pinned local Firestore emulator.
- [ ] Deploy reviewed staging rules and hosting, then verify ordinary owner site deletion without removing any real project during an audit.
- [ ] Finish the Profile and My Sites layout and verify connection-specific errors.

## P0 · Dojo and protected source

- [x] Run the pinned planner on the device for clinic, service and product catalog sites. Verify the plan against the server implementation, then approve, build, edit and reload with the network blocked.
- [x] Support exact quoted headline and subtitle replacements on the active page. Local CPU Neo executes the bounded literal edit through the four-step Dojo dependency graph; the owning app independently verifies scope and response before a single new version. Offline Hosting fixture confirms exact preview and receipt, reload, denied-worker no-op, and unsupported open-ended abstention; a synthetic verified owner fixture confirms private autosave/readback and retained guest bytes. This is not a learned model or unrestricted chat editing.
- [x] Exact generated outstanding-requirement review prompts ask for the current missing information and make no change before explicit input. Actual pure typed question, mixed/manual Hero Subtitle editor, and synthetic verified owner private save/reload pass. Stale/ambiguous prompt remains unchanged instead of becoming a broad model request.
- [x] Exact headline/subtitle six-digit hex color requests use the bounded typed CPU worker and independent renderer check. Actual offline browser verifies computed color, one style property/new version, exact receipt/reload, denied-worker prompt preservation and unsafe syntax refusal. Synthetic verified-owner browser confirms private autosave/readback with guest bytes unchanged. Does not certify full contrast or arbitrary CSS.
- [x] Exact quoted `Rename the site to …` requests update the durable draft name and visible header/footer text using local CPU Neo and independent renderer checks, while retaining headline, page paths, history and any public link. Guest static browser, synthetic verified-owner browser and official local Firebase SDK transaction verify exact name/receipt save, reload, failed-worker/save refusal, stale and foreign-owner denial. Custom logos or unsupported name syntax are not automatically modified.
- [ ] Install and independently qualify the canonical Axiom bundle on **each site**: one Dojo JEPA and one base Neo, with browser-local Rust/WASM CPU and WebGPU execution. No native companion prerequisite and no hosted AI runtime. The current bounded deterministic browser edits do not establish a learned canonical Neo model or general conversation.
- [ ] Qualify actual modeled chat, source and dependency graph head, including correct owner, current revision, consent, exact evidence and independent result checks. Do not imply release authority from model output.
- [ ] Tutorial inventory has 261 references, not 261 verified runs. Prioritize actual site testing, then real individual Neo-built runnable tutorial links and dependency graphs with raw evidence. No assistant-authored reconstruction or training status gallery inside OurStudio.
- [ ] Add the protected OurStudio source project only after server-verified admin identity and device authorization. Test source review, rollback and recovery.
- [ ] Verify CPU and GPU routing, capability checks and the repair workflow on the actual owner device.

## P1 · Design and publishing

- [ ] Verify the four-part first-run tour, skip, replay and returning-user behavior.
- [x] New local previews render actual named page roles without fake bracket/empty-slot copy. Historical generated A/B and compiled site fixtures render no demo alpine image or Northline fallback at 320, 390 and 1440 pixels; explicit user media retained in native tests. Approved local service/catalog/clinic plans build actual Home, offer and Contact pages with scoped navigation and approved text. Immutable private staging legacy compiler/verifier pins remain unchanged.
- [x] Show two actual locally verified first-draft compositions with original vector art before the contextual questionnaire. Guest Chromium verifies first previews/reload across 320, 390 and 1440, explicit mobile and empty-builder selection, retained historic no-demo behavior, and approved Contact edit/reload. Both fresh and interrupted synthetic signed-owner enhanced brief fixtures save the exact verified pair, reopen canonicalized owner records, and retain explicit B through another reload. This is deterministic browser composition, not generated photos or proof of general Neo generation.
- [ ] Keep Brand Kit within the broader Site DNA, alongside actual identity, content, appearance and motion; no mandatory separate design step.
- [ ] Complete owner-approved media and remaining functional custom app workflows beyond the layout preview.
- [x] Brand Kit opens a centered dark dialog with a white Brand DNA preview using the actual site title/brand and declared design tokens. Local Chromium at 320, 390 and 1440 pixels verifies keyboard tabs, Escape, no overflow, real button/radius/wordmark commits, original content retained, reload, and no external POST.
- [ ] Verify remaining reusable component editing, full-state contrast and undo on staging.
- [x] Publish link proposal uses actual public brand or durable site title, not revision/category labels. Local synthetic browser at 320, 390 and 1440 pixels verifies manual link preservation by owner/project, known existing-link review, no fake URL and no external publish or domain action.
- [ ] Connect customer-owned hosting, data and domain services. Verify live functionality, DNS, TLS and rollback before allowing publication.
- [ ] Continue the motion and design studies in the master audit.

## P2 · After the builder works end to end

- [ ] Verify distributed execution and encrypted backup restoration.
- [ ] Add owner-approved image, audio and video workflows.
- [ ] Qualify production access, builds, repairs and rollback before retiring the existing deployment.
