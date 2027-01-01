import {normalizeModule} from '../site-modules/model'
import {defaultPricing,defaultTestimonials,defaultFaq} from './site-defaults'
import type {Site,SitePage,SectionId} from './site-types'

export function usesOwnerContent(site: Site) {
  return site.sourceKind === 'axiom.local-text-site.v1' || site.sourceKind === 'ourstudio.blog.v1' || site.sourceKind === 'axiom.local-preview.v2' || site.buildPhase==='awaiting-homepage-ab' || Boolean(site.buildPlan)
}

export function normalizeSite(site: Site): Site {
  // A planning project deliberately has no business content.
  if (site.buildPhase === 'awaiting-clarification' || usesOwnerContent(site)) {
    const pages: SitePage[] = Array.isArray(site.pages) && site.pages.length > 0
      ? site.pages.map(page => ({ ...page, sections: [...page.sections] }))
      : [{ id: 'home', name: 'Home', slug: 'home', sections: [] }]
    return {
      ...site, sections: [...site.sections], journeys: [...site.journeys],
      pricing: site.pricing ?? [], testimonials: site.testimonials ?? [], faq: site.faq ?? [],
      modules: site.modules ?? [], pages,
      activePageId: pages.some(page => page.id === site.activePageId) ? site.activePageId : pages[0].id,
      linkOverrides: { ...site.linkOverrides },
    }
  }
  const rawPages = Array.isArray(site.pages) && site.pages.length > 0 ? site.pages : undefined
  const baseSections: SectionId[] = Array.isArray(site.sections) && site.sections.length > 0
    ? [...site.sections]
    : ['hero', 'journeys']
  if (site.about && !baseSections.includes('about')) {
    baseSections.push('about')
  }
  const pages: SitePage[] = rawPages
    ? rawPages.map(p => ({ ...p, sections: Array.isArray(p.sections) ? [...p.sections] : [] }))
    : [
        { id: 'home', name: 'Home', slug: 'home', sections: baseSections },
        { id: 'pricing', name: 'Pricing', slug: 'pricing', sections: ['pricing', 'faq'] },
        { id: 'story', name: 'Our story', slug: 'story', sections: ['about', 'testimonials'] },
      ]
  const modules = Array.isArray(site.modules) ? site.modules.map(normalizeModule) : []
  const activePageId = pages.some(p => p.id === site.activePageId) ? site.activePageId! : pages[0].id
  return {
    ...site,
    pricing: Array.isArray(site.pricing) && site.pricing.length > 0 ? site.pricing : defaultPricing,
    testimonials: Array.isArray(site.testimonials) && site.testimonials.length > 0 ? site.testimonials : defaultTestimonials,
    faq: Array.isArray(site.faq) && site.faq.length > 0 ? site.faq : defaultFaq,
    pages,
    activePageId,
    modules,
    linkOverrides: site.linkOverrides ? { ...site.linkOverrides } : {},
  }
}

export function getActivePage(site: Site): SitePage {
  const normalized = normalizeSite(site)
  return normalized.pages!.find(p => p.id === normalized.activePageId) ?? normalized.pages![0]
}

export function getActiveSections(site: Site): SectionId[] {
  const page = getActivePage(site)
  return page.sections
}

export function reorderArray<T>(list: T[], fromIndex: number, toIndex: number, position: 'before' | 'after' = 'before'): T[] {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) {
    return list
  }
  const next = [...list]
  const [item] = next.splice(fromIndex, 1)
  let insertIndex = next.indexOf(list[toIndex])
  if (insertIndex === -1) insertIndex = toIndex
  if (position === 'after') insertIndex += 1
  next.splice(insertIndex, 0, item)
  return next
}
