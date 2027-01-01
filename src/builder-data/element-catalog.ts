import {elementLabels} from './site-defaults'
import type {SectionId} from './site-types'

export const sectionLabels: Record<SectionId, string> = {
  hero: 'Hero',
  journeys: 'Journeys',
  about: 'Our story',
  contact: 'Contact',
  pricing: 'Pricing',
  testimonials: 'Testimonials',
  faq: 'FAQ',
}

export function getElementLabel(id: string): string {
  if (elementLabels[id]) return elementLabels[id]
  const match = id.match(/^card-([a-z0-9-]+?)(?:-(img|place|name|details|body))?$/)
  if (match) {
    const base = match[1].charAt(0).toUpperCase() + match[1].slice(1)
    const partMap: Record<string, string> = {
      img: 'Card media',
      place: 'Card location',
      name: 'Card title',
      details: 'Card details',
      body: 'Card description',
    }
    return match[2] ? `${base} · ${partMap[match[2]]}` : `${base} card`
  }
  if (id.startsWith('plan-')) return `Pricing · ${id.replace(/^plan-/, '')}`
  if (id.startsWith('testimonial-')) return `Review · ${id.replace(/^testimonial-/, '')}`
  if (id.startsWith('faq-item-')) return `FAQ · ${id.replace(/^faq-item-/, '')}`
  if (id.startsWith('nav-page-')) return `Nav · ${id.replace(/^nav-page-/, '')}`
  if (id.startsWith('section-mod-')) return `Module · ${id.replace(/^section-mod-/, '')}`
  if (id.startsWith('mod-')) return `Module · ${id.replace(/^mod-/, '').replace(/-/g, ' ')}`
  return id
}

export function getParentElementId(id: string): string | null {
  if (id === 'body') return null
  if (id === 'header' || id === 'main' || id === 'footer') return 'body'
  if (id === 'brand' || id === 'header-nav' || id === 'header-cta') return 'header'
  if (id.startsWith('nav-')) return 'header-nav'
  if (id === 'footer-brand' || id === 'footer-tagline' || id === 'footer-top') return 'footer'
  if (
    id === 'section-hero' ||
    id === 'section-journeys' ||
    id === 'section-about' ||
    id === 'section-contact' ||
    id === 'section-pricing' ||
    id === 'section-testimonials' ||
    id === 'section-faq'
  ) {
    return 'main'
  }
  if (id === 'hero-img' || id === 'hero-copy') return 'section-hero'
  if (id === 'hero-kicker' || id === 'hero-title' || id === 'hero-subtitle' || id === 'hero-cta') return 'hero-copy'
  if (id === 'journeys-head' || id === 'journeys-grid') return 'section-journeys'
  if (id === 'journeys-label' || id === 'journeys-title' || id === 'journeys-all') return 'journeys-head'
  if (id === 'about-label' || id === 'about-title' || id === 'about-body') return 'section-about'
  if (id === 'contact-title' || id === 'contact-body') return 'section-contact'
  if (id === 'pricing-label' || id === 'pricing-title' || id === 'pricing-subtitle' || id === 'pricing-grid') return 'section-pricing'
  if (id.startsWith('plan-')) return 'pricing-grid'
  if (id === 'testimonials-label' || id === 'testimonials-title' || id === 'testimonials-grid') return 'section-testimonials'
  if (id.startsWith('testimonial-')) return 'testimonials-grid'
  if (id === 'faq-label' || id === 'faq-title' || id === 'faq-list') return 'section-faq'
  if (id.startsWith('faq-item-')) return 'faq-list'
  const cardChild = id.match(/^(card-[a-z0-9-]+?)-(img|place|name|details|body)$/)
  if (cardChild) return cardChild[1]
  if (/^card-[a-z0-9-]+$/.test(id)) return 'journeys-grid'
  return 'body'
}
