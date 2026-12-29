# Dependency Map sidebar to-do

User requested a compact vertically linked to-do list in the dependency map sidebar, not the Publish panel. The existing properties panel is retained and the toolbar's To-do action opens a second view in the same sidebar. The Publish UI is unchanged.

The list is a pure, current dependency graph projection: direct errors and warnings before neutral active checking, one entry per direct node rather than counting rolled-up ancestors. Current static-clear terminal leaves are folded by default; the label does not imply verified production behavior, publishing, actual generated media or working services. The only observed active check is current signed-in cloud sync. A historical failure remains colored according to its direct issue until the actual graph changes. Current project/tree changes automatically regenerate the list; no persisted status, timer-based progress, or fake fixes.

Selecting a task navigates the current exact node path and properties. It does not start a repair or mutate site/release state. Existing scoped review/Fix/restore/retry controls remain the action boundary. Lists are incrementally disclosed in groups of 30, not truncated. Real monochrome focus/underline and reduced-motion behavior preserved. Narrow sidebar stacks and scrolls independently; the To-do mode can use a taller narrow stack for readability.

## Reproduce

- Node 24.24.0, exact locked npm install, `npm run lint`, `npm test`.
- `node --import tsx --test tests/map-todo.test.ts`.
- `PLAYWRIGHT_MODULE=<installed playwright module> CHROMIUM_EXECUTABLE=<existing Chromium executable> node --import tsx tests/browser-map-todo.mjs`.
- Existing `tests/browser-map-card-polish.mjs` and `tests/browser-map-action-routing.mjs` should run with the same isolated browser executable and zero external requests.

Local synthetic baseline d75fafe81933aa6e00d8d6b075cc6e9857faf4b5. Three projection checks pass. Actual Chromium at 1440x900, 390x844 and 320x568 verified current direct counts, red/amber status, folded clear nodes, exact account and responsive leaf select, existing responsive action, keyboard interaction, no horizontal document overflow, no browser exceptions or external POSTs. No real account, provider call, or production deployment.
