import type {Site} from './site-types'
import {normalizeSite,getActivePage} from './site-model'

export function diffSiteChangedTargets(baseRaw: Site, nextRaw: Site): string[] {
  const base = normalizeSite(baseRaw)
  const next = normalizeSite(nextRaw)
  const changed = new Set<string>()

  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

  if (base.accent !== next.accent) {
    changed.add('hero-cta')
    changed.add('hero-kicker')
    if (next.sections.includes('pricing')) changed.add('section-pricing')
  }
  if (!same(base.branding, next.branding)) {
    changed.add('header-cta')
    changed.add('hero-title')
    changed.add('hero-cta')
  }
  if (base.title !== next.title) changed.add('hero-title')
  if (base.subtitle !== next.subtitle) changed.add('hero-subtitle')
  if (base.compact !== next.compact || !same(base.heroOrder, next.heroOrder)) changed.add('section-hero')
  if (!same(base.logo, next.logo)) {
    changed.add('brand')
    changed.add('footer-brand')
  }
  const basePagesMeta = (base.pages ?? []).map(p => ({ id: p.id, name: p.name, slug: p.slug }))
  const nextPagesMeta = (next.pages ?? []).map(p => ({ id: p.id, name: p.name, slug: p.slug }))
  if (!same(basePagesMeta, nextPagesMeta)) {
    changed.add('header-nav')
  }

  const basePage = getActivePage(base)
  const nextPage = getActivePage(next)
  if (!same(basePage.sections, nextPage.sections)) {
    const baseSet = new Set(basePage.sections)
    for (const sec of nextPage.sections) {
      if (!baseSet.has(sec)) changed.add(`section-${sec}`)
    }
    if (changed.size === 0) {
      nextPage.sections.forEach((sec, idx) => {
        if (basePage.sections[idx] !== sec) changed.add(`section-${sec}`)
      })
    }
  }

  if (!same(base.pricing, next.pricing)) changed.add('section-pricing')
  if (!same(base.testimonials, next.testimonials)) changed.add('section-testimonials')
  if (!same(base.faq, next.faq)) changed.add('section-faq')
  if (!same(base.journeys, next.journeys)) {
    const baseMap = new Map(base.journeys.map(j => [j.id, j]))
    let addedOrChangedCard = false
    for (const j of next.journeys) {
      if (!same(baseMap.get(j.id), j)) {
        changed.add(`card-${j.id}`)
        addedOrChangedCard = true
      }
    }
    if (!addedOrChangedCard) changed.add('section-journeys')
  }

  const textKeys = new Set([...Object.keys(base.textOverrides), ...Object.keys(next.textOverrides)])
  for (const k of textKeys) {
    if (base.textOverrides[k] !== next.textOverrides[k]) changed.add(k)
  }

  const styleKeys = new Set([...Object.keys(base.styles), ...Object.keys(next.styles)])
  for (const k of styleKeys) {
    if (!same(base.styles[k], next.styles[k])) changed.add(k)
  }

  const mediaKeys = new Set([...Object.keys(base.mediaOverrides), ...Object.keys(next.mediaOverrides)])
  for (const k of mediaKeys) {
    if (!same(base.mediaOverrides[k], next.mediaOverrides[k])) changed.add(k)
  }

  const baseLinks = base.linkOverrides ?? {}
  const nextLinks = next.linkOverrides ?? {}
  const linkKeys = new Set([...Object.keys(baseLinks), ...Object.keys(nextLinks)])
  for (const k of linkKeys) {
    if (baseLinks[k] !== nextLinks[k]) changed.add(k)
  }

  return Array.from(changed).filter(id => /^[a-z0-9_-]+$/i.test(id) && id !== 'body' && id !== 'main')
}
