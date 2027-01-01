import {getActivePage,defaultPricing,defaultTestimonials,defaultFaq,type HeroBlockId,type SectionId,type SelectedElement,type Site} from './builderData'

/** Read-only movement affordances derived from the exact active page and selected element. */
export function getSelectedMoveMeta(site:Site,selected:SelectedElement|null) {
    if (!selected) return { canMoveUp: false, canMoveDown: false, kind: null as null | 'section' | 'card' | 'plan' | 'testimonial' | 'faq-item' | 'hero-row', index: -1 }
    if (selected.id.startsWith('section-')) {
      const secId = selected.id.replace('section-', '') as SectionId
      const active = getActivePage(site).sections
      const idx = active.indexOf(secId)
      return { canMoveUp: idx > 0, canMoveDown: idx !== -1 && idx < active.length - 1, kind: 'section' as const, index: idx }
    }
    const cardMatch = selected.id.match(/^card-([a-z0-9-]+)$/)
    if (cardMatch) {
      const idx = site.journeys.findIndex(t => t.id === cardMatch[1])
      if (idx !== -1) return { canMoveUp: idx > 0, canMoveDown: idx < site.journeys.length - 1, kind: 'card' as const, index: idx }
    }
    const plans = site.pricing ?? defaultPricing
    const planIdx = plans.findIndex(p => `plan-${p.id}` === selected.id)
    if (planIdx !== -1) {
      return { canMoveUp: planIdx > 0, canMoveDown: planIdx < plans.length - 1, kind: 'plan' as const, index: planIdx }
    }
    const quotes = site.testimonials ?? defaultTestimonials
    const quoteIdx = quotes.findIndex(t => `testimonial-${t.id}` === selected.id)
    if (quoteIdx !== -1) {
      return { canMoveUp: quoteIdx > 0, canMoveDown: quoteIdx < quotes.length - 1, kind: 'testimonial' as const, index: quoteIdx }
    }
    const faqs = site.faq ?? defaultFaq
    const faqIdx = faqs.findIndex(f => `faq-item-${f.id}` === selected.id)
    if (faqIdx !== -1) {
      return { canMoveUp: faqIdx > 0, canMoveDown: faqIdx < faqs.length - 1, kind: 'faq-item' as const, index: faqIdx }
    }
    const heroMatch = selected.id.match(/^hero-(kicker|title|subtitle|cta)$/)
    if (heroMatch) {
      const idx = site.heroOrder.indexOf(heroMatch[1] as HeroBlockId)
      return { canMoveUp: idx > 0, canMoveDown: idx !== -1 && idx < site.heroOrder.length - 1, kind: 'hero-row' as const, index: idx }
    }
    return { canMoveUp: false, canMoveDown: false, kind: null, index: -1 }
  }
