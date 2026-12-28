# Security Specification — OurStudio Builder

## 1. Data Invariants
1. Every `/users/{userId}` document can only be read, created, or updated by the verified user whose `request.auth.uid == userId`.
2. Every `/projects/{projectId}` document must have an immutable `ownerId` matching `request.auth.uid` on create and update, and cannot be listed or read by any other user.
3. Every `/projects/{projectId}/versions/{versionId}` and `/projects/{projectId}/messages/{messageId}` subcollection document requires the parent `/projects/{projectId}` to exist and belong to `request.auth.uid` (Master Gate).
4. All document ID path variables must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` characters.
5. All writes require verified email (`request.auth.token.email_verified == true`), strict allowed key sets (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update), bounded string/map/list sizes, and `createdAt`/`updatedAt == request.time`.
6. No email PII is persisted in Firestore documents.
7. `/published/{slug}` allows public `get` by exact slug for live preview links, explicitly disables `list` to prevent scraping, and restricts `create`/`update`/`delete` to verified `ownerId == request.auth.uid` with immutable `ownerId`/`slug`/`createdAt`.

## 2. The "Dirty Dozen" Payloads (All MUST return PERMISSION_DENIED)
1. **Unauthenticated read/write** on `/projects/p1` with `auth == null`.
2. **Unverified email write** on `/projects/p1` with `email_verified: false`.
3. **Identity spoofing** creating `/projects/p1` with `ownerId: "victim-uid"`.
4. **Owner reassignment** updating `/projects/p1` changing `ownerId`.
5. **Shadow field injection** creating `/projects/p1` with extra key `isAdmin: true`.
6. **Oversized ID poisoning** writing `/projects/${"a".repeat(200)}`.
7. **Oversized string poisoning** creating `/projects/p1` with `name: "x".repeat(500)`.
8. **Invalid timestamp** creating `/projects/p1` with client-supplied `createdAt: "2020-01-01"`.
9. **Blanket list scraping** querying `/projects` without `where('ownerId', '==', uid)` or querying `/published`.
10. **Orphaned subcollection write** creating `/projects/nonexistent/versions/v-0`.
11. **Cross-user subcollection read** reading `/projects/victim-proj/messages/m-0`.
12. **Unbounded array poisoning** creating `/projects/p1/messages/m-0` with `followUps` array length > 4.

## 3. Red Team Checklist
- Default-deny catch-all rule present first inside `match /databases/{database}/documents`.
- Zero `incoming()` / `request.resource` usage in `allow read` or `allow delete`.
- Every `allow list` explicitly evaluates `resource.data.ownerId == request.auth.uid` (or `if false`).
- Every `allow update` begins with `isValid[Entity](incoming())` and uses `affectedKeys().hasOnly(...)`.
- `/published/{slug}` contains zero email PII and denies `list`.

