# Scoped index composer candidate
Base: 84ba275cfdc311e6db446c24504c9e54b776ae35, tree 1a53d87a153b48c4f54149500cfe310daba6f569.

The existing input-first homepage and wave/wordmark remain. The small create-new action creates nothing until a new prompt is submitted. A project picker below the composer uses only the current owner or guest project's real identifiers. Published links are fetched only for the current authenticated owner, on demand, and separately displayed; the current release summary does not provide an editable project ID, so never infer one from title or slug.

The file button is shared with the editor and admits a bounded 10 MB image/video MIME allowlist on the index. It stages only a File in the current session; no attachment is sent to the planning endpoint. Switching the selected project clears the local file. Explicitly submitting into an existing site enters the exact editor and pre-fills the prompt (no unqualified automatic edit); media can then be placed explicitly. A new-site prompt follows the existing qualified initial planner, and staged media remains a local chip for subsequent editor placement. No media analysis is represented as qualified. Existing placement's asynchronous file processing is checked against the selected owner/project.

The suggested pills come from the selected current saved revision, installed module/registry state and latest message state. Two bounded, read-only questions can be answered locally from the exact project: recent changes, and outstanding verification requirements. Responses are session-only and scoped by project, not general conversation or evidence of deployment. Other prompts hand off to the actual editor. The actual planner run is the only source of Thinking/Stop behavior; a stage is never marked complete based on a timer.

After npm run build, run:
  CHROMIUM_EXECUTABLE=/path/to/chromium node --import tsx tests/browser-home-composer.mjs
  npm test
  npm run test:advisory-browser

The browser fixture creates two synthetic guest projects, verifies scope-specific history and pills, attachment rejection/staging, clearing on switch, legacy mixed-account storage exclusion, exact editor handoff without POST, new-project creation only on submit, actual pending animation, and one bounded plan POST at 1440, 390 and 320px. No real account, release, AI generation or paid service is used.

The initial candidate passed 40 unit tests and all three actual browser journeys before a temporary computer restart. This patch was reconstructed from exact prior executed commands and matching baseline blobs after the restart; qualification must be rerun on the reconstructed combined candidate. No original-byte comparison was possible.
