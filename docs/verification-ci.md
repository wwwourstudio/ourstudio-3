# CI verification gate (review candidate)

The source-verification workflow runs on pull requests against main and on main pushes, with read-only repository contents and no provider credentials, secret references, pull_request_target, publish or deployment step, external runtime activation, artifact uploads or scheduling. It verifies the proposed merge commit or exact main revision. It does not create, maintain or configure a real Firebase, Render or AI service. Source only until an owner-reviewed PR is merged; no hosted workflow has been triggered by this preparation.

## Required checks

- GitHub-hosted Ubuntu 24.04 environment, exact Node 24.24.0, official immutable checkout/setup-node action commits (resolved from their official v6 tags), no persisted Git credentials or automatically restored package manager cache.
- Exact package-lock installation with dev dependencies, Node version asserted, npm version reported. The runner image/installed system packages are not frozen byte-identically; actions and Node are pinned.
- `npm run lint` (TypeScript), then `npm run build` (normal production Vite artifact).
- `npm test` includes all current and later committed `tests/*.test.ts` tests. These include local owner/auth, project/release, graph and Firebase authority fixtures. Existing `npm run test:dojo` uses production entry on an explicitly intercepted loopback listener and checks unqualified routes fail closed; `npm run test:advisory` and `npm run test:compiler` qualify bounded local planning/compiler only.
- The two existing explicit script-style fixture tests are also required: `node --import tsx tests/firebase-dojo-staging-transport.test.mjs` and `node --import tsx tests/private-dojo-staging.test.mjs`. They use synthetic owner/scope and local database/loopback, not real Firebase provider identity; private staging writes synthetic draft/receipt files only to the disposable test checkout, not uploaded or committed.
- A failing source pin, fixture, install, type or build fails the job. Do not hide the failure, skip named tests or update hashes without independently qualifying the new source. PR29 independently requalified the exact bounded private worker source; any future source pin drift must fail this gate rather than be hidden. Re-run against the final proposed merge.

Official action pins:
- https://github.com/actions/checkout/commit/d23441a48e516b6c34aea4fa41551a30e30af803
- https://github.com/actions/setup-node/commit/249970729cb0ef3589644e2896645e5dc5ba9c38

## Separate browser qualification

The existing browser scripts depend on Chromium/Playwright external to the current lockfile; some require `CHROMIUM_EXECUTABLE`, `PLAYWRIGHT_MODULE` or `CHROMIUM_MODULE` with differing contracts. They are deliberately **not** represented as passing CI. Keep the measured local browser suite as a distinct evidence requirement until a reviewed change adds a locked browser harness, exact browser revision and per-script route fixtures, with no actual provider calls and no secrets. Then add a separate job. Real Firebase authentication/Firestore rules and Render/provider/release evidence remain separate, owner-authorized staging checks.

The standalone staging source in this aggregate adds required actual Vite mode/manifest and standalone HTTP fixture scripts. They run last because the build replaces the disposable dist directory; fabricated public identifiers only, loopback HTTP only, no external service. Residual cache, engineering graph and durable claim unit fixtures are included by npm test. No branch protection setting changes in this patch.
