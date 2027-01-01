import {MAX_DIAGNOSIS_DEPTH, type ElementGraph, type ParameterInstance, type InheritedPropertyEntry, type GraphDiagnosticIssue} from './contracts'

const INHERITABLE_CSS_PROPS = new Set([
  'color',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'line-height',
  'letter-spacing',
  'text-align',
  'text-transform',
  'visibility',
  'direction',
  'cursor',
  'white-space',
  'word-spacing',
])

function toKebabCase(name: string): string {
  return name.replace(/[A-Z]/g, ch => '-' + ch.toLowerCase()).trim().toLowerCase()
}

function normalizeCssValue(raw: string): string {
  return raw.replace(/\s*!important\s*$/i, '').trim().replace(/\s+/g, ' ')
}

/** Linear-time declaration splitter safe against quoted strings and parentheses (no regex backtracking). */
function parseDeclarations(cssText: string): Record<string, string> {
  const result: Record<string, string> = Object.create(null)
  if (!cssText) return result
  let start = 0
  let parenDepth = 0
  let quote: string | null = null
  const push = (segment: string) => {
    const colon = segment.indexOf(':')
    if (colon <= 0) return
    const prop = toKebabCase(segment.slice(0, colon))
    if (!INHERITABLE_CSS_PROPS.has(prop)) return
    const value = normalizeCssValue(segment.slice(colon + 1))
    if (!value || value.startsWith('[stored asset reference:')) return
    result[prop] = value
  }
  for (let i = 0; i < cssText.length; i += 1) {
    const ch = cssText[i]
    if (quote) {
      if (ch === '\\') i += 1
      else if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'") quote = ch
    else if (ch === '(') parenDepth += 1
    else if (ch === ')' && parenDepth > 0) parenDepth -= 1
    else if (ch === ';' && parenDepth === 0) {
      push(cssText.slice(start, i))
      start = i + 1
    }
  }
  if (start < cssText.length) push(cssText.slice(start))
  return result
}

function collectOwnInheritableStyles(
  node: ParameterInstance,
  graph: ElementGraph,
): Record<string, { value: string; origin: 'self-inline' | 'self-declared' | 'self-rule' }> {
  const own: Record<string, { value: string; origin: 'self-inline' | 'self-declared' | 'self-rule' }> = Object.create(null)
  // Lowest specificity first: matched rules -> declaredStyle -> inlineCss
  for (const ruleId of node.ruleIds) {
    const rule = graph.rules[ruleId]
    if (!rule) continue
    const parsed = parseDeclarations(rule.declarations)
    for (const [prop, value] of Object.entries(parsed)) {
      own[prop] = { value, origin: 'self-rule' }
    }
  }
  for (const [rawKey, rawVal] of Object.entries(node.declaredStyle ?? {})) {
    if (typeof rawVal !== 'string') continue
    const prop = toKebabCase(rawKey)
    if (!INHERITABLE_CSS_PROPS.has(prop)) continue
    const value = normalizeCssValue(rawVal)
    if (!value) continue
    own[prop] = { value, origin: 'self-declared' }
  }
  const inlineParsed = parseDeclarations(node.inlineCss)
  for (const [prop, value] of Object.entries(inlineParsed)) {
    own[prop] = { value, origin: 'self-inline' }
  }
  return own
}

export function resolveNodeInheritance(graph: ElementGraph, node: ParameterInstance, id: string, parentResolved: Record<string, InheritedPropertyEntry>, nextPath: string[], warnings: GraphDiagnosticIssue[]) {
    // Compute inherited CSS properties + detect redundant overrides and explicit `inherit` conflicts
    const resolved: Record<string, InheritedPropertyEntry> = Object.create(null)
    for (const [prop, entry] of Object.entries(parentResolved)) {
      resolved[prop] = { value: entry.value, sourceId: entry.sourceId, origin: 'inherited' }
    }
    const own = collectOwnInheritableStyles(node, graph)
    const redundantOverrides: Array<{ property: string; value: string; inheritedFromId: string }> = []
    for (const [prop, entry] of Object.entries(own)) {
      const inherited = parentResolved[prop]
      if (entry.value.toLowerCase() === 'inherit') {
        if (!inherited) {
          warnings.push({
            code: 'INHERITED_STYLE_CONFLICT',
            severity: 'warning',
            id,
            pageId: node.pageId,
            path: nextPath,
            property: prop,
            reason: `Property "${prop}: inherit" has no declared ancestor value.`,
          })
        }
        continue
      }
      if (inherited && inherited.value.toLowerCase() === entry.value.toLowerCase() && entry.origin !== 'self-rule') {
        redundantOverrides.push({ property: prop, value: entry.value, inheritedFromId: inherited.sourceId })
          warnings.push({
          code: 'REDUNDANT_INHERITED_STYLE',
          severity: 'warning',
          id,
          pageId: node.pageId,
          path: nextPath,
          property: prop,
          inheritedFromId: inherited.sourceId,
          reason: `Property "${prop}: ${entry.value}" duplicates value already inherited from "${inherited.sourceId}".`,
        })
      }
      resolved[prop] = { value: entry.value, sourceId: id, origin: entry.origin }
    }

  return { resolved, redundantOverrides }
}

/** Resolves effective inherited inheritable CSS properties for a single instance by walking its ancestor chain. */
export function resolveInheritedProperties(
  graph: ElementGraph,
  instanceId: string,
): Record<string, InheritedPropertyEntry> | null {
  if (!graph.instances[instanceId]) return null
  const chain: ParameterInstance[] = []
  const seen = new Set<string>()
  let cursor: string | null = instanceId
  while (cursor !== null) {
    if (seen.has(cursor) || chain.length > MAX_DIAGNOSIS_DEPTH) return null
    const node: ParameterInstance | undefined = graph.instances[cursor]
    if (!node) return null
    seen.add(cursor)
    chain.push(node)
    cursor = node.parentId
  }
  chain.reverse()
  const resolved: Record<string, InheritedPropertyEntry> = Object.create(null)
  for (const node of chain) {
    const isSelf = node.id === instanceId
    const own = collectOwnInheritableStyles(node, graph)
    for (const [prop, entry] of Object.entries(own)) {
      if (entry.value.toLowerCase() === 'inherit') continue
      resolved[prop] = {
        value: entry.value,
        sourceId: node.id,
        origin: isSelf ? entry.origin : 'inherited',
      }
    }
  }
  return resolved
}
