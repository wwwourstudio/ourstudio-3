import {normalizeSite,type ElementStyle,type SectionId,type Site} from '../builderData'
import {slugifyPage} from '../pageSlug'
import {isHexColor} from './aiColor'
import type {AiSitePatch} from './aiTypes'
/** Typed existing-site patch application, independent of endpoint availability. */
export function applyAiPatch(rawSite: Site, patch: AiSitePatch): Site {
  const site = normalizeSite(rawSite)
  const pages = (site.pages ?? []).map(p => ({ ...p, sections: [...p.sections] }))
  let activePageId = site.activePageId ?? pages[0]?.id ?? 'home'

  const nextTextOverrides = { ...site.textOverrides }
  const nextStyles: Record<string, ElementStyle> = { ...site.styles }

  let nextTitle = site.title
  let nextSubtitle = site.subtitle
  let nextAccent = site.accent
  let nextCompact = site.compact
  let nextAbout = site.about
  let nextPricing = site.pricing
  let nextTestimonials = site.testimonials
  let nextFaq = site.faq

  if (typeof patch.title === 'string' && patch.title.trim()) {
    nextTitle = patch.title.trim().slice(0, 140)
    delete nextTextOverrides['hero-title']
  }
  if (typeof patch.subtitle === 'string' && patch.subtitle.trim()) {
    nextSubtitle = patch.subtitle.trim().slice(0, 260)
    delete nextTextOverrides['hero-subtitle']
  }
  if (isHexColor(patch.accent)) {
    nextAccent = patch.accent.trim()
  }
  if (typeof patch.compact === 'boolean') {
    nextCompact = patch.compact
  }

  if (Array.isArray(patch.textOverrides)) {
    for (const item of patch.textOverrides) {
      if (!item?.id || typeof item.text !== 'string') continue
      const cleaned = item.text.trim().slice(0, 400)
      if (!cleaned) continue
      nextTextOverrides[item.id] = cleaned
      if (item.id === 'hero-title') nextTitle = cleaned
      if (item.id === 'hero-subtitle') nextSubtitle = cleaned
    }
  }

  if (Array.isArray(patch.styleOverrides)) {
    for (const item of patch.styleOverrides) {
      if (!item?.id) continue
      const prev = nextStyles[item.id] ?? {}
      const updated: ElementStyle = { ...prev }
      if (isHexColor(item.color)) updated.color = item.color.trim()
      if (isHexColor(item.backgroundColor)) updated.backgroundColor = item.backgroundColor.trim()
      if (item.fontSize) updated.fontSize = item.fontSize.slice(0, 24)
      if (item.fontWeight) updated.fontWeight = item.fontWeight.slice(0, 8)
      if (item.padding) updated.padding = item.padding.slice(0, 40)
      if (item.borderRadius) updated.borderRadius = item.borderRadius.slice(0, 24)
      if (item.textAlign) updated.textAlign = item.textAlign
      if (item.gridColumns) updated.gridColumns = item.gridColumns
      nextStyles[item.id] = updated
    }
  }

  if (Array.isArray(patch.pricingPlans) && patch.pricingPlans.length > 0) {
    nextPricing = patch.pricingPlans.slice(0, 3).map((plan, idx) => ({
      id: slugifyPage(plan.id || plan.name || `plan-${idx + 1}`),
      name: String(plan.name || `Plan ${idx + 1}`).slice(0, 40),
      price: String(plan.price || '').slice(0, 20),
      cadence: String(plan.cadence || '').slice(0, 30),
      description: String(plan.description || '').slice(0, 160),
      features: Array.isArray(plan.features) ? plan.features.slice(0, 6).map(f => String(f).slice(0, 80)) : [],
      cta: String(plan.cta || 'Get started').slice(0, 32),
      highlighted: Boolean(plan.highlighted),
    }))
  }

  if (Array.isArray(patch.testimonials) && patch.testimonials.length > 0) {
    nextTestimonials = patch.testimonials.slice(0, 3).map((item, idx) => ({
      id: slugifyPage(item.id || item.author || `review-${idx + 1}`),
      quote: String(item.quote || '').slice(0, 280),
      author: String(item.author || '').slice(0, 60),
      role: String(item.role || '').slice(0, 60),
    }))
  }

  if (Array.isArray(patch.faqItems) && patch.faqItems.length > 0) {
    nextFaq = patch.faqItems.slice(0, 6).map((item, idx) => ({
      id: slugifyPage(item.id || `faq-${idx + 1}`),
      question: String(item.question || '').slice(0, 160),
      answer: String(item.answer || '').slice(0, 400),
    }))
  }

  if (patch.addPage && typeof patch.addPage.name === 'string' && patch.addPage.name.trim()) {
    const slug = slugifyPage(patch.addPage.slug || patch.addPage.name)
    const existing = pages.find(p => p.slug === slug)
    const validSections = (Array.isArray(patch.addPage.sections) ? patch.addPage.sections : ['about']).filter(
      (s): s is SectionId => ['hero', 'journeys', 'about', 'pricing', 'testimonials', 'faq', 'contact'].includes(s),
    )
    if (existing) {
      activePageId = existing.id
      if (validSections.length > 0) {
        existing.sections = Array.from(new Set([...existing.sections, ...validSections]))
      }
    } else if (pages.length < 8) {
      const id = `${slug}-${Math.random().toString(36).slice(2, 5)}`
      pages.push({
        id,
        name: patch.addPage.name.trim().slice(0, 24),
        slug,
        sections: validSections.length > 0 ? validSections : ['about'],
      })
      activePageId = id
    }
  }

  const activePage = pages.find(p => p.id === activePageId) ?? pages[0]
  if (activePage) {
    if (Array.isArray(patch.addSections)) {
      for (const sec of patch.addSections) {
        if (!activePage.sections.includes(sec)) {
          activePage.sections.push(sec)
        }
        if (sec === 'about') nextAbout = true
      }
    }
    if (Array.isArray(patch.removeSections)) {
      const toRemove = new Set<SectionId>(patch.removeSections)
      activePage.sections = activePage.sections.filter(s => !toRemove.has(s))
      if (toRemove.has('about')) nextAbout = false
    }
  }

  return {
    ...site,
    title: nextTitle,
    subtitle: nextSubtitle,
    accent: nextAccent,
    compact: nextCompact,
    about: nextAbout,
    sections: activePage ? [...activePage.sections] : site.sections,
    pricing: nextPricing,
    testimonials: nextTestimonials,
    faq: nextFaq,
    pages,
    activePageId,
    textOverrides: nextTextOverrides,
    styles: nextStyles,
  }
}
