# Homepage account, composer, and project menu polish
Base: 0c0df3352ef1a4055a0ae39df072cb2acb1c02c8 (PR14). Isolated candidate; merge with newer account semantics before release.

- Replace waving hand with a consistent line SVG head/shoulders; only a restrained short stroke reveal on focus/hover. Guest homepage login button and dialog-owned close share identical geometry and morph path; focus remains inside modal and returns to opener.
- Idle prompt types individual graphemes with a soft reveal, holds, fades and rotates through the same labels as focused suggestions. No screen-reader announcement of each letter. Respect reduced motion.
- Suggestions derive from selected saved project and exact revision, known checklist and saved scoped messages; no project means starter prompts. Source-local graph only; no AI/provider call or fabricated project status.
- Composer expands upward and smoothly collapses with a restrained white/silver focus rim. Real pending/submit state uses a colored liquid rim, never delays operations. Existing page loader remains the handoff.
- Compact homepage-only project menu uses available viewport height and scrolls internally, placing above if the space below is inadequate. Shared builder menu and shader untouched.

Qualification before final menu adjustments: production typecheck and build; four local context unit tests; real loopback Chromium 1440/390/320 account glyph, modal inert/focus restore, letter animation, reduced motion, composer geometry and grayscale focus rim; three-width home composer journey with two synthetic projects, exact once handoff and no index reply. No external/provider calls. Final menu qualification recorded separately in the test receipt.

Rebased on 91cfa572b972126af09fbe8449f69292fcfdde70 (PR15), retaining its account role/keyboard, install, and My Sites changes. Production TypeScript/build passed. Actual account/typing/motion and compact menu each passed 1440/390/320; 12 projects, width 248px, height 320px, actual 622px content scroll, within 560/568px viewport, selectable last item, Escape restores focus. Stable placeholder geometry observed on all three widths after intentional CSS transition completion.

Integrated independently qualified prompt enhancement affordance: existing compact controls across home, builder, queued prompt editor, admin and media inputs remain explicitly disabled until Dojo prompt transformation is qualified. No AI/generation or mutation from its activation. Exact merged candidate TypeScript/build, 99 automated tests (83 unit, six Dojo, six advisory, four compiler), actual three-width home composer, enhancement, account/typing, idle-alignment and compact project menu tests passed. No source/provider/deployment action.
