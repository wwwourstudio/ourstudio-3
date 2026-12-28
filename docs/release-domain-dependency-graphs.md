# Reusable verified design release and optional domain graphs

Base PR9 909657773a0ab9a823984fc4b7ed3c46e827fbf3. Isolated source candidate: not mounted in production or connected to a provider. No account grants, live data, service costs, DNS changes or registration. Existing runtime stays disabled without configured authority.

## Release / design rollback

The existing gate now exposes its exact qualification as a separate, nonpublishing function: owner, immutable version and manifest, plan completeness, demo-module prohibition, required leaf/endpoints/responsive checks, renderer/recipe/connector identity, artifact and receipts. It retains its original direct wrapper, with an additional historical artifact hash equality check on rollback. A changed renderer must reproduce the previous artifact exactly or rollback blocks.

The orchestration graph declares reusable ordered dependencies:
1. Verify authenticated owner.
2. Load approved target, exact provider connector and expected current deployment pointer.
3. Qualify exact private revision using the existing gate; no client claims.
4. Stage immutable design bytes and persist private journal with exact artifact, provenance, stage and target identities.
5. Obtain server-verified owner confirmation for publish OR rollback, exact run, expected live pointer, release/artifact and expiry.
6. Activate once with transactional authorization, journal/confirmation consumption, scope and stale checks. If provider response is lost, remain unknown. Never repeat a possibly committed activation.
7. Independently read provider pointer and public artifact bytes; only exact equality yields confirmed. Unknown retries only this readback. Changes to target, grant or revision require new preparation and review. A failed attempt cannot promote stale receipts.

The actual adapter must persist an attempt atomically before activation and never claim rejected unless it knows no side effect occurred. A provider cannot atomically transact an external deployment with a database: use a durable intent/activation/reconciliation journal and idempotent provider operations; unknown means readback-only. No provider adapter is configured here. The graph's private run includes author-linked metadata; never return it to public clients. Only sanitized status and separately scoped, approved preview data should be exposed. Rollback re-points a verified design artifact; it never restores customer, orders, inventory, payment, analytics, messages or other business records. Schema or data migration is a separate capability requiring its own checks and approval. The local test uses a fake port, not a real provider.

## Optional domain branch and preview

Platform publication does not depend on custom domain readiness. Preview requires an owned configured preview hostname, exact artifact and private authenticated or explicitly shared expiring access grant. Actual preview authentication, revocation and access enforcement are separate provider activation requirements.

Publish panel (one simple optional section after release checks): **Use free platform URL** / **Connect existing domain** / **Buy a domain**. No automatic purchase. Buy: search available name, current upfront amount/currency/term and renewal price disclosed, review customer registrant identity and auto-renew choice, explicitly confirm quote, then approved registrar adapter registers. Record settlement only from provider, with exact registry ID and receipt; if response unknown do not repurchase, reconcile. Managed DNS can be offered for a new purchased name with consent; existing domain stays at its registrar and DNS provider if feasible. Keep ownership and transfer access with the customer. No card details, personal registration data or secrets in graph exports.

Existing domain: after explicit owner authorization, generate exact scoped provider record plan with copyable DNS instructions; opt-in provider-authorized connector can update only those reviewed records. Preserve other records and email/MX, unrelated TXT, subdomains and nameservers. No blanket takeover. For existing traffic, use provider-supported non-disruptive verification and cutover. DNS propagation pending, certificate pending and verification pending are unobtrusive separate wait states. Never call a verified domain ready until ownership confirmed, routing verified, certificate active and exact deployed artifact readback verified. Unsupported record challenge patterns must fail closed pending adapter qualification.

First registrar candidate is OpenSRS reseller; actual commercial terms and customer registration obligations need approval. No price promises. Firebase or Cloudflare for SaaS can provide custom hostname/SSL lifecycle, subject to configuration, availability and plan terms. Certificate issuance and DNS propagation are not guaranteed instantaneous.

Official sources:
- https://firebase.google.com/docs/hosting/custom-domain (ownership, DNS, SSL and existing traffic setup)
- https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/domain-support/hostname-validation/ (hostname, DNS and TLS readiness separate)
- https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/start/getting-started/
- https://opensrs.com/domains/pricing (wholesale tier pricing, registration/renewal, DNS and white-label storefront)

Tests: focused release/domain, existing release gate and staging fake transport; includes auth denial, revoked grant, tampered stage, stale manifest, explicit owner/rollback confirmation, lost-response readback-only, unchanged business fixture; domain quote/renewal, wrong owner, unrelated DNS, ownership/DNS/SSL/exact release and preview grants. Actual provider/credential/rules/registration/SSL remain unqualified.
