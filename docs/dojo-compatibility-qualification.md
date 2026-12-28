# Dojo compatibility qualification (draft; not production-ready)

Scope: exact OurStudio baseline `124313b0fae9f53d9f0fb40341e408025fece40f`; approved source-side adapter refers to canonical Axiom revision `c2cbb6109e4cbb66a634839ea9ac7df28638344c`. No credentials, private customer records, live model or external AI provider used.

## What this change proves

- Four capability families discoverable as **unavailable**: chat, site-builder, photo, video.
- All nine existing AI operation interfaces preserved, plus reserved chat/video routes: server rejects all eleven with typed nonexecution 503 before parsing body. Client uses a status GET only, never sends a prompt/image/project to unqualified generation. Misleading status cannot enable execution.
- No active Gemini SDK import or provider dependency in the application candidate. Manual tools remain present.
- Actual local verification with Node v24.24.0 and existing installed dependencies, no fresh install: TypeScript lint and Vite production build pass; 6/6 named test groups pass; Express loopback tests and actual production server entry serving the built shell pass. Test-only host override binds actual entry on ephemeral private IPv4 loopback.
- Exact patch replay plus byte comparison passed 12/12 changed source/test/experiment files. Live site, full browser visual tests, account isolation, real payments, publishing safety and live Axiom authentication have not been qualified. Do not merge as a working generative AI replacement.

## Reproduce

Use a clean disposable checkout at the draft revision and existing compatible dependencies.

```bash
npm run lint
npm run build
npm run test:dojo
node experiments/dojo-training.mjs /path/to/authorized/Axiom/integrations/website-orchestration-v1/plan.mjs /tmp/dojo-round1.json
node experiments/dojo-lookahead.mjs /path/to/authorized/Axiom/integrations/website-orchestration-v1/plan.mjs /tmp/dojo-round2.json
```

Both experiments check the canonical Axiom planner's exact Git blob `8a8cc594812141a3898c90b6dbae5e2450cc3cf5`. No extra model files are included or required. The tests use original synthetic graphs and independently check deterministic fixture results; they do not prove production site output.

## Method-evaluation receipts

| Check | Baseline | Candidate | Decision |
| --- | ---: | ---: | --- |
| Round 1 training, 80 fixtures, 36 weights | 378 verified fixture leaves | 383 | Candidate selected for exam |
| Round 1 heldout, disjoint 80 fixtures | 346 | 345 | Reject; 1 win, 78 ties, 1 loss |
| Round 2 fresh heldout, disjoint 80 fixtures | 362 | 376 | Research candidate only; 13 wins, 67 ties, 0 losses |

Round 1 heldout completed one fixture each. Round 2 bounded exact prerequisite-closed subset method completed zero whole fixtures in either policy under deliberately constrained budgets. Simulated cost 343800 vs 345500 ms; measured local aggregate wall 45.93 vs 51.23 ms in one run. Do not confuse synthetic effort or graph verification with real model performance. Neither candidate promoted. No model weights updated or Neo worker launched.

- Round 1 training corpus digest: `6699b5dd5e512c6523d8977b76772293415761c33c18162a429c6a0312f45024`.
- Round 1 heldout corpus digest: `e48ca116f8ec5aa74f99de5ad3fbf6435d379c4ceffe808069b04256fb932c4b`.
- Round 2 fresh heldout digest: `4a0e0262a351aa9f9159040b8a9133e22638bda901d7853dbc00bffb5a57d149`.

## Remaining gates

No verified private production Axiom endpoint or generalized learned chat/photo/video/site-generation capability exists for this adapter. Axiom's existing offline typed contract/fixture runner and synthetic loopback examples are not production authorization. Remaining: exact approved OurStudio registration and source-release manifest, independently authenticated/authorized transport, scoped operations and input schemas, budget/cancellation/idempotency and tenant isolation, independently verified capability-specific methods and receipts, then a new full end-to-end release gate. No fallback to an external paid model.

This draft is deliberately non-generative. Do not publish or promote based on a green synthetic bench alone.
