import type { AiSitePatch } from './aiClient'
import { getBrandFont, getButtonRadiusCss, type ButtonShape, type ButtonStyle } from './branding'
import type { AbTargetScope, SectionId, SelectedElement, Site } from './builderData'

export const SECTION_LABELS: Record<SectionId, string> = {
  hero: 'Hero',
  journeys: 'Journeys',
  about: 'Our story',
  contact: 'Contact',
  pricing: 'Pricing',
  testimonials: 'Testimonials',
  faq: 'FAQ',
}

export const SECTION_ELEMENT_IDS: Record<SectionId, string[]> = {
  hero: ['section-hero', 'hero-img', 'hero-copy', 'hero-kicker', 'hero-title', 'hero-subtitle', 'hero-cta'],
  journeys: ['section-journeys', 'journeys-head', 'journeys-label', 'journeys-title', 'journeys-all', 'journeys-grid'],
  about: ['section-about', 'about-label', 'about-title', 'about-body'],
  contact: ['section-contact','contact-title','contact-body'],
  pricing: ['section-pricing', 'pricing-label', 'pricing-title', 'pricing-subtitle', 'pricing-grid'],
  testimonials: ['section-testimonials', 'testimonials-label', 'testimonials-title', 'testimonials-grid'],
  faq: ['section-faq', 'faq-label', 'faq-title', 'faq-list'],
}

const SECTION_KEYWORDS: Array<{ section: SectionId; pattern: RegExp }> = [
  { section: 'pricing', pattern: /\b(pricing|price|prices|plan|plans|tier|tiers|cost)\b/i },
  { section: 'faq', pattern: /\b(faq|faqs|question|questions|q&a|accordion)\b/i },
  { section: 'testimonials', pattern: /\b(testimonial|testimonials|review|reviews|quote|quotes|social proof)\b/i },
  { section: 'about', pattern: /\b(about|story|mission|manifesto|who we are)\b/i },
  { section: 'journeys', pattern: /\b(journey|journeys|trip|trips|cards|featured|destinations|catalog)\b/i },
  { section: 'hero', pattern: /\b(hero|headline|title|subtitle|kicker|banner|above the fold|cta)\b/i },
]

function inferSectionFromElementId(id: string): SectionId | undefined {
  if (id.startsWith('card-')) return 'journeys'
  if (id.startsWith('plan-')) return 'pricing'
  if (id.startsWith('quote-')) return 'testimonials'
  if (id.startsWith('faq-')) return 'faq'
  for (const [sec, ids] of Object.entries(SECTION_ELEMENT_IDS) as Array<[SectionId, string[]]>) {
    if (ids.includes(id)) return sec
  }
  return undefined
}

export function isBrandingPrompt(prompt: string): boolean {
  return /\b(brand|branding|font|fonts|typography|button style|button shape|pill button|rounded button|sharp button|palette|color scheme|global color|design system|logo)\b/i.test(
    prompt,
  )
}

export function resolveAbTargetScope(
  site: Site,
  prompt: string,
  selectedItems: SelectedElement[],
): AbTargetScope {
  const pages = site.pages ?? [{ id: 'home', name: 'Home', slug: 'home', sections: site.sections }]
  const activePage = pages.find(p => p.id === site.activePageId) ?? pages[0]
  const pageId = activePage.id
  const pageName = activePage.name

  if (selectedItems.length > 0) {
    const inferredSections = Array.from(
      new Set(
        selectedItems
          .map(item => inferSectionFromElementId(item.id))
          .filter((sec): sec is SectionId => Boolean(sec)),
      ),
    )
    if (inferredSections.length === 1) {
      const sectionId = inferredSections[0]
      const allowed = Array.from(
        new Set([...SECTION_ELEMENT_IDS[sectionId], ...selectedItems.map(i => i.id)]),
      )
      return {
        pageId,
        pageName,
        sectionId,
        sectionLabel: `${SECTION_LABELS[sectionId]} · ${pageName}`,
        allowedElementIds: allowed,
      }
    }
    const headerOnly = selectedItems.every(i =>
      ['header', 'brand', 'header-nav', 'header-cta', 'nav-journeys', 'nav-story', 'nav-contact'].includes(i.id),
    )
    if (headerOnly) {
      return {
        pageId,
        pageName,
        sectionLabel: `Header · ${pageName}`,
        allowedElementIds: ['header', 'brand', 'header-nav', 'header-cta', 'nav-journeys', 'nav-story', 'nav-contact'],
      }
    }
    const footerOnly = selectedItems.every(i => ['footer', 'footer-brand', 'footer-tagline', 'footer-top'].includes(i.id))
    if (footerOnly) {
      return {
        pageId,
        pageName,
        sectionLabel: `Footer · ${pageName}`,
        allowedElementIds: ['footer', 'footer-brand', 'footer-tagline', 'footer-top'],
      }
    }
    return {
      pageId,
      pageName,
      sectionLabel: selectedItems.length === 1 ? `${selectedItems[0].label} · ${pageName}` : `${selectedItems.length} elements · ${pageName}`,
      allowedElementIds: selectedItems.map(i => i.id),
    }
  }

  for (const { section, pattern } of SECTION_KEYWORDS) {
    if (pattern.test(prompt)) {
      return {
        pageId,
        pageName,
        sectionId: section,
        sectionLabel: `${SECTION_LABELS[section]} · ${pageName}`,
        allowedElementIds: [...SECTION_ELEMENT_IDS[section]],
      }
    }
  }

  if (/\b(header|navbar|nav bar|top bar)\b/i.test(prompt)) {
    return {
      pageId,
      pageName,
      sectionLabel: `Header · ${pageName}`,
      allowedElementIds: ['header', 'brand', 'header-nav', 'header-cta', 'nav-journeys', 'nav-story', 'nav-contact'],
    }
  }

  if (/\b(footer)\b/i.test(prompt)) {
    return {
      pageId,
      pageName,
      sectionLabel: `Footer · ${pageName}`,
      allowedElementIds: ['footer', 'footer-brand', 'footer-tagline', 'footer-top'],
    }
  }

  return {
    pageId,
    pageName,
    sectionLabel: `${pageName} page`,
  }
}

export function enforceSameSectionPair(
  rawA: AiSitePatch,
  rawB: AiSitePatch,
  scope: AbTargetScope,
): { patchA: AiSitePatch; patchB: AiSitePatch } {
  const filterPatch = (patch: AiSitePatch): AiSitePatch => {
    const next: AiSitePatch = { ...patch }

    // Never allow A and B to diverge onto different newly created pages when editing a locked section
    if (scope.sectionId || (scope.allowedElementIds && scope.allowedElementIds.length > 0)) {
      delete next.addPage
      delete next.removeSections
    }

    if (scope.sectionId) {
      const target = scope.sectionId
      const allowed = new Set(scope.allowedElementIds ?? SECTION_ELEMENT_IDS[target])

      // Restrict section additions strictly to the target optional section
      if (target === 'about' || target === 'pricing' || target === 'testimonials' || target === 'faq') {
        next.addSections = (next.addSections ?? []).filter(s => s === target)
      } else {
        delete next.addSections
      }

      if (target !== 'hero') {
        delete next.title
        delete next.subtitle
      }
      if (target !== 'pricing') delete next.pricingPlans
      if (target !== 'testimonials') delete next.testimonials
      if (target !== 'faq') delete next.faqItems

      if (Array.isArray(next.textOverrides)) {
        next.textOverrides = next.textOverrides.filter(item => item?.id && (allowed.has(item.id) || item.id.startsWith(target === 'journeys' ? 'card-' : target === 'pricing' ? 'plan-' : target === 'testimonials' ? 'quote-' : target === 'faq' ? 'faq-' : '__none__')))
      }
      if (Array.isArray(next.styleOverrides)) {
        next.styleOverrides = next.styleOverrides.filter(item => item?.id && (allowed.has(item.id) || item.id.startsWith(target === 'journeys' ? 'card-' : target === 'pricing' ? 'plan-' : target === 'testimonials' ? 'quote-' : target === 'faq' ? 'faq-' : '__none__')))
      }
    } else if (scope.allowedElementIds && scope.allowedElementIds.length > 0) {
      const allowed = new Set(scope.allowedElementIds)
      delete next.addSections
      if (Array.isArray(next.textOverrides)) {
        next.textOverrides = next.textOverrides.filter(item => item?.id && allowed.has(item.id))
      }
      if (Array.isArray(next.styleOverrides)) {
        next.styleOverrides = next.styleOverrides.filter(item => item?.id && allowed.has(item.id))
      }
    }

    return next
  }

  const patchA = filterPatch(rawA)
  const patchB = filterPatch(rawB)

  // Guarantee structural symmetry: if either option adds the locked optional section, BOTH add it
  if (
    scope.sectionId &&
    (scope.sectionId === 'about' ||
      scope.sectionId === 'pricing' ||
      scope.sectionId === 'testimonials' ||
      scope.sectionId === 'faq')
  ) {
    const aAdds = Boolean(patchA.addSections?.includes(scope.sectionId))
    const bAdds = Boolean(patchB.addSections?.includes(scope.sectionId))
    if (aAdds || bAdds) {
      patchA.addSections = [scope.sectionId]
      patchB.addSections = [scope.sectionId]
    }
  }

  // If neither added a section and neither made an allowedPage switch, keep both on the exact same pageId (already guaranteed since addPage is stripped on scoped edits)
  return { patchA, patchB }
}

export type VariantVisualPreview = {
  bg: string
  fg: string
  accent: string
  headline: string
  ctaLabel: string
  fontFamily: string
  btnRadius: string
  btnStyle: ButtonStyle
  btnShape: ButtonShape
}

function defaultSectionHeadline(site: Site, sectionId?: SectionId): string {
  switch (sectionId) {
    case 'about':
      return site.textOverrides['about-title'] || 'Why we walk'
    case 'pricing':
      return site.textOverrides['pricing-title'] || 'Simple pricing'
    case 'testimonials':
      return site.textOverrides['testimonials-title'] || 'What travelers say'
    case 'faq':
      return site.textOverrides['faq-title'] || 'Before you go'
    case 'journeys':
      return site.textOverrides['journeys-title'] || 'Featured journeys'
    case 'hero':
    default:
      return site.textOverrides['hero-title'] || site.title || 'Built with clarity.'
  }
}

export function extractVariantVisualPreview(site: Site, scope?: AbTargetScope): VariantVisualPreview {
  const secId = scope?.sectionId
  const secKey = secId ? `section-${secId}` : 'section-hero'
  const secStyle = site.styles[secKey]
  const bg =
    secStyle?.backgroundColor ||
    (secId && secId !== 'hero'
      ? site.styles.body?.backgroundColor || '#f3f3eb'
      : site.styles['section-hero']?.backgroundColor || '#16201c')
  const fg =
    secStyle?.color ||
    (secId && secId !== 'hero'
      ? site.styles.body?.color || '#1d221c'
      : '#f6f7f2')
  const accent = site.accent || '#e6f66a'
  const font = getBrandFont(site.branding?.displayFont)
  const btnShape: ButtonShape = site.branding?.buttonShape ?? 'rounded'
  const btnStyle: ButtonStyle = site.branding?.buttonStyle ?? 'solid'
  const ctaLabel =
    secId === 'pricing'
      ? site.pricing?.[0]?.cta || 'Get started'
      : site.textOverrides['hero-cta'] || 'Explore'

  return {
    bg,
    fg,
    accent,
    headline: defaultSectionHeadline(site, secId),
    ctaLabel,
    fontFamily: font.displayFamily,
    btnRadius: getButtonRadiusCss(btnShape),
    btnStyle,
    btnShape,
  }
}
