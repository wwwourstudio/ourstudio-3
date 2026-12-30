import test from 'node:test'
import assert from 'node:assert/strict'
import {
  bindAxiomInstancePair,
  createSiteInstanceReceipt,
  verifyUniqueSiteInstances,
} from '../src/axiomSiteInstance'
import { verifyReceiptEnvelope } from '../src/receiptEnvelope'

test('bindAxiomInstancePair creates unique 1:1 Dojo and Neo pairs per site and honest runtime flags', async () => {
  const host = await bindAxiomInstancePair('ourstudio-host', 'guest', 'ourstudio-shell')
  const siteA = await bindAxiomInstancePair('site', 'guest', 'site-a')
  const siteB = await bindAxiomInstancePair('site', 'guest', 'site-b')

  assert.equal(host.learnedRuntimeInstalled, false)
  assert.equal(host.externalLlmFallback, false)
  assert.equal(siteA.learnedRuntimeInstalled, false)
  assert.equal(siteA.externalLlmFallback, false)
  assert.notEqual(siteA.dojoInstanceId, siteB.dojoInstanceId)
  assert.notEqual(siteA.neoInstanceId, siteB.neoInstanceId)

  const unique = verifyUniqueSiteInstances(host, [siteA, siteB])
  assert.equal(unique.ok, true)

  const collision = verifyUniqueSiteInstances(host, [siteA, siteA])
  assert.equal(collision.ok, false)

  const receipt = await createSiteInstanceReceipt(host, siteA)
  const verified = await verifyReceiptEnvelope(receipt, 'codrops-dojo-handoff', 'guest/site-a')
  assert.equal(verified.ok, true)
})
