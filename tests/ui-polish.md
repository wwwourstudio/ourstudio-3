# Integrated UI polish verification

Original main: 124313b0fae9f53d9f0fb40341e408025fece40f. Integrates the homepage and account-dialog candidates and retains the original desktop layout.

The browser checks exercise the actual production build locally, with outbound requests blocked. They cover homepage handoff (Dojo status GET only; no qualified planner), duplicate prompt prevention, logo/particle loader for initial and cached route transitions, isolated blocked Dojo runtime diagnostic, account dialog keyboard focus and return, phone sidebar/menu, all eight capabilities, hidden inspector/history focus, mobile generated website navigation (keyboard and touch), route change, standalone HTML navigation, and export without false publish status. Use `npm test && npm run lint && npm run build`, followed by `npm run test:browser` with Playwright and a Chromium executable/module available.

At 1440 × 900 the original and integrated Northline sample had identical header (1440 × 69), chat (403.1875 × 831), preview (1036.796875 × 831), and iframe (994.796875 × 707) geometry. Tested editor at 320, 390, 768, and 1440 widths.

Published links require owner-scoped server query; signed-out and unavailable are explicit rather than made-up counts. Export is not publish. Confirmed publish feedback requires a server-read comparison of the saved release owner, slug, title, version and site state; the exact comparison has unit tests. No actual authenticated account, Firestore publish, hosted public route verification, AI generation, payments, or deployment was exercised. This is not a qualification of the backend release gate, tenant isolation, or generated content accuracy.
