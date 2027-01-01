import {MAX_DIAGNOSIS_DEPTH, type ElementGraph, type ElementGraphDiagnosis, type GraphDiagnosticIssue, type InheritedPropertyEntry, type NodeInheritanceSnapshot, type ParameterInstance} from './contracts'
import {isContainerTag, validateGraphStructure, validateInstanceStructure} from './structural-checks'
import {resolveNodeInheritance} from './inheritance'

/** Deep recursive diagnosis across nested container trees, checking structural integrity,
 * cross-page ownership, reusable definition inheritance chains, and inherited CSS resolution.
 * Never confers browser or production release verification. */
export function diagnoseElementGraph(graph: ElementGraph): ElementGraphDiagnosis {
  const errors: GraphDiagnosticIssue[] = []
  const warnings: GraphDiagnosticIssue[] = []
  const visited = new Set<string>()
  const active = new Set<string>()
  const seenRoots = new Set<string>()
  const failingLeafPaths: string[][] = []
  const inheritance: Record<string, NodeInheritanceSnapshot> = Object.create(null)
  const elementIdsByPage = new Map<string, Set<string>>()
  const errorKeySet = new Set<string>()
  let leafCount = 0
  let containerCount = 0
  let maxDepth = 0
  let redundantOverrideCount = 0

  const addError = (issue: Omit<GraphDiagnosticIssue, 'severity'>) => {
    const key = `${issue.code}:${issue.id}:${issue.path.join('>')}:${issue.reason}`
    if (errorKeySet.has(key)) return
    errorKeySet.add(key)
    errors.push({ ...issue, severity: 'error' })
  }

  let definitionChainDepthMax = validateGraphStructure(graph, addError)

  // 3. Recursive top-down + bottom-up walk checking ownership, page/definition inheritance, and CSS inheritance.
  function visit(
    id: string,
    expectedParentId: string | null,
    expectedPageId: string | null,
    parentNode: ParameterInstance | null,
    parentResolved: Record<string, InheritedPropertyEntry>,
    path: string[],
  ): boolean {
    const nextPath = [...path, id]
    const depth = path.length

    if (depth > MAX_DIAGNOSIS_DEPTH) {
      addError({
        code: 'MAX_DEPTH_EXCEEDED',
        id,
        pageId: expectedPageId,
        path: nextPath,
        reason: `Container nesting exceeded maximum safe diagnosis depth (${MAX_DIAGNOSIS_DEPTH}).`,
      })
      failingLeafPaths.push(nextPath)
      return false
    }

    if (active.has(id) || visited.has(id)) {
      addError({
        code: 'CYCLE',
        id,
        pageId: graph.instances[id]?.pageId ?? expectedPageId,
        path: nextPath,
        reason: 'Cycle or duplicate ownership',
      })
      failingLeafPaths.push(nextPath)
      return false
    }

    const node = graph.instances[id]
    if (!node) {
      addError({
        code: 'MISSING_CHILD',
        id,
        pageId: expectedPageId,
        path: nextPath,
        reason: 'Missing child instance',
      })
      failingLeafPaths.push(nextPath)
      return false
    }

    active.add(id)
    if (depth > maxDepth) maxDepth = depth
    const structure = validateInstanceStructure(graph, node, id, expectedParentId, expectedPageId, parentNode, nextPath, definitionChainDepthMax, addError)
    const {branchHasError, def, definitionChain} = structure
    definitionChainDepthMax = structure.definitionChainDepthMax

    // Track duplicate elementId warnings within the same page
    if (node.elementId) {
      let pageIds = elementIdsByPage.get(node.pageId)
      if (!pageIds) {
        pageIds = new Set<string>()
        elementIdsByPage.set(node.pageId, pageIds)
      }
      if (pageIds.has(node.elementId)) {
        warnings.push({
          code: 'DUPLICATE_ELEMENT_ID',
          severity: 'warning',
          id,
          pageId: node.pageId,
          path: nextPath,
          reason: `Duplicate elementId "${node.elementId}" on page "${node.pageId}".`,
        })
      } else {
        pageIds.add(node.elementId)
      }
    }

    const {resolved, redundantOverrides} = resolveNodeInheritance(graph, node, id, parentResolved, nextPath, warnings)
    redundantOverrideCount += redundantOverrides.length

    // Deduplicate childIds check
    const seenChildren = new Set<string>()
    let childError = false
    for (const childId of node.childIds) {
      if (seenChildren.has(childId)) {
        addError({
          code: 'DUPLICATE_CHILD',
          id: childId,
          pageId: node.pageId,
          path: [...nextPath, childId],
          reason: `Container "${id}" lists child "${childId}" more than once.`,
        })
        childError = true
        continue
      }
      seenChildren.add(childId)
      const ok = visit(childId, id, node.pageId, node, resolved, nextPath)
      if (!ok) childError = true
    }

    const isLeaf = node.childIds.length === 0
    if (isLeaf) {
      leafCount += 1
      if (isContainerTag(def?.tag) && !node.directText.trim() && !node.attributes['aria-label'] && !node.attributes['role']) {
        warnings.push({
          code: 'EMPTY_CONTAINER',
          severity: 'warning',
          id,
          pageId: node.pageId,
          path: nextPath,
          reason: `Empty <${def!.tag}> container has no child nodes or direct text.`,
        })
      }
      if (branchHasError) failingLeafPaths.push(nextPath)
    } else {
      containerCount += 1
    }

    inheritance[id] = {
      id,
      depth,
      isLeaf,
      pageId: node.pageId,
      definitionChain,
      resolved,
      redundantOverrides,
    }

    active.delete(id)
    visited.add(id)
    return !branchHasError && !childError
  }

  for (const rootId of graph.roots) {
    if (seenRoots.has(rootId)) {
      addError({
        code: 'DUPLICATE_ROOT',
        id: rootId,
        pageId: graph.instances[rootId]?.pageId ?? null,
        path: [rootId],
        reason: `Root instance "${rootId}" is declared more than once.`,
      })
      continue
    }
    seenRoots.add(rootId)
    visit(rootId, null, null, null, Object.create(null), [])
  }

  for (const id of Object.keys(graph.instances)) {
    if (!visited.has(id)) {
      addError({
        code: 'UNREACHABLE_INSTANCE',
        id,
        pageId: graph.instances[id]?.pageId ?? null,
        path: [id],
        reason: 'Unreachable instance',
      })
      failingLeafPaths.push([id])
    }
  }

  for (const styleKey of graph.unmatchedStyleKeys) {
    warnings.push({
      code: 'UNMATCHED_STYLE_KEY',
      severity: 'warning',
      id: styleKey,
      pageId: null,
      path: [styleKey],
      reason: `Style override key "${styleKey}" does not match any rendered element instance.`,
    })
  }

  return {
    structuralVerified: errors.length === 0 && visited.size > 0,
    checked: visited.size,
    leafCount,
    containerCount,
    maxDepth,
    errors,
    warnings,
    failingLeafPaths,
    inheritance,
    redundantOverrideCount,
    definitionChainDepthMax,
    browserMeasurementsPending: Object.values(graph.instances).filter(node => node.browserValidation === 'not-measured').length,
    productionBuildVerified: false as const,
  }
}


/** Bottom-up structural verification only; no claim of browser or external adapter execution. */
export function verifyElementGraph(graph: ElementGraph) {
  const diagnosis = diagnoseElementGraph(graph)
  return {
    structuralVerified: diagnosis.structuralVerified,
    checked: diagnosis.checked,
    errors: diagnosis.errors.map(({ id, reason }) => ({ id, reason })),
    browserMeasurementsPending: diagnosis.browserMeasurementsPending,
    productionBuildVerified: false as const,
  }
}
