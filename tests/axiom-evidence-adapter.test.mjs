import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import {
  getAxiomEvidencePins,
  evidenceFrontierEnabled,
  createPinnedEvidencePlanner,
  computePinnedClaimBinding,
} from '../src/server/axiomEvidenceAdapter.ts'
import { projectAxiomEvidenceSummary } from '../src/mapTodo.ts'
import { buildDependencyMap } from '../src/dependencyMap.ts'
import { createLocalBuildPlan, compileApprovedGraph, repairApprovedGraphLeaf } from '../src/graphSiteCompiler.ts'
import { encodePlanInputWithBinding, questionsFor } from '../src/plannerContract.ts'
import { runAdvisoryPlan } from '../src/server/advisoryPlanner.ts'

const h = (s) => createHash('sha256').update(s).digest('hex')

test('Axiom evidence-frontier adapter verifies exact pinned blobs and executes review/summarize', () => {
  const pins = getAxiomEvidencePins()
  assert.deepEqual(pins, {
    planBlobOk: true,
    evidenceBlobOk: true,
    evidenceShaOk: true,
    templateShaOk: true,
    valid: true,
  })
  assert.equal(evidenceFrontierEnabled(), true)

  const scope = {
    siteId: 'site_a',
    principalId: 'owner_a',
    dojoId: 'dojo_a',
    manifestDigest: h('manifest-1'),
  }
  const node = {
    id: 'header',
    kind: 'navigation',
    goal: 'header',
    claim: h('header-claim'),
    producer: 'neo_worker',
    deps: [],
    required: ['brand'],
    childOf: null,
  }
  const graph = {
    id: 'g_one',
    revision: 0,
    nodes: [node],
    premises: ['prem_brand'],
    checks: ['chk_header'],
    failures: [],
  }
  const binding = computePinnedClaimBinding(scope, graph, node, ['prem_brand'], [])
  const receipts = {
    prem_brand: {
      id: 'prem_brand',
      type: 'premise',
      premise: 'brand',
      outcome: 'verified',
      checker: 'owner_checker',
      artifact: h('brand-art'),
      siteId: scope.siteId,
      principalId: scope.principalId,
      dojoId: scope.dojoId,
      manifestDigest: scope.manifestDigest,
      graphId: graph.id,
    },
    chk_header: {
      id: 'chk_header',
      type: 'claim',
      node: 'header',
      binding,
      outcome: 'verified',
      checker: 'independent_verifier',
      artifact: h('header-art'),
      siteId: scope.siteId,
      principalId: scope.principalId,
      dojoId: scope.dojoId,
      manifestDigest: scope.manifestDigest,
      graphId: graph.id,
    },
  }
  const planner = createPinnedEvidencePlanner({
    registry: { snapshot: (t) => (t === 'tok' ? scope : null) },
    readReceipt: (id) => receipts[id] ?? null,
  })
  const reviewed = planner.review('tok', graph)
  assert.equal(reviewed.status, 'proposed')
  assert.equal(reviewed.action, 'review')
  assert.equal(reviewed.productionAuthorized, false)
  assert.equal(planner.review('wrong-tok', graph).status, 'rejected')
})

test('projectAxiomEvidenceSummary accurately reflects compiled and repaired local graph receipts', async () => {
  const q = questionsFor('clinic')
  const vals = ['Civic Clinic', 'Primary care visits', 'clinic@example.org', 'Clean blue and white']
  const binding = await encodePlanInputWithBinding({
    intent: 'new-site',
    phase: 'review',
    prompt: 'doctor website',
    answeredAssumptions: q.map((x, i) => ({ question: x.question, answer: vals[i] })),
  })
  const adv = runAdvisoryPlan(binding.input)
  assert.equal(adv.stage, 'planning-complete')
  const plan = await createLocalBuildPlan('proj-evidence-map', 0, adv.evidence, binding)
  const approval = { projectId: plan.projectId, baseVersion: 0, planSeal: plan.seal, explicit: true }
  const built = await compileApprovedGraph(plan, approval)

  const tree = buildDependencyMap(built.site)
  const summary = projectAxiomEvidenceSummary(tree, built.receipt, built.site.sourceKind)
  assert.equal(summary.mode, 'axiom-local-graph')
  assert.equal(summary.verifiedCount, 8)
  assert.equal(summary.totalCount, 8)
  assert.equal(summary.repairBound, false)
  assert.equal(summary.planSealPrefix, plan.seal.slice(0, 8))

  const damaged = { ...built.site, textOverrides: { ...built.site.textOverrides, 'about-body': '' } }
  const repaired = await repairApprovedGraphLeaf(damaged, plan, approval, 'about-body', built.receipt)
  const repairedSummary = projectAxiomEvidenceSummary(buildDependencyMap(repaired.site), repaired.receipt, repaired.site.sourceKind)
  assert.equal(repairedSummary.repairBound, true)
  assert.equal(repairedSummary.repairLeaf, 'about-body')
  assert.equal(repairedSummary.nodes.find((n) => n.id === 'content')?.state, 'repaired-local')
})
