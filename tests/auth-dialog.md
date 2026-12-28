# Account-dialog regression checks

No real login, sign-up, password-reset transmission, customer account, or provider action is exercised by these tests.

Run `node --import tsx --test tests/auth-dialog-session.test.ts` for three deterministic session tests: current-session completion, close cancellation, and reopen isolation.

Run `npm run lint`, `npm run build`, then `node --import tsx tests/browser-auth-dialog.mjs` in a checkout with Playwright and a supported Chromium installation. The browser fixture serves built files over loopback and blocks all other network requests. It checks the input homepage and actual editor's account entry point, inert background, focus containment, initial and restored focus, Escape, signup navigation, cleared password on reopening, and desktop/390px/320px viewport behavior. Browser test dependencies may be installed in a throwaway checkout (`npm install --no-save --legacy-peer-deps playwright@1.66.1`, then `npx playwright install chromium`), or supply CHROMIUM_EXECUTABLE. The baseline Vite/esbuild peer-version mismatch remains a separate dependency issue.

This patch is limited to account-dialog interaction and asynchronous UI-session cleanup. It does not change provider authentication, tenant access policies, generated customer-site navigation, the editor inspector, public checkout, or publish behavior.
