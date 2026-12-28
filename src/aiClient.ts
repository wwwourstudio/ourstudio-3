import {
  normalizeSite,
  type ElementStyle,
  type FaqItem,
  type PricingPlan,
  type SectionId,
  type SelectedElement,
  type Site,
  type TestimonialItem,
} from './builderData'
import type { FollowUpOption } from './followUps'

export type AiStylePatch = {
  id: string
  color?: string
  backgroundColor?: string
  fontSize?: string
  fontWeight?: string
  padding?: string
  borderRadius?: string
  textAlign?: 'left' | 'center' | 'right'
  gridColumns?: '1' | '2' | '3'
}

export type AiSitePatch = {
  title?: string
  subtitle?: string
  accent?: string
  compact?: boolean
  addSections?: Array<'about' | 'pricing' | 'testimonials' | 'faq'>
  removeSections?: Array<'about' | 'pricing' | 'testimonials' | 'faq'>
  addPage?: {
    name: string
    slug: string
    sections: SectionId[]
  }
  textOverrides?: Array<{ id: string; text: string }>
  styleOverrides?: AiStylePatch[]
  pricingPlans?: PricingPlan[]
  testimonials?: TestimonialItem[]
  faqItems?: FaqItem[]
}

export type AiEditVariant = {
  title: string
  summary: string
  swatch?: string
  patch: AiSitePatch
}

export type ClarifyingQuestion = {
  question: string
  options: string[]
}

export type AiEditResult = {
  reply: string
  steps: string[]
  thoughts: string[]
  clarifyingQuestions: ClarifyingQuestion[]
  variantA: AiEditVariant
  variantB: AiEditVariant
  followUps: FollowUpOption[]
}

function isHexColor(value: string | undefined): value is string {
  return Boolean(value && /^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(value.trim()))
}

export function slugifyPage(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'page'
}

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
      price: String(plan.price || '$0').slice(0, 20),
      cadence: String(plan.cadence || 'per trip').slice(0, 30),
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
      author: String(item.author || `Traveler ${idx + 1}`).slice(0, 60),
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
      (s): s is SectionId => ['hero', 'journeys', 'about', 'pricing', 'testimonials', 'faq'].includes(s),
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

export async function requestAiEdit(payload: {
  prompt: string
  site: Site
  activePageId: string
  selectedItems: SelectedElement[]
}): Promise<AiEditResult> {
  const res = await fetch('/api/ai/edit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: payload.prompt,
      site: payload.site,
      activePageId: payload.activePageId,
      selectedItems: payload.selectedItems.map(item => ({
        id: item.id,
        label: item.label,
        kind: item.kind,
        text: item.text?.slice(0, 200),
      })),
    }),
  })
  const data = (await res.json().catch(() => ({}))) as Partial<AiEditResult> & { error?: string }
  if (!res.ok) {
    throw new Error(data.error || `AI request failed (${res.status}).`)
  }
  if (!data.variantA || !data.variantB || typeof data.reply !== 'string') {
    throw new Error('Received an incomplete AI response. Please try again.')
  }
  return {
    reply: data.reply,
    steps: Array.isArray(data.steps) && data.steps.length > 0 ? data.steps.slice(0, 4) : ['Analyzing prompt', 'Drafting A/B options', 'Updating preview'],
    thoughts: Array.isArray(data.thoughts) ? data.thoughts.slice(0, 3) : [],
    clarifyingQuestions: Array.isArray(data.clarifyingQuestions)
      ? data.clarifyingQuestions
          .filter(q => q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length > 0)
          .slice(0, 2)
          .map(q => ({
            question: q.question.trim().slice(0, 140),
            options: q.options.filter(o => typeof o === 'string' && o.trim()).slice(0, 3).map(o => o.trim().slice(0, 60)),
          }))
      : [],
    variantA: data.variantA,
    variantB: data.variantB,
    followUps: Array.isArray(data.followUps) ? data.followUps.slice(0, 4) : [],
  }
}

export async function requestAiNextSteps(payload: {
  site: Site
  activePageId: string
  lastPrompt: string
}): Promise<FollowUpOption[]> {
  const res = await fetch('/api/ai/next-steps', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    return []
  }
  const data = (await res.json().catch(() => ({}))) as { followUps?: FollowUpOption[] }
  return Array.isArray(data.followUps) ? data.followUps.slice(0, 4) : []
}

export type AiImagePairResponse = {
  a: { title: string; prompt: string; src: string }
  b: { title: string; prompt: string; src: string }
  aspectRatio: '16:9' | '4:3' | '1:1'
  batch: number
}

export async function requestAiImages(payload: {
  prompt: string
  aspectRatio: '16:9' | '4:3' | '1:1'
  batch: number
}): Promise<AiImagePairResponse> {
  const res = await fetch('/api/ai/images', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = (await res.json().catch(() => ({}))) as Partial<AiImagePairResponse> & { error?: string }
  if (!res.ok) {
    throw new Error(data.error || `Image generation failed (${res.status}).`)
  }
  if (!data.a?.src || !data.b?.src) {
    throw new Error('Image endpoint returned an incomplete response.')
  }
  return data as AiImagePairResponse
}

export type AiLeafFixResponse = {
  explanation: string
  patch: AiSitePatch
}

export async function requestAiLeafFix(payload: {
  site: Site
  node: {
    id: string
    label: string
    kind: string
    elementId?: string
    pageId?: string
  }
  issues: Array<{ code: string; severity: string; message: string }>
}): Promise<AiLeafFixResponse> {
  const res = await fetch('/api/ai/fix-leaf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = (await res.json().catch(() => ({}))) as Partial<AiLeafFixResponse> & { error?: string }
  if (!res.ok) {
    throw new Error(data.error || `AI leaf fix failed (${res.status}).`)
  }
  if (!data.patch || typeof data.patch !== 'object') {
    throw new Error('Received an incomplete leaf fix patch.')
  }
  return {
    explanation: typeof data.explanation === 'string' && data.explanation.trim() ? data.explanation : 'Applied AI leaf fix.',
    patch: data.patch,
  }
}


