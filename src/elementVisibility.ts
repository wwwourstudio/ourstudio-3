import type { SectionId, Site, SitePage } from './builderData'

const safeId = /^[a-zA-Z0-9_-]{1,120}$/
const recordSpecs = [
  { section: 'journeys', field: 'journeys', prefix: 'card-', suffixes: ['img','place','name','details','body'] },
  { section: 'pricing', field: 'pricing', prefix: 'plan-', suffixes: ['name','price','desc','cta'] },
  { section: 'testimonials', field: 'testimonials', prefix: 'testimonial-', suffixes: ['quote','author','role'] },
  { section: 'faq', field: 'faq', prefix: 'faq-item-', suffixes: ['q','a'] },
] as const
const visualLeaves: Record<SectionId, string[]> = {
  hero:['hero-img','hero-copy','hero-kicker','hero-title','hero-subtitle','hero-cta'],
  journeys:['journeys-head','journeys-label','journeys-title','journeys-all','journeys-grid'],
  pricing:['pricing-label','pricing-title','pricing-subtitle','pricing-grid'],
  about:['about-label','about-title','about-body'],
  contact:['contact-title','contact-body'],
  testimonials:['testimonials-label','testimonials-title','testimonials-grid'],
  faq:['faq-label','faq-title','faq-list'],
}
const protectedContainers = new Set(['hero-copy','journeys-grid','pricing-grid','testimonials-grid','faq-list','hero-title'])
const optionalChromeLeaves = new Set(['header-cta','footer-tagline','footer-top'])
function basePage(site: Site, pageId: string) {
  const page = site.pages?.find(p => p.id === pageId)
  return page && !page.moduleId && site.buildPhase !== 'awaiting-clarification' ? page : null
}
function idsForSection(site: Site, section: SectionId) {
  const ids = [...(visualLeaves[section] ?? []), 'section-' + section]
  const spec = recordSpecs.find(r => r.section === section)
  if (spec) for (const record of site[spec.field] ?? []) {
    const root = spec.prefix + record.id
    if (safeId.test(root)) ids.push(root, ...spec.suffixes.map(suffix => root + '-' + suffix))
  }
  if(section === 'hero') return ids.filter(id => !['hero-title','hero-kicker','hero-subtitle','hero-cta'].includes(id) || site.heroOrder.includes(id.replace('hero-','') as Site['heroOrder'][number]))
  return ids
}
function explicitLinksTarget(site: Site, ids: string[]) {
  return Object.entries(site.linkOverrides ?? {}).some(([source,target]) => !ids.includes(source) && ids.some(id => target.trim() === '#' + id))
}
function findSectionForId(site: Site, page: SitePage, id: string): SectionId | null {
  if (id.startsWith('section-')) {
    const sec = id.slice(8) as SectionId
    return page.sections.includes(sec) ? sec : null
  }
  for (const section of page.sections) {
    if (idsForSection(site, section).includes(id)) return section
  }
  return null
}

/** Only actual base-page visual elements (plus optional chrome leaves and non-hero sections),
 * never shared chrome roots, module data, navigation, or critical structural containers.
 * The renderer keeps the node and its saved metadata. */
export function canHideElement(site: Site, pageId: string, id: string): boolean {
  const page = basePage(site,pageId)
  if (!page || !safeId.test(id) || protectedContainers.has(id)) return false
  if (explicitLinksTarget(site,[id])) return false
  if (optionalChromeLeaves.has(id)) return true
  if (id.startsWith('section-')) {
    const section = id.slice(8) as SectionId
    if (section === 'hero' || page.sections.length <= 1 || !page.sections.includes(section)) return false
    return !explicitLinksTarget(site, [section, id])
  }
  return page.sections.some(section => idsForSection(site,section).includes(id))
}
export function explainHideBlock(site: Site, pageId: string, id: string): string | null {
  if (canHideElement(site, pageId, id)) return null
  const page = site.pages?.find(p => p.id === pageId)
  if (!page || site.buildPhase === 'awaiting-clarification') return 'Build a draft before hiding elements.'
  if (page.moduleId) return 'Module pages cannot hide individual elements.'
  if (!safeId.test(id)) return 'Unsupported element identifier.'
  if (id === 'hero-title') return 'The main page headline is required for structure.'
  if (protectedContainers.has(id)) return 'This container holds page layout items and cannot be hidden.'
  if (id === 'section-hero') return 'The hero section is required on this page.'
  if (id.startsWith('section-') && page.sections.length <= 1) return 'At least one section must remain on this page.'
  if (explicitLinksTarget(site, [id]) || (id.startsWith('section-') && explicitLinksTarget(site, [id.slice(8), id]))) return 'Another link points directly to this element.'
  return 'Core navigation, header, and footer chrome stay visible. Select a leaf element inside to hide it.'
}
export function hiddenOnPage(site: Site, pageId: string): string[] {
  if (!safeId.test(pageId)) return []
  const values = site.hiddenElements?.[pageId]
  if (!Array.isArray(values)) return []
  return Array.from(new Set(values.filter(id => typeof id === 'string' && canHideElement(site,pageId,id)))).slice(0,256)
}
export function setElementHidden(site: Site, pageId: string, id: string, hidden: boolean): Site | null {
  if (!canHideElement(site,pageId,id)) return null
  const before = hiddenOnPage(site,pageId)
  if (before.includes(id) === hidden) return null
  const next = hidden ? [...before,id] : before.filter(value => value !== id)
  if (next.length > 256) return null
  const hiddenElements = { ...site.hiddenElements }
  if (next.length) hiddenElements[pageId] = next
  else delete hiddenElements[pageId]
  return { ...site, hiddenElements }
}

/** Selectors built solely from validated renderer-owned identifiers. Public export
 * intentionally retains underlying markup; Hide is a presentation choice, not privacy. */
export function hiddenElementCss(site: Site, pages: SitePage[], activePageId: string, multiPage: boolean) {
  return (multiPage ? pages : pages.filter(page=>page.id===activePageId)).flatMap(page =>
    hiddenOnPage(site,page.id).map(id => (multiPage ? `main [data-export-page="${page.id}"]` : 'main') + ` [data-el="${id}"]{display:none!important}`)
  ).join('\n')
}

export type DeleteTarget = { kind: 'record' | 'section'; section: SectionId; ids: string[]; field?: typeof recordSpecs[number]['field']; recordId?: string }
export function safeDeleteTarget(site: Site, pageId: string, id: string): DeleteTarget | null {
  const page = basePage(site,pageId)
  if (!page || !safeId.test(id)) return null
  const spec = recordSpecs.find(r => page.sections.includes(r.section) && (site[r.field] ?? []).some(record => r.prefix + record.id === id))
  if (spec) {
    const records = site[spec.field] ?? []
    const record = records.find(item => spec.prefix + item.id === id)
    // A record array can feed multiple pages. Never remove a shared object.
    if (!record || records.length <= 1 || site.pages?.filter(p=>p.sections.includes(spec.section)).length !== 1) return null
    const ids = [id,...spec.suffixes.map(suffix=>id+'-'+suffix)]
    if (explicitLinksTarget(site,ids)) return null
    return {kind:'record',section:spec.section,ids,field:spec.field,recordId:record.id}
  }
  if (!id.startsWith('section-')) return null
  const section = id.slice(8) as SectionId
  // Hero/top and journeys/trip-list have canonical linked anchors. Protect them.
  if (section === 'hero' || section === 'journeys' || page.sections.length <= 1 || !page.sections.includes(section)) return null
  const ids = idsForSection(site,section)
  if (explicitLinksTarget(site,[section,...ids])) return null
  return {kind:'section',section,ids}
}

export type ParentDeleteTarget = { targetId: string; kind: 'record' | 'section'; label: string; detail: string }
const recordKindLabels: Record<typeof recordSpecs[number]['field'], string> = {
  journeys: 'card',
  pricing: 'plan',
  testimonials: 'testimonial',
  faq: 'FAQ item',
}
/** When a child element cannot be deleted directly, find the closest safely deletable
 * enclosing item or section so the user can delete it in one step. */
export function findParentDeleteTarget(site: Site, pageId: string, id: string): ParentDeleteTarget | null {
  if (safeDeleteTarget(site, pageId, id)) return null
  const page = basePage(site, pageId)
  if (!page || !safeId.test(id)) return null
  for (const spec of recordSpecs) {
    if (!page.sections.includes(spec.section)) continue
    for (const record of site[spec.field] ?? []) {
      const root = spec.prefix + record.id
      if (spec.suffixes.some(suffix => `${root}-${suffix}` === id)) {
        const t = safeDeleteTarget(site, pageId, root)
        if (t) {
          const itemLabel = recordKindLabels[spec.field]
          return {
            targetId: root,
            kind: 'record',
            label: `Delete ${itemLabel}`,
            detail: `Remove the entire ${itemLabel} containing this element. Undo restores the previous revision.`,
          }
        }
      }
    }
  }
  const section = findSectionForId(site, page, id)
  if (section && id !== 'section-' + section) {
    const root = 'section-' + section
    const t = safeDeleteTarget(site, pageId, root)
    if (t) {
      return {
        targetId: root,
        kind: 'section',
        label: 'Delete section',
        detail: `Remove the ${section} section from this page. Its reusable records are kept. Undo restores the previous revision.`,
      }
    }
  }
  return null
}

export function explainDeleteBlock(site: Site, pageId: string, id: string): string | null {
  if (safeDeleteTarget(site, pageId, id)) return null
  const page = site.pages?.find(p => p.id === pageId)
  if (!page || site.buildPhase === 'awaiting-clarification') return 'Build a draft before deleting elements.'
  if (page.moduleId) return 'Elements inside module pages cannot be deleted here.'
  if (!safeId.test(id)) return 'Unsupported element identifier.'
  const spec = recordSpecs.find(r => page.sections.includes(r.section) && (site[r.field] ?? []).some(record => r.prefix + record.id === id))
  if (spec) {
    const records = site[spec.field] ?? []
    if (records.length <= 1) return 'Cannot delete the last remaining item in this list.'
    if (site.pages?.filter(p => p.sections.includes(spec.section)).length !== 1) return 'This item list is shared across multiple pages. Use Hide instead.'
    if (explicitLinksTarget(site, [id, ...spec.suffixes.map(suffix => id + '-' + suffix)])) return 'Another link points directly to this item.'
  }
  if (id === 'section-hero' || id === 'section-journeys') return 'This core section owns canonical page anchors and cannot be deleted. Use Hide on elements inside it.'
  if (id.startsWith('section-')) {
    const section = id.slice(8) as SectionId
    if (page.sections.length <= 1) return 'At least one section must remain on this page.'
    if (explicitLinksTarget(site, [section, ...idsForSection(site, section)])) return 'Another link points directly to this section.'
  }
  if (id === 'hero-title') return 'The main page headline cannot be deleted; edit its text instead.'
  if (canHideElement(site, pageId, id)) return 'Use Hide to remove this element from the page.'
  return 'Core page chrome and structural containers cannot be deleted.'
}

/** Keep state scoped to the requested leaf and its owned overrides; callers commit a
 * version, making deletion undoable. Section deletion removes presentation only,
 * preserving record arrays and reusable styling rather than deleting business data. */
export function deleteOwnedElement(site: Site, pageId: string, id: string): Site | null {
  const target = safeDeleteTarget(site,pageId,id)
  if (!target) return null
  const page = basePage(site,pageId)!
  let next: Site
  if (target.kind === 'section') {
    const sections=page.sections.filter(section=>section!==target.section)
    const otherPagesHaveSection=(site.pages??[]).some(p=>p.id!==pageId&&p.sections.includes(target.section))
    const nextPages=site.pages!.map(p=>p.id===pageId?{...p,sections}:p)
    const activeTopSections=page.id===site.activePageId||!otherPagesHaveSection?sections:site.sections
    next={...site,pages:nextPages,sections:activeTopSections,about:target.section==='about'&&!otherPagesHaveSection?false:site.about}
  } else {
    const field=target.field!
    next={...site,[field]:(site[field] ?? []).filter(r=>r.id!==target.recordId)}
    const prune = <T,>(values: Record<string,T> | undefined) => Object.fromEntries(Object.entries(values ?? {}).filter(([key]) => !target.ids.includes(key)))
    next={...next,styles:prune(site.styles),textOverrides:prune(site.textOverrides),mediaOverrides:prune(site.mediaOverrides),linkOverrides:prune(site.linkOverrides)}
  }
  const ids=hiddenOnPage(site,pageId).filter(value=>!target.ids.includes(value))
  const hiddenElements={...site.hiddenElements}
  if(ids.length)hiddenElements[pageId]=ids;else delete hiddenElements[pageId]
  return {...next,hiddenElements}
}
