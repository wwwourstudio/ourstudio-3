# Reusable capability registry — bounded isolated candidate

Base PR #6 exact tree 354cc66c05a617995224a2338812589ae9ed4db7. Added pure TypeScript registry and fixtures, not yet wired into the live editor, server, account storage, public releases, or canonical Axiom runtime.

## Six immutable recipe declarations

- **site-shell@1:** shared renderer / navigation / footer.
- **store@1:** actual existing catalog/filter/detail/cart/checkout-preview hooks; merchant order/settlement is an unavailable logical adapter, not a real endpoint.
- **booking@1:** actual existing selection/slot/validation/confirmation-preview hooks; merchant reservation/availability/receipt adapter is unavailable.
- **contact@1:** actual shared #contact footer anchor; declared email/phone via editor link override or contact form recipient must be explicit. Contact delivery is not implemented.
- **auth@1:** existing Studio owner Firebase Auth SDK methods (Google, GitHub, email/password), not generated-site customer authentication. Password/email only as transient secure-auth UI inputs, never saved into registry or chat.
- **database@1:** existing Studio owner Firebase Firestore paths and SDK operations, not merchant inventory/booking/customer records; authenticated owner recipe is explicit dependency.

Each leaf declares source scope, inputs, outputs, logical adapter, permission and evidence class (declared, demo-unconnected, unavailable). Exact version references, no guessed URLs, no API keys, no real provider calls. Shared prerequisites are bound by specific instance ID, owner and project context; this local scope check does not authenticate any actual person or grant production permission.

Definitions are frozen once; project instance parameter values are separate; one recipe can serve many parameter sets without duplication. Missing build inputs and multiple options return explicit question records; sole valid allowed option resolves automatically. Runtime input contracts remain transient and are not persisted. Store/booking business records are validated against exact typed fields; missing/invalid facts do not inject demo values. Custom catalog schema/edges are validated but not dynamically executed or loaded as user code. Structural compiler walks exact recipe and instance dependencies, rejects missing/circular/malformed/potential duplicate nodes, and returns separate production blockers. No leaf repair, registration or release is authorized merely by structural success.

The pure preview composer uses actual existing attachModuleToSite and documentFor source for explicitly provided store/booking records; never creates an assumed business or a new module over an existing route, marks preview-only and does not promote buildPhase. Contact/auth/database have honest declarations only. Removal plans require explicit approval of the exact current revision and dependent closure. Shared prerequisites remain unless themselves selected; dependent visible references disappear. Removed instances and exact module/override/link configuration are returned in private archive descriptors; no business record or cloud data deleted. Integration must persist archives locally or in independently authorized owner storage before exposing removal to real customers. No fake production binding; all Dojo leaf attachments remain unavailable until the exact operation has an independent receipt.

## Evidence

TypeScript and Vite production build pass, existing 20/20 tests (including five original registry groups), six Dojo and six advisory loopback boundary tests passed. Extended registry test rerun passes six groups, including 40 fresh distinct store/booking parameter sets (20 each), fixed recipe identities, rendered preview checks, malformed business data rejection and no runtime promotion. Actual source documentFor synthetic generated HTML, not a live browser or deployed customer service. No source deployment, main changes, credentials, real transactions or outside calls.
