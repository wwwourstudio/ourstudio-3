import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildDependencyMap, buildDojoRuntimeDiagnostic } from '../src/dependencyMap'
import { DOJO_RUNTIME_NODE_ID, DOJO_UNAVAILABLE } from '../src/dojoCapabilities'
import { original } from '../src/builderData'

test('Dojo unavailable diagnostic is an isolated blocking editor-service dependency, not a customer-site leaf', () => {
  const diagnostic = buildDojoRuntimeDiagnostic()
  assert.equal(diagnostic.compiled, false)
  assert.equal(diagnostic.errorCount, 1)
  assert.equal(diagnostic.totalNodes, 2)
  const node = diagnostic.nodeMap[DOJO_RUNTIME_NODE_ID]
  assert.equal(node.status, 'error')
  assert.equal(node.issues[0].code, 'DOJO_RUNTIME_UNAVAILABLE')
  assert.equal(node.issues[0].message, DOJO_UNAVAILABLE)
  assert.equal(diagnostic.parentMap[node.id], diagnostic.root.id)
  assert.equal(buildDependencyMap(original).nodeMap[DOJO_RUNTIME_NODE_ID], undefined)
})
