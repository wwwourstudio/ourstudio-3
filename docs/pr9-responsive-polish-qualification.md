# Independent PR9 UI/UX visual review

Base: exact integrated review tree 89ca3780a22275276d3e9c0524667bf05f379c32. Synthetic local projects only; no accounts, deployment or provider/payment calls.

Actual 1440 / 390 / 320 viewport runs showed three specific defects on the no-draft mobile path: required question context was clipped in a small chat dock while a larger blank preview occupied the viewport; the redundant Created Untitled project toast covered the composer; and the dependency/implementation plan said build unavailable beside the actual bounded Approve & Build action. The 320px diagnostic footer also overlaid the responsive icon on truncated version/session text.

The narrow change:
- No-draft mobile chat receives the useful height, with a compact real blank-preview status. On a 320×568 viewport, header 65px, blank preview 104px, chat 355px, composer bottom 553px. On a 390×844 viewport, blank preview 132px, chat 603px, composer bottom 829px. Desktop retains 1440×69 header / 403.1875×831 chat / 1036.796875×831 preview. Diagnostic/map drawers keep their existing expanded layout.
- Remove only the redundant successful creation toast, clear stale notice before persistence, preserve actual blocked/error notices; mobile notices appear away from composer and can be dismissed. Undo remains available.
- Responsive diagnostic footer uses compact mobile version display with full label; count/status and version bounds do not intersect. Mobile diagnostic rows wrap message and actions.
- Current ready plan card and timeline display actual bounded **draft approval**. The final advisory server stage remains unavailable in its underlying evidence (unchanged data-status); customer display shows a separate amber approval-required state, never a green build check. Historic/unavailable plans remain advisory. No general generation or release claim. The artifact's mobile contents collapses by default, closes upon choosing a section and moves keyboard focus to its heading. Native modal Escape returns focus to trigger.

Verification:
- Independently on exact base: 6 full UI browser journeys across desktop/mobile, 3 index focus/attachments/site switcher journeys, actual context menu hide/show/delete and actual unavailable-release slideout passed.
- Actual patched browser: three 1440/390/320 doctor-planning journeys with real required questions, non-overlapping compose/diagnostics, bounded plan approval status, mobile TOC navigation/focus, exact approved local preview, no second portal, no raw owner answer transmitted. All passed. TypeScript / Vite production build passed. Full six UI and two artifact browser regressions passed after the substantive layout change. Final portal browser case passed actual hard/slow asset, GLSL and procedural warp, cached back/forward/reload/focus/ordinary editing. The portal regression records the actual inert logo-only cover in-page to avoid racing the bounded wait via multiple driver roundtrips; portal runtime unchanged.
- Existing 47 unit tests passed. No real private customer data, external provider, authentication, release or deployment were exercised. Screenshots are actual synthetic Chromium captures, not mockups.

No main mutation. Separate review patch only.
