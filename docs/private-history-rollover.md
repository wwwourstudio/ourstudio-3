# Bounded private history rollover (review-only dependency recipe)

Firebase remains primary. The existing maximum of 100 versions, 100 messages, 200 immutable snapshots, 800 KB per snapshot, 120 KB manifest and 8 MB aggregate is unchanged. This feature does not write to the live cloud pointer or remove history.

The shared `prepareHistoryArchive` captures the **full source** and exact Firebase base, ordered history, rollback pointer, messages, content digest and expected bounded manifest digest. For suitable count-driven overflow it proposes at most 80 recent versions and 80 recent messages, preserving the current rollback target even when older than that window. If the candidate exceeds any configured byte budget it refuses, preserving source intact. The dependency graph is part of the digest-bound artifact, not a dispatch or completion receipt.

- Prepare exact scoped archive and proposal.
- Independently derive and validate full restored source and candidate, including all history bytes and scope.
- Explicitly call `openOwnerDrafts().saveHistoryArchive` to add the immutable archive in a separate encrypted IndexedDB database (no existing draft migration). Local archive storage is bounded (four immutable archives per owner/device and 128 MB encrypted archive payload total); exhaustion refuses new archives and never removes older copies. Repeated identical archives are read rather than overwritten; the method returns only after fresh read/decrypt/digest/restore verification. `loadHistoryArchive` restores for review, never publication.
- Explicit portable JSON export/file read for owner-controlled transfer; the file is **not encrypted** by this export function. No automatic upload, Drive grant or native file access occurs. Encrypted browser storage is same-origin/profile-bound, not independent native or Drive backup.

Outstanding prerequisites: expose receipt and owner-visible restore/review controls; enroll an authorized second independent owner machine or Drive destination with portable encryption/recovery; bind both actual independent restore receipts and explicit rollover approval to the exact source; re-read Firebase base and verify CAS result before updating the bounded active pointer. No Firebase history deletion/storage reclaim is implemented. Existing immutable staging rules do not authorize deletion; reclaim requires independently reviewed backend/rules and separate approval. All restore results explicitly set `promotionAllowed:false`.

Verification: `node --import tsx --test tests/private-history-archive.test.ts` and `node --import tsx tests/browser-private-history-archive.mjs` (synthetic local-only Chromium IndexedDB/AES-GCM; existing optional Playwright and Chromium path environment variables).
