# Dojo → scoped Neo dependency execution

`src/neoDependencyDag.ts` provides the deterministic, bounded DAG runner. Dojo owns the plan; a node keeps one stable logical Neo ID within its canonical owner/site binding. Each new physical execution has a distinct request ID. Ready independent nodes are admitted up to the device cap, and successors consume only verified child notes and receipt digests. A worker failure or unresolved required leaf blocks its successors; unaffected branches continue. A verified observation is not proof that the observed dependency is repaired.

## Site integration

```ts
const scope = await bindSiteNeoDagScope(site, projectId, revision, owner)
const plan = planSiteNeoDag(site, scope, {mode: 'repair', nodeIds: exactDependencyIds})
const result = await runSiteNeoDependencyDag(site, plan, {
  projectId, revision, owner,
  isCurrent: () => activeOwner() === owner && activeProject() === projectId
    && activeRevision() === revision && activeSnapshotDigest() === scope.siteDigest,
  signal, onOutcome, onWorkerStart,
})
```

The wrapper takes one existing local Matrix lease and runs one disposable `siteNeoDependencyDag.worker` for each admitted node. Each worker receives the exact leaf snapshot (only three scalar style values for eligible repairs), scope, and previously verified child notes, not the full site. Dojo independently checks the closed scalar repair against the actual graph using the existing `fixDependencyNode` contract. Parent notes collapse child findings/patches; conflicting or regressing patches cannot create a candidate. No model/provider calls, customer-data assumption, publishing, or automatic write occurs. A candidate is returned only for a completed independently checked **static** graph; rendering, owner-approved commit, and release are separate.

`report.complete` means the selected node executions were verified, not that every site dependency is solved. `requirementsComplete` is false for unresolved findings, failed nodes or unqualified candidates. `escalations` identifies the actual missing dependency, its disposition, exact owner-input question where recorded, and neighboring verified receipt digests. Dojo must decide the next planning/creative move and ask an owner only for actual required data. Current adapters do not claim learned inference or creative generation.

Use `decomposeNeoDagFailure(plan, report, failedNodeId, scopedChildren)` for a genuine decomposition. It retains the original objective and its logical Neo ID; only adds namespaced prerequisite children. Run the new plan with `previous: report`. Exact unaffected receipts are independently reverified and reused without launching workers, while the failed objective still has to qualify. A successful diagnostic alone never upgrades an unresolved repair to success.

Limits: at most 64 DAG nodes per tranche, up to 4 bounded concurrent workers (device admission may use fewer), 128 KiB per atomic payload, 10-second node deadline, 60-second run deadline. The runner reports observed live workers and actual disposable requests rather than claiming unmeasured hardware throughput. `onOutcome` delivers the precise node result for a local queue/UI; no worker is spawned for a blocked successor. Scope change cancels admitted work and prevents candidate assembly.
