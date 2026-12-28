# Integrated OurStudio dependency planning timeline (candidate)

This draft combines the exact tested PR #4 tree `f31cc05750c0d77199d791ee92cc4b9c8af3be7e` (head `47dac582d394d2f74eacfa20b73d0c952535acc8`) and PR #5 bounded advisory planner (head `02b74f34ebfe02ac1cd70011ea62dd0b8490a429`) with the requested timeline + Create New flow. It is intended to supersede the overlapping PRs; do not merge all three blindly. It does not qualify a general model, full site generation or publishing.

## UI and flow

- Existing logo, SVG/particle route loader, input-only homepage and original editor geometry retained. First nonempty prompt creates exactly one neutral local draft and starts the actual planner while remaining on the homepage. No initial prompt is encoded in the URL.
- Small SVG timeline pulses only during an actual request. Fixed presentation stages are scope, required inputs, advisory plan and build. Waiting and blocked states stop animation, completed stages are shown only after validated source-pinned advisory response metadata. A ready **advisory plan** has three checked steps; generation remains unavailable. No website is generated and no release is marked ready. Reduced motion is honored.
- Existing questionnaire asks only required public details. Required questions cannot be skipped, no presumed first option. If unanswered, progress pauses; prior explicit answers carry across clarification rounds. Actual backend does not verify truth of customer assertions. No patient data.
- Only sanitized stage statuses are stored in customer chat; the reusable graph, node IDs, raw receipt digest, private source and cache are not exposed. The same-origin response admission is not a cryptographic proof. Local draft/marker restore after refresh without a duplicate planner request. The editor opens explicitly, preserving blank preview if no site exists; manual editor is explicitly available from unavailable or interrupted state. The last known exact blocked runtime diagnostic remains inspectable on reload and is never mistaken for a site-content defect.
- Create New from the site menu returns to clean initial input without creating a project or asking for a project name. The actual new project is created only on prompt submission. Existing site preserved. In-builder add-module planning uses the same timeline, but remains blocked until independently qualified; no fake graph or draft mutation.

## Qualification

Node 24.24.0, actual built React/Vite shell, real loopback Express runtime, real Chromium. All external requests blocked for browsing tests. Existing peer-dependency install workaround in PR #4 still applies; this combined work used the same isolated compatible dependency tree, no new runtime dependency or Gemini reinstall.

- `npm run lint` and `npm run build` passed. Existing Vite large cloudProjects chunk warning remains.
- `npm test`: 15/15 named unit checks, including malformed/mismatched/pending timeline projection gates, persisted state and existing home/auth/editor tests.
- `npm run test:dojo`: 6/6 named compatibility/actual server groups.
- `npm run test:advisory`: 6/6 source-pin, actual server, privacy-minimized typed request and tamper-blocking groups.
- `npm run test:browser` (three Chromium suites) passed: first-chat pending/blocked, refresh/manual handoff, no duplicate request, retained diagnostics, exact branded loader, mobile Create New, auth keyboard accessibility, original 1440/768/390/320 layout, navigation, export not publication.
- `npm run test:advisory-browser` passed actual doctor prompt → four required questions → receipt-backed completed advisory timeline → refresh → explicit editor. Mobile Create New returned home before new project, existing project reopened without request, unfamiliar prompt required category then clarification. In-builder Add Store showed working SVG then blocked; no POST/no site mutation. No external AI, no raw answer/prompt/site submitted, no preview fake, no page exceptions.

Browser fixture requests use synthetic business facts. This is not a live deploy, authenticated cloud-persistence qualification, general Axiom generation training, or a guarantee of arbitrary project graph correctness. PR #5's prior browser test exercised skipped required values returning as questions; combined UI removes Skip for required advisory questions rather than pretending those values are accepted.
