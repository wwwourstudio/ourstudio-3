import { assets, documentFor, normalizeSite, type Site } from './builderData'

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

/** Bottom-up structural verification only; no claim of browser or external adapter execution. */
export function verifyElementGraph(graph: ElementGraph) {
  const visited = new Set<string>()
  const active = new Set<string>()
  const errors: Array<{ id: string; reason: string }> = []
  function verify(id: string, parentId: string | null) {
    if (active.has(id) || visited.has(id)) { errors.push({id,reason:'Cycle or duplicate ownership'}); return }
    const node = graph.instances[id]
    if (!node) { errors.push({id,reason:'Missing child instance'}); return }
    active.add(id)
    for (const child of node.childIds) verify(child,id)
    if (node.parentId !== parentId) errors.push({id,reason:'Parent ownership mismatch'})
    if (!graph.definitions[node.definitionId]) errors.push({id,reason:'Missing reusable definition'})
    if (node.ruleIds.some(rule => !graph.rules[rule])) errors.push({id,reason:'Missing stylesheet reference'})
    active.delete(id); visited.add(id)
  }
  for (const root of graph.roots) verify(root,null)
  for (const id of Object.keys(graph.instances)) if (!visited.has(id)) errors.push({id,reason:'Unreachable instance'})
  return { structuralVerified: errors.length === 0 && visited.size > 0, checked: visited.size, errors,
    browserMeasurementsPending: Object.values(graph.instances).filter(node=>node.browserValidation==='not-measured').length,
    productionBuildVerified: false as const }
}
