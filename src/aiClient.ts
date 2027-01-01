import type { AdvisoryResponse, LocalPlanBinding } from './plannerContract'
import { requestDojoOperation, requestDojoPlan } from './dojoClient'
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
import {slugifyPage} from './pageSlug'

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

export {slugifyPage} from './pageSlug'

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

async function fetchWithAbort(url: string, _body: unknown, signal?: AbortSignal, _timeoutMs?: number): Promise<Response> {
  return requestDojoOperation(url, signal)
}

export async function requestAiEdit(payload: {
  prompt: string
  site: Site
  activePageId: string
  selectedItems: SelectedElement[]
  targetScope?: import('./builderData').AbTargetScope
  pastPicks?: string[]
  autoApply?: boolean
  signal?: AbortSignal
}): Promise<AiEditResult> {
  const res = await fetchWithAbort(
    '/api/ai/edit',
    {
      prompt: payload.prompt,
      site: payload.site,
      activePageId: payload.activePageId,
      targetScope: payload.targetScope,
      pastPicks: payload.pastPicks,
      autoApply: payload.autoApply,
      selectedItems: payload.selectedItems.map(item => ({
        id: item.id,
        label: item.label,
        kind: item.kind,
        text: item.text?.slice(0, 200),
      })),
    },
    payload.signal,
    50000,
  )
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
  const res = await requestDojoOperation('/api/ai/next-steps')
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
  const res = await requestDojoOperation('/api/ai/images')
  const data = (await res.json().catch(() => ({}))) as Partial<AiImagePairResponse> & { error?: string }
  if (!res.ok) {
    throw new Error(data.error || `Image generation failed (${res.status}).`)
  }
  if (!data.a?.src || !data.b?.src) {
    throw new Error('Image endpoint returned an incomplete response.')
  }
  return data as AiImagePairResponse
}

export async function requestAiSingleImage(payload: {
  prompt: string
  aspectRatio: '16:9' | '4:3' | '1:1' | '3:2' | '3:4' | '9:16'
  style?: string
}): Promise<{ src: string; aspectRatio: string }> {
  const res = await requestDojoOperation('/api/ai/media/image')
  const data = (await res.json().catch(() => ({}))) as { src?: string; aspectRatio?: string; error?: string }
  if (!res.ok) {
    throw new Error(data.error || `Image generation failed (${res.status}).`)
  }
  if (!data.src) {
    throw new Error('Image endpoint returned no image.')
  }
  return { src: data.src, aspectRatio: data.aspectRatio || payload.aspectRatio }
}

export async function requestAiEditImage(payload: {
  imageData: string
  mimeType: string
  prompt: string
  aspectRatio?: '16:9' | '4:3' | '1:1' | '3:2' | '3:4' | '9:16'
}): Promise<{ src: string }> {
  const res = await requestDojoOperation('/api/ai/media/edit')
  const data = (await res.json().catch(() => ({}))) as { src?: string; error?: string }
  if (!res.ok) {
    throw new Error(data.error || `Image edit failed (${res.status}).`)
  }
  if (!data.src) {
    throw new Error('Image edit endpoint returned no image.')
  }
  return { src: data.src }
}

export async function requestAiLogoSvg(payload: {
  prompt: string
  brandName: string
  style: import('./logoStudio').LogoSvgStyle
}): Promise<{ concepts: import('./logoStudio').LogoSvgConcept[] }> {
  const res = await requestDojoOperation('/api/ai/logo-svg')
  const data = (await res.json().catch(() => ({}))) as {
    concepts?: import('./logoStudio').LogoSvgConcept[]
    error?: string
  }
  if (!res.ok) {
    throw new Error(data.error || `Logo design request failed (${res.status}).`)
  }
  if (!Array.isArray(data.concepts) || data.concepts.length === 0) {
    throw new Error('No vector logo concepts were returned.')
  }
  return {
    concepts: data.concepts.slice(0, 2),
  }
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
  const res = await requestDojoOperation('/api/ai/fix-leaf')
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
export type AiModuleBlueprintItem = {
  id?: string
  title: string
  category?: string
  price?: string
  meta?: string
  summary: string
  body?: string
  badge?: string
}

export type AiModuleBlueprint = {
  type: import('./modules').ModuleType
  name: string
  slug: string
  heading: string
  subtitle: string
  items?: AiModuleBlueprintItem[]
  shippingNote?: string
  checkoutMode?: 'cart' | 'inquiry'
  currency?: string
  categories?: string[]
}

export type AiHomepageVariant = {
  title: string
  summary: string
  swatch: string
  heroKicker: string
  heroTitle: string
  heroSubtitle: string
  heroCta: string
  headerCta?: string
  footerTagline?: string
  bodyBg?: string
  headerBg?: string
  heroBg?: string
  compact?: boolean
}

export type AiPlanReviewPayload = {
  title: string
  summary: string
  scopeItems: Array<{ label: string; detail: string }>
  plannedSteps: string[]
}

export type AiPlanResponse =
  | AdvisoryResponse
  | (Extract<AdvisoryResponse,{stage:'planning-complete'}>&{localBinding:LocalPlanBinding})
  | {
      stage: 'clarify'
      reply: string
      archetype?: import('./modules').SiteArchetype
      questions: ClarifyingQuestion[]
    }
  | {
      stage: 'plan-review'
      reply: string
      archetype?: import('./modules').SiteArchetype
      brandName?: string
      planReview: AiPlanReviewPayload
    }
  | {
      stage: 'homepage-ab'
      reply: string
      archetype?: import('./modules').SiteArchetype
      brandName?: string
      variantA: AiHomepageVariant
      variantB: AiHomepageVariant
    }
  | {
      stage: 'add-module'
      reply: string
      module: AiModuleBlueprint
    }

export async function requestAiPlan(payload: {
  phase?: 'auto' | 'review' | 'build'
  intent: 'new-site' | 'add-module'
  prompt: string
  site: Site
  targetModuleType?: import('./modules').ModuleType
  answeredAssumptions?: Array<{ question: string; answer: string }>
  signal?: AbortSignal
}): Promise<AiPlanResponse> {
  const { signal, ...body } = payload
  const res = await requestDojoPlan(body, signal)
  const data = (await res.json().catch(() => ({}))) as Partial<AiPlanResponse> & { error?: string }
  if (!res.ok) {
    throw new Error(data.error || `AI planning failed (${res.status}).`)
  }
  if (!data.stage || typeof data.reply !== 'string') {
    throw new Error('Received an incomplete AI planning response.')
  }
  return data as AiPlanResponse
}

export async function requestAiExpandGraph(payload: {
  originalPrompt: string
  archetype?: import('./modules').SiteArchetype
  brandName?: string
  chosenLabel?: string
  chosenAccent?: string
  answeredAssumptions?: Array<{ question: string; answer: string }>
  signal?: AbortSignal
}): Promise<{ reply: string; modules: AiModuleBlueprint[] }> {
  const { signal, ...body } = payload
  const res = await fetchWithAbort('/api/ai/expand-graph', body, signal, 50000)
  const data = (await res.json().catch(() => ({}))) as { reply?: string; modules?: AiModuleBlueprint[]; error?: string }
  if (!res.ok) {
    throw new Error(data.error || `AI graph expansion failed (${res.status}).`)
  }
  return {
    reply: typeof data.reply === 'string' ? data.reply : 'Built remaining top-level pages and module graphs.',
    modules: Array.isArray(data.modules) ? data.modules : [],
  }
}

export async function buildHomepageSiteFromVariant(
  variant: AiHomepageVariant,
  brandName: string,
  archetype?: import('./modules').SiteArchetype,
  plan?: import('./modules').PendingBuildPlan,
): Promise<Site> {
  const safeAccent = isHexColor(variant.swatch) ? variant.swatch : '#e6f66a'
  const styles: Record<string, ElementStyle> = {}
  if (isHexColor(variant.bodyBg)) styles.body = { backgroundColor: variant.bodyBg }
  if (isHexColor(variant.headerBg)) {
    styles.header = { backgroundColor: variant.headerBg }
    styles.footer = { backgroundColor: variant.headerBg }
  }
  if (isHexColor(variant.heroBg)) styles['section-hero'] = { backgroundColor: variant.heroBg }

  return {
    title: (variant.heroTitle || brandName || 'Built with clarity.').slice(0, 140),
    subtitle: (variant.heroSubtitle || 'Designed cleanly around your audience.').slice(0, 260),
    accent: safeAccent,
    compact: Boolean(variant.compact),
    about: false,
    sections: ['hero'],
    heroOrder: ['kicker', 'title', 'subtitle', 'cta'],
    journeys: [],
    pages: [{ id: 'home', name: 'Home', slug: 'home', sections: ['hero'] }],
    activePageId: 'home',
    textOverrides: {
      brand: (brandName || 'STUDIO').toUpperCase().slice(0, 32),
      'footer-brand': (brandName || 'STUDIO').toUpperCase().slice(0, 32),
      'hero-kicker': (variant.heroKicker || 'Welcome').slice(0, 60),
      'hero-cta': (variant.heroCta || 'Explore').slice(0, 36),
      ...(variant.headerCta ? { 'header-cta': variant.headerCta.slice(0, 32) } : {}),
      ...(variant.footerTagline ? { 'footer-tagline': variant.footerTagline.slice(0, 90) } : {}),
    },
    styles,
    mediaOverrides: {},
    modules: [],
    archetype,
    buildPhase: 'awaiting-homepage-ab',
    buildPlan: plan,
  }
}

export async function convertBlueprintToModule(bp:AiModuleBlueprint):Promise<import('./site-modules/types').SiteModule>{
  const {convertModuleBlueprint}=await import('./site-modules/blueprint')
  return convertModuleBlueprint(bp)
}
