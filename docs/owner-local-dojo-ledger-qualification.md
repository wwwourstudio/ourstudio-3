# Owner-local Dojo receipt ledger (offline qualification only)

## Exact evidence and rejected baseline

Current recovery candidate base `a4490593cb36a5aed6501eada635d5f6a0464b7b`; canonical Axiom pin
`c2cbb6109e4cbb66a634839ea9ac7df28638344c`. Current vendored Axiom registry
`kits/axiom-site-dojo-runtime-v1/registry.mjs` Git blob
`6a545fc97c48ec0ff45cd92cb0d497504c3d2d5d` matches that pinned tree.
Its local research fixture uses a private SQLite directory, DELETE journal,
FULL synchronous commits, and BEGIN IMMEDIATE. It persists complete response JSON,
and its fixed synthetic worker dispatch occurs before the completion row is written.
It is not a general production runtime; we reuse the transaction pattern,
not its fixture authorization or storage of worker output.

The recovered DojoInstanceLedger in dojoJepaEngine.ts only uses Maps, caches raw
responses, binds the first manifest to a site without rechecking subsequent
manifest changes, excludes the manifest/revision/fork from request digest,
and silently evicts entries beyond 400. It is not restart-durable. The isolated
module here does not import or replace that engine or wire any routes.

## Proposed local contract

1. A trusted local host admits a fixed single owner/site/Dojo/Neo pair by
   opaque scope digests, supplies an explicit local qualification flag, and
   independently reads the *current* exact manifest/revision and source, Axiom,
   worker and verifier pins. A request may not supply storage paths or authority.
   Request IDs are opaque 256-bit values chosen and retained by the caller.
2. Reserve the exact request transactionally before dispatch. Include operation,
   input digest, fork digest, all scope bindings, and full source/worker/checker
   pins in the request digest. Store only a digest of a random lease, never its
   plaintext, and a unique bound instance digest. No timeout or eviction.
3. Only the host may invoke an independently qualified bounded result verifier.
   It must separately retain exact worker output in an owner-local durable
   artifact store and read it back before using complete. The ledger takes bytes
   and stores **only** their digest, independent verifier-evidence digest and
   full immutable receipt digest. No raw owner identity, prompt, site, result,
   environment credential or customer data is stored. The ledger must not be
   uploaded, and digest values are not a public privacy guarantee.
4. Complete under the matching current scope and matching one-time lease.
   Re-opening a completed request returns a receipt **only**, never bytes or a
   fabricated replay result. Reverify the exact independently retained bytes
   and evidence against the current scope via verifyReplay. A first request
   still running or a failed request stays held; no implicit retry, release,
   takeover, expiry or re-execution of ambiguous work.
5. Same-owner/same-site DB only; same request ID cannot change its input,
   operation, manifest/revision, fork or execution pins. A distinct current
   revision needs a new exact request and explicit host admission. The private
   directory/file and DB schema version are checked; unknown schema fails.
   Production process refuses to instantiate even with local fixture flag.

## Qualification boundary

Node 24.24.0 native SQLite: 9/9 synthetic tests passed, including actual child
SIGKILL immediately after committed reserve, independent child contention,
multiple reopen cycles, 401 additional reservations, rejected wrong lease,
owner/site/revision/manifest/fork/source/worker/checker/input bindings, stale
scope, corrupt receipt digest, verifier mutation/evidence mismatch, missing
authority and unsafe path. Test proves no literal synthetic private prompt,
output, owner/site name or plaintext lease in fixture ledger bytes. Strict
TypeScript checks passed for module and tests.

Execute from a checkout via:
`node --experimental-strip-types --test tests/ownerLocalDojoLedger.test.ts`.
No additional packages, model, network, GPU, account or provider activated.

These receipts are local integrity commitments, not signatures, proof of remote
authentication or production authorization. SQLite commits serialize reservations
within the same owner-local file; the injected current-scope reader and result
checker are trusted local ports, not authentication or cross-process consistency
proofs. Production integration must bind a qualification authority, actual
owner identity and site revision/manifest checks to its authoritative CAS;
separate artifact persistence/restore and verified highwater must be proven.
A malicious same-OS-user or full database rollback/rewrite is outside this
local corruption check. No distributed leases, automatic recovery after lost
lease, schema migration, global synchronization, or release authorization is
claimed. Existing in-memory ledger cannot be called durable until explicitly
integrated and independently qualified. Do not flip any runtime status on the
basis of these tests alone.
