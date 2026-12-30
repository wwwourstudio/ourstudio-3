import {pageTextOverrideKey} from './pageTextOverrides'
import { assets, documentFor, normalizeSite, type Site } from './builderData'
import { verifyDag } from './dagKernel'

/** Versioned compiler recipe; bump when renderer structure/behavior changes, not for customer inputs. */
export const ELEMENT_GRAPH_RECIPE = 'ourstudio.documentFor/element-graph/v1' as const
export type ElementGraphReference = { schema: 1; recipe: typeof ELEMENT_GRAPH_RECIPE; source: 'version.site' }
export const elementGraphReference = (): ElementGraphReference => ({ schema: 1, recipe: ELEMENT_GRAPH_RECIPE, source: 'version.site' })

export type RenderRule = { id: string; selector: string; condition: string; declarations: string }
export type ElementDefinition = { id: string; tag: string; role: string; parentDefinition?: string }
export type ParameterInstance = {
  id: string; parentId: string | null; pageId: string; elementId?: string; definitionId: string
  attributes: Record<string, string>; directText: string; inlineCss: string
  sourceReferences: string[]; declaredStyle: Record<string, unknown>; parameters: Record<string, unknown>
  ruleIds: string[]; childIds: string[]; browserValidation: 'not-measured'
}
export type ElementGraph = {
  recipe: ElementGraphReference; definitions: Record<string, ElementDefinition>
  instances: Record<string, ParameterInstance>; roots: string[]; rules: Record<string, RenderRule>
  cssStatus: 'declared-rules' | 'rules-unavailable'; unmatchedStyleKeys: string[]
}

const excluded = new Set(['script', 'style', 'link', 'meta', 'title', 'template'])
const transientClass = /^(active-nav|plan-featured|is-.*|os-ab-focus)$/
const mediaReference = (key: string, value: string) => value.startsWith('data:') || value.startsWith('blob:')
  ? `[stored asset reference: ${key}; ${value.startsWith('data:') ? 'inline' : 'session'} media]` : value

/** Only inert template parsing, no script execution, no computed style or external font loading. */
function inertMarkup(html: string, dom: Document) {
  const template = dom.createElement('template')
  const match = html.match(/<body\b([^>]*)>([\s\S]*)<\/body>\s*<\/html>\s*$/i)
  if (!match) throw new Error('Renderer returned no body')
  // The template content document has no browsing context; preserve the body tag for selectors.
  template.innerHTML = `<div ${match[1]}>${match[2]}</div>`
  const wrapper = template.content.firstElementChild!
  const inertDoc = template.content.ownerDocument!
  const body = inertDoc.createElement('body')
  for (const attr of Array.from(wrapper.attributes)) body.setAttribute(attr.name, attr.value)
  while (wrapper.firstChild) body.appendChild(wrapper.firstChild)
  const root = inertDoc.createElement('html')
  root.appendChild(body)
  return body
}

function collectRules(html: string, dom: Document): { rules: RenderRule[]; available: boolean } {
  const css = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join('\n')
  // Constructable stylesheets are never adopted. External imports intentionally excluded.
  const cssText = css.replace(/@import\s+[^;]+;/g, '')
  const Sheet = dom.defaultView?.CSSStyleSheet
  if (!Sheet || typeof Sheet.prototype.replaceSync !== 'function') return { rules: [], available: false }
  try {
    const sheet = new Sheet()
    sheet.replaceSync(cssText)
    const rules: RenderRule[] = []
    function walk(list: CSSRuleList, condition: string) {
      for (const rule of Array.from(list)) {
        if ('selectorText' in rule && 'style' in rule) {
          const current = rule as CSSStyleRule
          rules.push({ id: '', selector: current.selectorText, declarations: current.style.cssText, condition })
        } else if ('cssRules' in rule && 'conditionText' in rule) {
          const nested = rule as CSSConditionRule
          walk(nested.cssRules, [condition, nested.conditionText].filter(Boolean).join(' / '))
        }
      }
    }
    walk(sheet.cssRules, '')
    return { rules, available: true }
  } catch {
    return { rules: [], available: false }
  }
}

function roleFor(el: Element) {
  const tag = el.localName
  const classes = (el.getAttribute('class') ?? '').split(/\s+/).filter(c => c && !transientClass.test(c)).sort()
  // Structural role, not element ID, text, CSS values, product/brand names, or sibling occurrence.
  return [tag, ...classes].join('.')
}

function sourceParameters(site: Site, id: string | undefined, pageIndex: number) {
  const refs = ['version.site.branding', 'version.site.accent', 'version.site.pages[' + pageIndex + ']']
  const parameters: Record<string, unknown> = Object.create(null)
  function add(path: string, value: unknown) {
    refs.push('version.site.' + path)
    if (value !== undefined) parameters[path] = value
  }
  if (id) {
    const pageId = site.pages?.[pageIndex]?.id
    const pageTextKey=pageId?pageTextOverrideKey(pageId,id):null
    if(pageTextKey&&Object.hasOwn(site.textOverrides,pageTextKey)) add('textOverrides['+JSON.stringify(pageTextKey)+']',site.textOverrides[pageTextKey])
    const hidden = pageId ? site.hiddenElements?.[pageId] : undefined
    const hiddenIndex = Array.isArray(hidden) ? hidden.indexOf(id) : -1
    if (pageId && hiddenIndex >= 0) add('hiddenElements[' + JSON.stringify(pageId) + '][' + hiddenIndex + ']', id)
    for (const field of ['styles', 'textOverrides', 'mediaOverrides', 'linkOverrides'] as const) {
      if (!Object.hasOwn(site[field] ?? {}, id)) continue
      const value = (site[field] as Record<string, unknown> | undefined)?.[id]
      const path = field + '[' + JSON.stringify(id) + ']'
      refs.push('version.site.' + path)
      if (field === 'mediaOverrides' && value && typeof value === 'object' && 'src' in value) {
        const media = value as {src: string; kind: string}
        parameters[path] = {...media, src: mediaReference(path, media.src)}
      } else if (field !== 'styles') parameters[path] = value
    }
    if (id === 'hero-title') add('title', site.title)
    if (id === 'hero-subtitle') add('subtitle', site.subtitle)
    if (id === 'section-hero' || id === 'hero-copy') add('heroOrder', site.heroOrder)
    if (id === 'body') { add('accent', site.accent); add('compact', site.compact); add('branding', site.branding) }
    if (id === 'main') add('pages[' + pageIndex + '].sections', site.pages?.[pageIndex]?.sections)
    if ((id === 'brand' || id === 'footer-brand') && site.logo) refs.push('version.site.logo')
    for (const [field, prefix] of [['journeys','card'],['pricing','plan'],['testimonials','testimonial'],['faq','faq-item']] as const) {
      const records = site[field] ?? []
      records.forEach((item, index) => {
        if (id === prefix + '-' + item.id) add(field + '[' + index + ']', item)
        else if (id.startsWith(prefix + '-' + item.id + '-')) refs.push('version.site.' + field + '[' + index + ']')
      })
    }
    const moduleIndex = (site.modules ?? []).findIndex(mod => mod.rootPageId === site.pages?.[pageIndex]?.id)
    if (moduleIndex >= 0) {
      const mod = site.modules![moduleIndex]
      if (id.startsWith('mod-' + mod.id) || id.startsWith('section-mod-' + mod.id)) {
        refs.push('version.site.modules[' + moduleIndex + ']')
        if (id === 'section-mod-' + mod.id) {
          add('modules[' + moduleIndex + '].type', mod.type)
          add('modules[' + moduleIndex + '].capabilities', mod.capabilities)
          add('modules[' + moduleIndex + '].data', mod.data)
        }
      }
    }
  }
  return { refs, parameters }
}

export function buildElementGraph(raw: Site, dom: Document = document): ElementGraph {
  const site = normalizeSite(raw)
  const definitions: ElementGraph['definitions'] = Object.create(null)
  const instances: ElementGraph['instances'] = Object.create(null)
  const roots: string[] = []
  const rules: ElementGraph['rules'] = Object.create(null)
  const ruleByText = new Map<string, string>()
  const usedStyleKeys = new Set<string>()
  let cssAvailable = true
  for (const [pageIndex, page] of (site.pages ?? []).entries()) {
    const html = documentFor({ ...site, activePageId: page.id }, assets)
    const body = inertMarkup(html, dom)
    const collected = collectRules(html, dom)
    cssAvailable &&= collected.available
    const pageRules = collected.rules.map(rule => {
      const key = JSON.stringify([rule.selector, rule.condition, rule.declarations])
      let id = ruleByText.get(key)
      if (!id) {
        id = 'rule-' + ruleByText.size
        ruleByText.set(key, id)
        rules[id] = { ...rule, id }
      }
      return rules[id]
    })
    const occurrences = new Map<string, number>()
    function visit(el: Element, parent: ParameterInstance | null, parentRole: string, path: string) {
      if (excluded.has(el.localName)) return
      const elementId = el.getAttribute('data-el') ?? undefined
      const role = roleFor(el)
      const rolePath = parentRole + '/' + role
      const definitionId = ELEMENT_GRAPH_RECIPE + ':' + rolePath
      if (!definitions[definitionId]) definitions[definitionId] = { id: definitionId, tag: el.localName, role, parentDefinition: parent?.definitionId }
      const identity = elementId ? 'element:' + elementId : 'markup:' + path
      const occurrence = occurrences.get(identity) ?? 0
      occurrences.set(identity, occurrence + 1)
      const id = JSON.stringify([page.id, identity, occurrence])
      const attributes: Record<string, string> = Object.create(null)
      const key = elementId ? ('version.site.mediaOverrides[' + JSON.stringify(elementId) + ']') : 'renderer asset'
      for (const attr of Array.from(el.attributes)) {
        if (attr.name === 'data-el' || attr.name === 'style' || /^on/i.test(attr.name)) continue
        attributes[attr.name] = mediaReference(key, attr.value)
      }
      if (elementId && site.styles[elementId]) usedStyleKeys.add(elementId)
      const source = sourceParameters(site, elementId, pageIndex)
      const instance: ParameterInstance = {
        id, parentId: parent?.id ?? null, pageId: page.id, elementId, definitionId,
        attributes, inlineCss: mediaReference(key, el.getAttribute('style') ?? ''),
        directText: Array.from(el.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent ?? '').join(''),
        sourceReferences: source.refs, parameters: source.parameters,
        declaredStyle: elementId ? { ...(site.styles[elementId] ?? {}) } : {},
        ruleIds: pageRules.filter(r => { try { return el.matches(r.selector) } catch { return false } }).map(r => r.id),
        childIds: [], browserValidation: 'not-measured',
      }
      instances[id] = instance
      if (parent) parent.childIds.push(id); else roots.push(id)
      Array.from(el.children).forEach((child, idx) => visit(child, instance, rolePath, path + '.' + idx))
    }
    visit(body, null, '', '0')
  }
  return { recipe: elementGraphReference(), definitions, instances, roots, rules, cssStatus: cssAvailable ? 'declared-rules' : 'rules-unavailable', unmatchedStyleKeys: Object.keys(site.styles).filter(k => !usedStyleKeys.has(k)).sort() }
}

export function findGraphInstances(graph: ElementGraph, elementId: string, pageId?: string) {
  return Object.values(graph.instances).filter(i => i.elementId === elementId && (!pageId || i.pageId === pageId))
}

export type GraphDiagnosticCode =
  | 'CYCLE'
  | 'MISSING_CHILD'
  | 'DUPLICATE_CHILD'
  | 'DUPLICATE_ROOT'
  | 'ROOT_HAS_PARENT'
  | 'PARENT_MISMATCH'
  | 'CROSS_PAGE_CHILD'
  | 'MISSING_DEFINITION'
  | 'MISSING_PARENT_DEFINITION'
  | 'DEFINITION_CYCLE'
  | 'DEFINITION_PARENT_MISMATCH'
  | 'ROOT_EXPECTS_PARENT_DEFINITION'
  | 'MISSING_RULE'
  | 'UNREACHABLE_INSTANCE'
  | 'MAX_DEPTH_EXCEEDED'
  | 'EMPTY_CONTAINER'
  | 'DUPLICATE_ELEMENT_ID'
  | 'REDUNDANT_INHERITED_STYLE'
  | 'INHERITED_STYLE_CONFLICT'
  | 'UNMATCHED_STYLE_KEY'

export type GraphDiagnosticIssue = {
  code: GraphDiagnosticCode
  severity: 'error' | 'warning'
  id: string
  pageId: string | null
  path: string[]
  reason: string
  property?: string
  inheritedFromId?: string
}

export type InheritedPropertyEntry = {
  value: string
  sourceId: string
  origin: 'self-inline' | 'self-declared' | 'self-rule' | 'inherited'
}

export type NodeInheritanceSnapshot = {
  id: string
  depth: number
  isLeaf: boolean
  pageId: string
  definitionChain: string[]
  resolved: Record<string, InheritedPropertyEntry>
  redundantOverrides: Array<{ property: string; value: string; inheritedFromId: string }>
}

export type ElementGraphDiagnosis = {
  structuralVerified: boolean
  checked: number
  leafCount: number
  containerCount: number
  maxDepth: number
  errors: GraphDiagnosticIssue[]
  warnings: GraphDiagnosticIssue[]
  failingLeafPaths: string[][]
  inheritance: Record<string, NodeInheritanceSnapshot>
  redundantOverrideCount: number
  definitionChainDepthMax: number
  browserMeasurementsPending: number
  productionBuildVerified: false
}

export const MAX_DIAGNOSIS_DEPTH = 64

const CONTAINER_TAGS = new Set([
  'body', 'main', 'section', 'article', 'aside', 'header', 'footer', 'nav', 'div', 'form', 'ul', 'ol', 'dl', 'fieldset', 'details', 'dialog',
])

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

function isContainerTag(tag: string | undefined): boolean {
  return Boolean(tag && CONTAINER_TAGS.has(tag.toLowerCase()))
}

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
  let definitionChainDepthMax = 0

  const addError = (issue: Omit<GraphDiagnosticIssue, 'severity'>) => {
    const key = `${issue.code}:${issue.id}:${issue.path.join('>')}:${issue.reason}`
    if (errorKeySet.has(key)) return
    errorKeySet.add(key)
    errors.push({ ...issue, severity: 'error' })
  }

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
        redundantOverrideCount += 1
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
