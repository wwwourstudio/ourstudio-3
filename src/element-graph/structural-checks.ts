import {verifyDag} from '../dagKernel'
import type {ElementDefinition, ElementGraph, GraphDiagnosticIssue, ParameterInstance} from './contracts'

export type AddDiagnosticError = (issue: Omit<GraphDiagnosticIssue, 'severity'>) => void

const CONTAINER_TAGS = new Set([
  'body', 'main', 'section', 'article', 'aside', 'header', 'footer', 'nav', 'div', 'form', 'ul', 'ol', 'dl', 'fieldset', 'details', 'dialog',
])

function traceDefinitionChain(
  definitionId: string,
  definitions: ElementGraph['definitions'],
): { chain: string[]; hasCycle: boolean; missingParentDef?: string } {
  const chain: string[] = []
  const seen = new Set<string>()
  let cursor: string | undefined = definitionId
  while (cursor !== undefined) {
    if (seen.has(cursor)) return { chain, hasCycle: true }
    const def: ElementDefinition | undefined = definitions[cursor]
    if (!def) return { chain, hasCycle: false, missingParentDef: cursor }
    seen.add(cursor)
    chain.push(cursor)
    cursor = def.parentDefinition
  }
  return { chain, hasCycle: false }
}

export function isContainerTag(tag: string | undefined): boolean {
  return Boolean(tag && CONTAINER_TAGS.has(tag.toLowerCase()))
}

export function validateGraphStructure(graph: ElementGraph, addError: AddDiagnosticError) {
  let definitionChainDepthMax = 0
  // 1. Validate definition hierarchy globally (cycles & dangling parentDefinition pointers).
  for (const def of Object.values(graph.definitions)) {
    if (def.parentDefinition === undefined) continue
    const trace = traceDefinitionChain(def.id, graph.definitions)
    if (trace.hasCycle) {
      addError({
        code: 'DEFINITION_CYCLE',
        id: def.id,
        pageId: null,
        path: trace.chain,
        reason: `Definition inheritance cycle detected involving "${def.id}".`,
      })
    } else if (trace.missingParentDef) {
      addError({
        code: 'MISSING_PARENT_DEFINITION',
        id: def.id,
        pageId: null,
        path: trace.chain,
        reason: `Definition "${def.id}" references missing parent definition "${trace.missingParentDef}".`,
      })
    } else if (trace.chain.length > definitionChainDepthMax) {
      definitionChainDepthMax = trace.chain.length
    }
  }

  // 2. Validate instance DAG acyclicity and missing child targets via shared DAG kernel.
  const dagNodes = Object.values(graph.instances).map(node => ({ id: node.id, deps: node.childIds }))
  const dag = verifyDag(dagNodes)
  for (const cycle of dag.cycles) {
    for (const id of cycle) {
      addError({
        code: 'CYCLE',
        id,
        pageId: graph.instances[id]?.pageId ?? null,
        path: cycle,
        reason: 'Cycle or duplicate ownership',
      })
    }
  }
  for (const missing of dag.missingDeps) {
    addError({
      code: 'MISSING_CHILD',
      id: missing.missingId,
      pageId: graph.instances[missing.nodeId]?.pageId ?? null,
      path: [missing.nodeId, missing.missingId],
      reason: `Missing child instance referenced by ${missing.nodeId}`,
    })
  }
  return definitionChainDepthMax
}

export function validateInstanceStructure(graph: ElementGraph, node: ParameterInstance, id: string, expectedParentId: string | null, expectedPageId: string | null, parentNode: ParameterInstance | null, nextPath: string[], definitionChainDepthMax: number, addError: AddDiagnosticError) {
    let branchHasError = false

    // Ownership checks
    if (expectedParentId === null && node.parentId !== null) {
      addError({
        code: 'ROOT_HAS_PARENT',
        id,
        pageId: node.pageId,
        path: nextPath,
        reason: 'Parent ownership mismatch',
      })
      branchHasError = true
    } else if (node.parentId !== expectedParentId) {
      addError({
        code: 'PARENT_MISMATCH',
        id,
        pageId: node.pageId,
        path: nextPath,
        reason: 'Parent ownership mismatch',
      })
      branchHasError = true
    }

    // Cross-page containment check
    if (expectedPageId !== null && node.pageId !== expectedPageId) {
      addError({
        code: 'CROSS_PAGE_CHILD',
        id,
        pageId: node.pageId,
        path: nextPath,
        reason: `Child instance belongs to page "${node.pageId}" inside parent page "${expectedPageId}".`,
      })
      branchHasError = true
    }

    // Definition & parentDefinition inheritance check
    const def = graph.definitions[node.definitionId]
    let definitionChain: string[] = []
    if (!def) {
      addError({
        code: 'MISSING_DEFINITION',
        id,
        pageId: node.pageId,
        path: nextPath,
        reason: 'Missing reusable definition',
      })
      branchHasError = true
    } else {
      const trace = traceDefinitionChain(def.id, graph.definitions)
      definitionChain = trace.chain
      if (trace.chain.length > definitionChainDepthMax) definitionChainDepthMax = trace.chain.length
      if (def.parentDefinition !== undefined) {
        if (parentNode === null) {
          addError({
            code: 'ROOT_EXPECTS_PARENT_DEFINITION',
            id,
            pageId: node.pageId,
            path: nextPath,
            reason: `Root instance definition "${def.id}" requires parent definition "${def.parentDefinition}".`,
          })
          branchHasError = true
        } else if (parentNode.definitionId !== def.parentDefinition) {
          addError({
            code: 'DEFINITION_PARENT_MISMATCH',
            id,
            pageId: node.pageId,
            path: nextPath,
            reason: `Definition "${def.id}" expects parent definition "${def.parentDefinition}", found "${parentNode.definitionId}".`,
          })
          branchHasError = true
        }
      }
    }

    // Stylesheet rule reference check
    for (const ruleId of node.ruleIds) {
      if (!graph.rules[ruleId]) {
        addError({
          code: 'MISSING_RULE',
          id,
          pageId: node.pageId,
          path: nextPath,
          reason: 'Missing stylesheet reference',
        })
        branchHasError = true
        break
      }
    }

  return { branchHasError, def, definitionChain, definitionChainDepthMax }
}
