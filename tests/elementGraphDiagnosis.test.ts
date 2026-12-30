import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_DIAGNOSIS_DEPTH,
  diagnoseElementGraph,
  elementGraphReference,
  resolveInheritedProperties,
  verifyElementGraph,
  type ElementGraph,
  type ParameterInstance,
} from '../src/elementGraph'

function makeNode(overrides: Partial<ParameterInstance> & Pick<ParameterInstance, 'id' | 'definitionId'>): ParameterInstance {
  return {
    parentId: null,
    pageId: 'home',
    attributes: {},
    directText: '',
    inlineCss: '',
    sourceReferences: [],
    declaredStyle: {},
    parameters: {},
    ruleIds: [],
    childIds: [],
    browserValidation: 'not-measured',
    ...overrides,
  }
}

function makeNestedValidGraph(): ElementGraph {
  const definitions = {
    body: { id: 'body', tag: 'body', role: 'body' },
    section: { id: 'section', tag: 'section', role: 'section', parentDefinition: 'body' },
    card: { id: 'card', tag: 'div', role: 'div.card', parentDefinition: 'section' },
    title: { id: 'title', tag: 'h2', role: 'h2.title', parentDefinition: 'card' },
    badge: { id: 'badge', tag: 'span', role: 'span.badge', parentDefinition: 'card' },
  }
  const rules = {
    'r-body': {
      id: 'r-body',
      selector: 'body',
      condition: '',
      declarations: 'color: #f5f5f5; font-family: "Inter Tight", sans-serif; line-height: 1.5;',
    },
  }
  const instances = {
    root: makeNode({
      id: 'root',
      definitionId: 'body',
      ruleIds: ['r-body'],
      inlineCss: 'letter-spacing: inherit;',
      childIds: ['sec-1'],
    }),
    'sec-1': makeNode({
      id: 'sec-1',
      parentId: 'root',
      definitionId: 'section',
      elementId: 'section-hero',
      declaredStyle: { color: '#f5f5f5', fontSize: '18px' }, // color duplicates inherited #f5f5f5
      childIds: ['card-1', 'empty-div'],
    }),
    'card-1': makeNode({
      id: 'card-1',
      parentId: 'sec-1',
      definitionId: 'card',
      elementId: 'card-a',
      inlineCss: 'color: rgb(220, 220, 255); font-family: "IBM Plex Mono", monospace;',
      childIds: ['title-1', 'badge-1'],
    }),
    'title-1': makeNode({
      id: 'title-1',
      parentId: 'card-1',
      definitionId: 'title',
      elementId: 'hero-title',
      directText: 'Nested Heading',
      declaredStyle: { fontWeight: '700', color: 'inherit' },
    }),
    'badge-1': makeNode({
      id: 'badge-1',
      parentId: 'card-1',
      definitionId: 'badge',
      elementId: 'card-a', // duplicate elementId warning on same page
      directText: 'New',
    }),
    'empty-div': makeNode({
      id: 'empty-div',
      parentId: 'sec-1',
      definitionId: 'card',
    }),
  }
  return {
    recipe: elementGraphReference(),
    definitions,
    instances,
    roots: ['root'],
    rules,
    cssStatus: 'declared-rules',
    unmatchedStyleKeys: ['orphan-style'],
  }
}

test('diagnoseElementGraph traverses nested container trees and resolves inherited CSS properties', () => {
  const graph = makeNestedValidGraph()
  const report = diagnoseElementGraph(graph)

  assert.equal(report.structuralVerified, true)
  assert.equal(report.checked, 6)
  assert.equal(report.containerCount, 3)
  assert.equal(report.leafCount, 3)
  assert.equal(report.maxDepth, 3)
  assert.equal(report.definitionChainDepthMax, 4)
  assert.equal(report.errors.length, 0)
  assert.equal(report.failingLeafPaths.length, 0)
  assert.equal(report.productionBuildVerified, false)
  assert.equal(report.browserMeasurementsPending, 6)

  // Inherited CSS resolution check on deep leaf
  const titleSnap = report.inheritance['title-1']
  assert.ok(titleSnap)
  assert.deepEqual(titleSnap.definitionChain, ['title', 'card', 'section', 'body'])
  assert.deepEqual(titleSnap.resolved.color, {
    value: 'rgb(220, 220, 255)',
    sourceId: 'card-1',
    origin: 'inherited',
  })
  assert.deepEqual(titleSnap.resolved['font-family'], {
    value: '"IBM Plex Mono", monospace',
    sourceId: 'card-1',
    origin: 'inherited',
  })
  assert.deepEqual(titleSnap.resolved['font-size'], {
    value: '18px',
    sourceId: 'sec-1',
    origin: 'inherited',
  })
  assert.deepEqual(titleSnap.resolved['font-weight'], {
    value: '700',
    sourceId: 'title-1',
    origin: 'self-declared',
  })

  // Warnings capture redundant inherited style, root inherit conflict, empty container, duplicate elementId, unmatched style key
  const codes = new Set(report.warnings.map(w => w.code))
  assert.ok(codes.has('REDUNDANT_INHERITED_STYLE'))
  assert.ok(codes.has('INHERITED_STYLE_CONFLICT'))
  assert.ok(codes.has('EMPTY_CONTAINER'))
  assert.ok(codes.has('DUPLICATE_ELEMENT_ID'))
  assert.ok(codes.has('UNMATCHED_STYLE_KEY'))
  assert.equal(report.redundantOverrideCount, 1)

  // Single-instance helper matches deep traversal
  const single = resolveInheritedProperties(graph, 'title-1')
  assert.deepEqual(single?.color, titleSnap.resolved.color)
  assert.deepEqual(single?.['font-family'], titleSnap.resolved['font-family'])
  assert.equal(resolveInheritedProperties(graph, 'missing'), null)
})

test('diagnoseElementGraph catches cross-page children, duplicate edges, duplicate roots, and definition chain errors', () => {
  const graph = makeNestedValidGraph()
  graph.instances['title-1'] = { ...graph.instances['title-1'], pageId: 'about' }
  graph.instances['card-1'] = { ...graph.instances['card-1'], childIds: ['title-1', 'title-1', 'badge-1'] }
  graph.roots = ['root', 'root']
  graph.definitions.badChild = { id: 'badChild', tag: 'div', role: 'div', parentDefinition: 'missing-parent' }
  graph.definitions.cycA = { id: 'cycA', tag: 'div', role: 'div.a', parentDefinition: 'cycB' }
  graph.definitions.cycB = { id: 'cycB', tag: 'div', role: 'div.b', parentDefinition: 'cycA' }
  graph.instances['badge-1'] = { ...graph.instances['badge-1'], definitionId: 'section' } // expects body parent, found card

  const report = diagnoseElementGraph(graph)
  assert.equal(report.structuralVerified, false)
  const errorCodes = new Set(report.errors.map(e => e.code))
  assert.ok(errorCodes.has('CROSS_PAGE_CHILD'))
  assert.ok(errorCodes.has('DUPLICATE_CHILD'))
  assert.ok(errorCodes.has('DUPLICATE_ROOT'))
  assert.ok(errorCodes.has('MISSING_PARENT_DEFINITION'))
  assert.ok(errorCodes.has('DEFINITION_CYCLE'))
  assert.ok(errorCodes.has('DEFINITION_PARENT_MISMATCH'))
  assert.ok(report.failingLeafPaths.some(p => p.includes('title-1')))

  // Backward-compatible verifyElementGraph fails cleanly with exact shape
  const verified = verifyElementGraph(graph)
  assert.equal(verified.structuralVerified, false)
  assert.ok(verified.errors.length >= 6)
  assert.deepEqual(Object.keys(verified).sort(), [
    'browserMeasurementsPending',
    'checked',
    'errors',
    'productionBuildVerified',
    'structuralVerified',
  ])
})

test('diagnoseElementGraph guards root expecting parentDefinition and excessive nesting depth', () => {
  const depth = MAX_DIAGNOSIS_DEPTH + 3
  const instances: Record<string, ParameterInstance> = {}
  for (let i = 0; i < depth; i += 1) {
    instances[`n${i}`] = makeNode({
      id: `n${i}`,
      parentId: i === 0 ? null : `n${i - 1}`,
      definitionId: 'box',
      childIds: i === depth - 1 ? [] : [`n${i + 1}`],
    })
  }
  const deepGraph: ElementGraph = {
    recipe: elementGraphReference(),
    definitions: { box: { id: 'box', tag: 'div', role: 'div' } },
    instances,
    roots: ['n0'],
    rules: {},
    cssStatus: 'declared-rules',
    unmatchedStyleKeys: [],
  }
  const deepReport = diagnoseElementGraph(deepGraph)
  assert.equal(deepReport.structuralVerified, false)
  assert.ok(deepReport.errors.some(e => e.code === 'MAX_DEPTH_EXCEEDED'))

  const badRootGraph: ElementGraph = {
    recipe: elementGraphReference(),
    definitions: {
      parent: { id: 'parent', tag: 'body', role: 'body' },
      child: { id: 'child', tag: 'section', role: 'section', parentDefinition: 'parent' },
    },
    instances: { only: makeNode({ id: 'only', definitionId: 'child' }) },
    roots: ['only'],
    rules: {},
    cssStatus: 'declared-rules',
    unmatchedStyleKeys: [],
  }
  const badRootReport = diagnoseElementGraph(badRootGraph)
  assert.equal(badRootReport.structuralVerified, false)
  assert.ok(badRootReport.errors.some(e => e.code === 'ROOT_EXPECTS_PARENT_DEFINITION'))
})
