# Private dependency queue

A dedicated, verified platform-admin account can open **Dependency queue** from the account menu. Every queue read and write uses the existing private admin token check, including the exact dedicated UID and platform-admin role. The default unconfigured production router denies access; it does not provision identity, a source runner, or a seed.

## Private host provisioning

A qualified private server may inject an owner-provisioned plan and an owner-only persistent store into its existing admin authority:

```ts
const workQueue = createAdminWorkQueue(seedBytes, expectedSha256, privateQueueFileStore(ownerOnlyStatePath))
const router = createAdminRouter({ ...qualifiedAdminAuthority, workQueue })
```

The seed must be the explicit private JSON graph from the owner and its exact SHA-256; no seed or private filesystem path belongs in the website bundle or source repository. The local state file must reside outside public and build output directories, under a server-only owner-scoped directory. This store is single-host; a multi-instance deployment requires a properly authorized transactional persistence adapter rather than shared local filesystem writes.

Imported historical statuses (`L`, `C`, `W`, `O`) are shown as history only; the importer discards supplied receipts. The actual new-task path creates a bounded deterministic dependency scaffold, checks its five-node graph in a disposable Node worker, independently compares the result with an exact input digest and dependency counts, and persists the task and structural-check receipt. This receipt only verifies graph structure. It is not evidence that project source was changed, a test passed, or a deployment occurred. No learned planner invocation is represented by this scaffold. The source/content execution and independent outcome-check nodes stay blocked until a separately authorized scoped runner is installed. The queue cannot execute arbitrary task text, shell commands, source writes, account changes, or deployments.
