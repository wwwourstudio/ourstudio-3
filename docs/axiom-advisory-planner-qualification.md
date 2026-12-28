# Axiom website advisory planner (qualified bounded deterministic pilot; no generation)
Base: OurStudio 165adcca6a82102e7376521813c77a1a556fd1df; canonical Axiom c2cbb6109e4cbb66a634839ea9ac7df28638344c.
This narrowly enables the same-origin typed planning/questionnaire operation, not the unsupported general-language/website builder. The existing Dojo source adapter remains the sole AI-facing capability boundary. Gemini is not restored. There is no general model, external inference, browser worker execution, HTML generation, approval/build, medical advice, patient data access, transaction, publishing, real-site verification, or model training.

## Exact source admission
`src/server/axiom/plan.mjs` is byte-identical to canonical Axiom `integrations/website-orchestration-v1/plan.mjs`, Git blob 8a8cc594812141a3898c90b6dbae5e2450cc3cf5.
`src/server/axiom/saved-templates.json` is the generated, source-pinned service/catalog topology from isolated saved-graph qualification, SHA-256 24764711b682dc1162e2213b0531e0427540ca0d90101c284d05fc4a024e7d7d. That bounded local host used exact Axiom planner/evidence-frontier/site-contract/SQLite registry; 1,605 assertions, 96 complete + 96 incomplete heldout synthetic cases, 336 vs 768 cold changed leaf recipes. Full reproducible private package: Axiom-saved-website-graphs-qualified-synthetic.tar.gz SHA-256 43a1c3f72740124a47989e58d963ef007a95fb22b4676807e65f8354c4a0eaca; no private data, no model weights.
The app only imports the pinned advisory planner after the byte checks and uses template topology to derive required question fields and bounded frontier. This is a qualification of a deterministic proposal method, not a trained neural or general-purpose graph synthesizer. Real private saved-graph persistence remains a separate trusted host candidate; this app route does not persist customer facts or invoke it.

## User/runtime contract
Only explicit tightly bounded clinic/doctor, service business and product catalog categories auto-detect. Unrecognized/compound prompts ask the category; no speculative intent inferred. The existing chat questionnaire gathers exact public name, offered services/products, contact channel and visual brand. No assumed facts or raw patient information. Required unknown/Skipped and inappropriate delegation repeat the exact missing question, carrying prior answers locally. Explicit creative-delegation permitted only for brand. A selected category or answered field is owner-supplied reference, not an independent fact proof. No invented business details.
Browser sends only typed category, advisory auto/review phase, field names and salted opaque per-call references (salt and raw text never transmitted by this route). No site state, photos, chat history, raw prompt, answers, keys or external provider call. Do not collect confidential data in the existing chat. Response is either clarify or planning-complete with limited receipt/stages: scope, required-inputs, advisory-frontier, generation (always unavailable). No graph, cache, arbitrary node IDs or source data exposed. The receipt digest is not a cryptographic signature or real-site proof. Final chat says advisory only and cannot offer Approve & Build; preview remains empty/manual editor unchanged.
`/api/ai/status` keeps all runtime capability families unavailable and advertises a separate exact `planAdvisory` descriptor only if both pins verify. Default enables only this bounded in-process proposal; set server env `OURSTUDIO_AXIOM_PLAN_ONLY=0` to disable. Pin mismatch/file error disables it. `/api/ai/plan` accepts closed 4KB advisory inputs only; `build`, `add-module`, `edit`, `fix-leaf`, `expand-graph`, media, chat, video and all other generation remain unavailable. This is not authenticated customer graph-storage or a production security review.

## Reproduce tests
Node 24.24.0, existing copied compatible dependency tree (not a clean dependency install); existing peer conflict and large-chunk warning remain.
```sh
npm run lint
npm run build
npm test
npm run test:dojo
npm run test:advisory
CHROMIUM_EXECUTABLE=/absolute/path/to/chrome npm run test:advisory-browser
```
Loopback actual production entry browser, no planner fixture/mocked HTTP results, blocks every external origin. Doctor prompt → four questions → skipped required contact asked again → prior answers carried → advisory complete, no iframe/build, no leaked raw values, no page errors. Unknown prompt → category selection → next explicit questionnaire. Existing disabled-mode boundary tests maintained, all other operation denials tested. No production deployment or third-party call.
