import type { ElementStyle, FaqItem, PricingPlan, Site, SitePage } from './builderData'

export type ModuleType =
  | 'store'
  | 'blog'
  | 'booking'
  | 'services'
  | 'app-workspace'
  | 'newsletter'
  | 'pricing'
  | 'faq'

export type SiteArchetype =
  | 'store'
  | 'blog'
  | 'law-firm'
  | 'web-app'
  | 'booking'
  | 'portfolio'
  | 'services'

export type SiteBuildPhase =
  | 'awaiting-clarification'
  | 'awaiting-homepage-ab'
  | 'local-preview'
  | 'compiled'

export type PendingBuildPlan = {
  originalPrompt: string
  archetype: SiteArchetype
  brandName: string
  answers: Array<{ question: string; answer: string }>
  chosenHomepage?: 'A' | 'B'
}

export type ModuleOwnedKeys = {
  pageIds: string[]
  sectionIds: string[]
  textKeys: string[]
  styleKeys: string[]
  mediaKeys: string[]
  hookIds: string[]
}

export type StoreProduct = {
  id: string
  name: string
  category: string
  price: number
  description: string
  badge?: string
  imageIndex: number
  inStock: boolean
}

export type StoreModuleData = {
  kind: 'store'
  heading: string
  subtitle: string
  currency: string
  shippingNote: string
  checkoutMode: 'cart' | 'inquiry'
  categories: string[]
  products: StoreProduct[]
}

export type BlogPost = {
  id: string
  title: string
  category: string
  author: string
  date: string
  readTime: string
  excerpt: string
  body: string
  featured?: boolean
  imageIndex: number
}

export type BlogModuleData = {
  kind: 'blog'
  heading: string
  subtitle: string
  categories: string[]
  authors: string[]
  posts: BlogPost[]
}

export type BookingService = {
  id: string
  name: string
  duration: string
  price: string
  provider: string
  description: string
}

export type BookingModuleData = {
  kind: 'booking'
  heading: string
  subtitle: string
  timezone: string
  services: BookingService[]
  timeSlots: string[]
}

export type ServiceArea = {
  id: string
  title: string
  summary: string
  details: string
  lead: string
}

export type ServicesModuleData = {
  kind: 'services'
  heading: string
  subtitle: string
  intakeHeading: string
  practiceAreas: ServiceArea[]
  team: Array<{ id: string; name: string; role: string; bio: string }>
  caseHighlights: Array<{ id: string; metric: string; label: string }>
}

export type WorkspaceItem = {
  id: string
  title: string
  status: 'Active' | 'Review' | 'Done'
  tag: string
  meta: string
}

export type AppWorkspaceModuleData = {
  kind: 'app-workspace'
  heading: string
  subtitle: string
  metrics: Array<{ label: string; value: string; note: string }>
  filters: string[]
  items: WorkspaceItem[]
  onboardingSteps: string[]
}

export type NewsletterModuleData = {
  kind: 'newsletter'
  heading: string
  subtitle: string
  cadence: string
  placeholder: string
  buttonLabel: string
}

export type PricingModuleData = {
  kind: 'pricing'
  heading: string
  subtitle: string
  plans: PricingPlan[]
}

export type FaqModuleData = {
  kind: 'faq'
  heading: string
  subtitle: string
  items: FaqItem[]
}

export type ModuleData =
  | StoreModuleData
  | BlogModuleData
  | BookingModuleData
  | ServicesModuleData
  | AppWorkspaceModuleData
  | NewsletterModuleData
  | PricingModuleData
  | FaqModuleData

export type SiteModule = {
  id: string
  type: ModuleType
  name: string
  slug: string
  rootPageId: string
  capabilities: string[]
  ownedKeys: ModuleOwnedKeys
  data: ModuleData
}

export const MODULE_TYPE_LABELS: Record<ModuleType, string> = {
  store: 'Store',
  blog: 'Blog',
  booking: 'Booking',
  services: 'Services',
  'app-workspace': 'App Workspace',
  newsletter: 'Newsletter',
  pricing: 'Pricing',
  faq: 'FAQ',
}

export function slugifyModule(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 28) || 'module'
  )
}

export function buildModuleOwnedKeys(module: Omit<SiteModule, 'ownedKeys'>): ModuleOwnedKeys {
  const prefix = `mod-${module.id}`
  const pageIds = [module.rootPageId]
  const sectionIds = [`section-${prefix}`]
  const textKeys = [`nav-page-${module.rootPageId}`, `${prefix}-heading`, `${prefix}-subtitle`]
  const styleKeys = [`nav-page-${module.rootPageId}`, `section-${prefix}`, `${prefix}-grid`, `${prefix}-heading`]
  const mediaKeys: string[] = []
  const hookIds = [...module.capabilities]

  if (module.data.kind === 'store') {
    for (const p of module.data.products) {
      const pid = `${prefix}-prod-${p.id}`
      mediaKeys.push(`${pid}-img`)
      styleKeys.push(pid)
      textKeys.push(`${pid}-name`, `${pid}-price`, `${pid}-desc`)
    }
  } else if (module.data.kind === 'blog') {
    for (const p of module.data.posts) {
      const pid = `${prefix}-post-${p.id}`
      mediaKeys.push(`${pid}-img`)
      styleKeys.push(pid)
      textKeys.push(`${pid}-title`, `${pid}-excerpt`)
    }
  } else if (module.data.kind === 'booking') {
    for (const s of module.data.services) {
      const sid = `${prefix}-svc-${s.id}`
      styleKeys.push(sid)
      textKeys.push(`${sid}-name`, `${sid}-price`)
    }
  } else if (module.data.kind === 'services') {
    for (const a of module.data.practiceAreas) {
      const aid = `${prefix}-area-${a.id}`
      styleKeys.push(aid)
      textKeys.push(`${aid}-title`, `${aid}-summary`)
    }
  } else if (module.data.kind === 'app-workspace') {
    for (const item of module.data.items) {
      const iid = `${prefix}-item-${item.id}`
      styleKeys.push(iid)
      textKeys.push(`${iid}-title`)
    }
  } else if (module.data.kind === 'pricing') {
    for (const plan of module.data.plans) {
      const pid = `${prefix}-plan-${plan.id}`
      styleKeys.push(pid)
      textKeys.push(`${pid}-name`, `${pid}-price`, `${pid}-cta`)
    }
  } else if (module.data.kind === 'faq') {
    for (const faq of module.data.items) {
      const fid = `${prefix}-faq-${faq.id}`
      styleKeys.push(fid)
      textKeys.push(`${fid}-q`, `${fid}-a`)
    }
  }

  return {
    pageIds: Array.from(new Set(pageIds)),
    sectionIds: Array.from(new Set(sectionIds)),
    textKeys: Array.from(new Set(textKeys)),
    styleKeys: Array.from(new Set(styleKeys)),
    mediaKeys: Array.from(new Set(mediaKeys)),
    hookIds: Array.from(new Set(hookIds)),
  }
}

export function normalizeModule(raw: SiteModule): SiteModule {
  const type = raw.type
  const slug = slugifyModule(raw.slug || raw.name || type)
  const id = slugifyModule(raw.id || `${type}-${slug}`)
  const rootPageId = raw.rootPageId || `modpage-${id}`
  const base: Omit<SiteModule, 'ownedKeys'> = {
    id,
    type,
    name: (raw.name || MODULE_TYPE_LABELS[type] || 'Module').trim().slice(0, 32),
    slug,
    rootPageId,
    capabilities: Array.isArray(raw.capabilities) && raw.capabilities.length > 0
      ? raw.capabilities.slice(0, 12)
      : defaultCapabilitiesFor(type),
    data: raw.data,
  }
  return {
    ...base,
    ownedKeys: buildModuleOwnedKeys(base),
  }
}

export function defaultCapabilitiesFor(type: ModuleType): string[] {
  switch (type) {
    case 'store':
      return ['category-filter', 'product-detail-view', 'cart-state', 'checkout-validation']
    case 'blog':
      return ['category-filter', 'post-search', 'article-reader-view', 'subscribe-hook']
    case 'booking':
      return ['service-selection', 'slot-selection', 'booking-validation', 'confirmation-state']
    case 'services':
      return ['practice-area-drawer', 'team-directory', 'intake-validation']
    case 'app-workspace':
      return ['workspace-tabs', 'status-filter', 'item-create-toggle', 'onboarding-checklist']
    case 'newsletter':
      return ['email-validation', 'subscribe-state']
    case 'pricing':
      return ['tier-comparison', 'billing-selection']
    case 'faq':
      return ['disclosure-accordion', 'question-search']
  }
}

export function createDefaultModule(type: ModuleType, nameOverride?: string): SiteModule {
  const id = slugifyModule(type)
  const name = nameOverride?.trim() || MODULE_TYPE_LABELS[type]
  const slug = slugifyModule(name)
  const rootPageId = `modpage-${id}`

  let data: ModuleData
  switch (type) {
    case 'store':
      data = {
        kind: 'store',
        heading: 'Shop the collection',
        subtitle: 'Thoughtfully crafted goods ready to ship directly to your door.',
        currency: '$',
        shippingNote: 'Free shipping on orders over $120',
        checkoutMode: 'cart',
        categories: ['All', 'Featured', 'New Arrivals', 'Essentials'],
        products: [
          {
            id: 'signature-piece',
            name: 'Signature Edition',
            category: 'Featured',
            price: 94,
            description: 'Our bestselling everyday piece finished by hand in small batches.',
            badge: 'Bestseller',
            imageIndex: 1,
            inStock: true,
          },
          {
            id: 'studio-set',
            name: 'Studio Pair Set',
            category: 'New Arrivals',
            price: 128,
            description: 'A balanced duo designed to live together on your table or desk.',
            badge: 'New',
            imageIndex: 2,
            inStock: true,
          },
          {
            id: 'daily-object',
            name: 'Everyday Vessel',
            category: 'Essentials',
            price: 58,
            description: 'Clean silhouette, durable finish, built for daily rituals.',
            imageIndex: 3,
            inStock: true,
          },
        ],
      }
      break
    case 'blog':
      data = {
        kind: 'blog',
        heading: 'Journal & dispatches',
        subtitle: 'Essays, field notes, and practical guides from the people behind the work.',
        categories: ['All', 'Guides', 'Process', 'Stories'],
        authors: ['Maya Lin', 'Jonas Berg', 'Elena Ruiz'],
        posts: [
          {
            id: 'craft-notes',
            title: 'Why slower work holds up better over time',
            category: 'Process',
            author: 'Maya Lin',
            date: 'May 12, 2026',
            readTime: '5 min read',
            excerpt: 'What happens when you give material, structure, and readers enough room to breathe.',
            body: 'Good craft rarely announces itself on the first glance. It shows up months later in how a surface ages, how clearly a page communicates, and how effortlessly a small detail solves a real friction point. In this dispatch we share the exact review checklist we run before releasing anything new.',
            featured: true,
            imageIndex: 1,
          },
          {
            id: 'field-guide',
            title: 'A practical starting guide for first-time buyers',
            category: 'Guides',
            author: 'Jonas Berg',
            date: 'May 4, 2026',
            readTime: '4 min read',
            excerpt: 'Everything to compare before picking the option that fits your routine.',
            body: 'Start by narrowing the core use case rather than chasing feature counts. Most teams and households get far more mileage out of two dependable essentials than a crowded shelf of single-purpose items. We walk through sizing, care, and simple maintenance habits below.',
            imageIndex: 2,
          },
          {
            id: 'behind-studio',
            title: 'Inside our spring release workshop',
            category: 'Stories',
            author: 'Elena Ruiz',
            date: 'Apr 21, 2026',
            readTime: '6 min read',
            excerpt: 'Sketches, dead ends, and the three iterations that shaped the final lineup.',
            body: 'Every release begins with a stack of rough notes gathered from customers over the previous season. Twice a year we clear the main table, line up early prototypes side by side, and keep only what earns its place through daily use.',
            imageIndex: 3,
          },
        ],
      }
      break
    case 'booking':
      data = {
        kind: 'booking',
        heading: 'Book a session',
        subtitle: 'Choose a service, pick a time that works, and reserve your spot instantly.',
        timezone: 'Local time',
        services: [
          {
            id: 'intro-consult',
            name: 'Initial Consultation',
            duration: '30 min',
            price: 'Free',
            provider: 'Lead Specialist',
            description: 'Quick discovery session to scope goals, timeline, and recommended next steps.',
          },
          {
            id: 'deep-session',
            name: 'Working Session',
            duration: '60 min',
            price: '$140',
            provider: 'Senior Advisor',
            description: 'Hands-on planning and tailored execution strategy with written follow-up.',
          },
          {
            id: 'private-review',
            name: 'Full Strategy Review',
            duration: '90 min',
            price: '$240',
            provider: 'Principal Director',
            description: 'Comprehensive audit, prioritized roadmap, and 14-day email check-in.',
          },
        ],
        timeSlots: ['09:00 AM', '10:30 AM', '01:00 PM', '02:30 PM', '04:00 PM'],
      }
      break
    case 'services':
      data = {
        kind: 'services',
        heading: 'Practice areas & counsel',
        subtitle: 'Direct senior representation with clear timelines and transparent communication.',
        intakeHeading: 'Request a confidential review',
        practiceAreas: [
          {
            id: 'advisory',
            title: 'Strategic Advisory',
            summary: 'Proactive counsel tailored for founders, executives, and growing organizations.',
            details: 'We review agreements, evaluate risk early, and structure clean terms so decisions move forward without surprise delays.',
            lead: 'Claire Mercer',
          },
          {
            id: 'contracts',
            title: 'Contracts & Agreements',
            summary: 'Clear drafting and negotiation for partnerships, vendors, and commercial deals.',
            details: 'Every document is written in plain language with practical protections around deliverables, IP ownership, and exit terms.',
            lead: 'David Okafor',
          },
          {
            id: 'disputes',
            title: 'Dispute Resolution',
            summary: 'Measured negotiation and decisive advocacy when high-stakes matters arise.',
            details: 'We prioritize swift, pragmatic resolutions first while preparing every matter rigorously from day one.',
            lead: 'Claire Mercer',
          },
        ],
        team: [
          { id: 'claire', name: 'Claire Mercer', role: 'Managing Partner', bio: '14 years advising founders and private clients on complex matters.' },
          { id: 'david', name: 'David Okafor', role: 'Senior Counsel', bio: 'Specializes in commercial agreements, licensing, and strategic deals.' },
        ],
        caseHighlights: [
          { id: 'matters', metric: '320+', label: 'Matters resolved' },
          { id: 'response', metric: '< 24h', label: 'Average response' },
          { id: 'satisfaction', metric: '98%', label: 'Client retention' },
        ],
      }
      break
    case 'app-workspace':
      data = {
        kind: 'app-workspace',
        heading: 'Workspace overview',
        subtitle: 'Track live items, filter by status, and organize daily execution in one place.',
        metrics: [
          { label: 'Active items', value: '12', note: '+3 this week' },
          { label: 'In review', value: '4', note: '2 due today' },
          { label: 'Completed', value: '28', note: '92% on time' },
        ],
        filters: ['All', 'Active', 'Review', 'Done'],
        items: [
          { id: 'launch-brief', title: 'Finalize Q3 launch brief', status: 'Active', tag: 'Strategy', meta: 'Due Thu' },
          { id: 'onboarding-copy', title: 'Refine welcome checklist copy', status: 'Review', tag: 'Product', meta: 'Due Fri' },
          { id: 'qa-sweep', title: 'Run release readiness sweep', status: 'Done', tag: 'Ops', meta: 'Completed' },
          { id: 'pricing-audit', title: 'Verify annual plan pricing', status: 'Active', tag: 'Growth', meta: 'Next week' },
        ],
        onboardingSteps: ['Invite your team', 'Add your first active item', 'Set weekly review reminders'],
      }
      break
    case 'newsletter':
      data = {
        kind: 'newsletter',
        heading: 'Stay in the loop',
        subtitle: 'One thoughtful note each week covering new releases, ideas, and early access.',
        cadence: 'Weekly · No spam · Unsubscribe anytime',
        placeholder: 'you@example.com',
        buttonLabel: 'Subscribe',
      }
      break
    case 'pricing':
      data = {
        kind: 'pricing',
        heading: 'Simple, transparent pricing',
        subtitle: 'Start lean and scale cleanly as your needs grow.',
        plans: [
          {
            id: 'starter',
            name: 'Starter',
            price: '$29',
            cadence: 'per month',
            description: 'Everything required to get moving quickly.',
            features: ['Core workspace access', 'Email support', 'Standard exports'],
            cta: 'Start free',
          },
          {
            id: 'growth',
            name: 'Growth',
            price: '$79',
            cadence: 'per month',
            description: 'Built for growing teams needing automation and priority support.',
            features: ['Unlimited items & pages', 'Priority response', 'Team collaboration'],
            cta: 'Choose Growth',
            highlighted: true,
          },
          {
            id: 'studio',
            name: 'Custom',
            price: '$199',
            cadence: 'per month',
            description: 'Dedicated onboarding and tailored workflows.',
            features: ['Dedicated strategist', 'Custom integrations', 'SLA coverage'],
            cta: 'Talk to us',
          },
        ],
      }
      break
    case 'faq':
      data = {
        kind: 'faq',
        heading: 'Frequently asked questions',
        subtitle: 'Clear answers to the details people ask most.',
        items: [
          { id: 'start', question: 'How quickly can we get started?', answer: 'Most clients are set up and live within a single afternoon with guided onboarding.' },
          { id: 'changes', question: 'Can I add or remove features later?', answer: 'Yes—every module is independent and can be added or removed without affecting the rest of your site.' },
          { id: 'support', question: 'How does support work?', answer: 'Reach out anytime by email or through the intake form; we reply within one business day.' },
        ],
      }
      break
  }

  return normalizeModule({
    id,
    type,
    name,
    slug,
    rootPageId,
    capabilities: defaultCapabilitiesFor(type),
    ownedKeys: { pageIds: [], sectionIds: [], textKeys: [], styleKeys: [], mediaKeys: [], hookIds: [] },
    data,
  })
}

export function countModuleDependencies(module: SiteModule): number {
  const owned = module.ownedKeys
  let dataCount = 0
  switch (module.data.kind) {
    case 'store':
      dataCount = module.data.products.length + module.data.categories.length + 2
      break
    case 'blog':
      dataCount = module.data.posts.length + module.data.categories.length + module.data.authors.length
      break
    case 'booking':
      dataCount = module.data.services.length + module.data.timeSlots.length + 1
      break
    case 'services':
      dataCount = module.data.practiceAreas.length + module.data.team.length + module.data.caseHighlights.length
      break
    case 'app-workspace':
      dataCount = module.data.items.length + module.data.metrics.length + module.data.onboardingSteps.length
      break
    case 'pricing':
      dataCount = module.data.plans.length
      break
    case 'faq':
      dataCount = module.data.items.length
      break
    case 'newsletter':
      dataCount = 3
      break
  }
  return (
    owned.pageIds.length +
    owned.sectionIds.length +
    owned.hookIds.length +
    owned.mediaKeys.length +
    dataCount
  )
}

export function attachModuleToSite(site: Site, rawModule: SiteModule): Site {
  const module = normalizeModule(rawModule)
  const existingModules = (site.modules ?? []).map(normalizeModule)
  const existingPages = (site.pages ?? []).map(p => ({ ...p, sections: [...p.sections] }))

  // Avoid duplicate IDs or slugs on attachment
  const usedSlugs = new Set(existingPages.filter(p => p.moduleId !== module.id).map(p => p.slug))
  let slug = module.slug
  let suffix = 2
  while (usedSlugs.has(slug)) {
    slug = `${module.slug}-${suffix++}`
  }
  const finalized = normalizeModule({
    ...module,
    slug,
  })

  const filteredModules = existingModules.filter(m => m.id !== finalized.id)
  const nextModules = [...filteredModules, finalized]

  const existingPageIdx = existingPages.findIndex(p => p.id === finalized.rootPageId || p.moduleId === finalized.id)
  const modulePage: SitePage = {
    id: finalized.rootPageId,
    name: finalized.name,
    slug: finalized.slug,
    sections: [],
    moduleId: finalized.id,
  }
  if (existingPageIdx >= 0) {
    existingPages[existingPageIdx] = modulePage
  } else {
    existingPages.push(modulePage)
  }

  return {
    ...site,
    modules: nextModules,
    pages: existingPages,
    activePageId: finalized.rootPageId,
    sections: [],
    buildPhase: 'compiled',
  }
}

export function cascadeDeleteModule(
  site: Site,
  moduleId: string,
): { site: Site; removedModule: SiteModule | null; removedDependencyCount: number } {
  const existingModules = (site.modules ?? []).map(normalizeModule)
  const target = existingModules.find(m => m.id === moduleId)
  if (!target) {
    return { site, removedModule: null, removedDependencyCount: 0 }
  }

  const owned = target.ownedKeys
  const ownedPageIds = new Set(owned.pageIds)
  const ownedSectionIds = new Set(owned.sectionIds)
  const ownedTextKeys = new Set(owned.textKeys)
  const ownedStyleKeys = new Set(owned.styleKeys)
  const ownedMediaKeys = new Set(owned.mediaKeys)

  const nextModules = existingModules.filter(m => m.id !== target.id)
  const nextPages = (site.pages ?? []).filter(p => !ownedPageIds.has(p.id) && p.moduleId !== target.id)

  // Always preserve at least a Home page so App Core stays valid
  const safePages: SitePage[] =
    nextPages.length > 0
      ? nextPages
      : [{ id: 'home', name: 'Home', slug: 'home', sections: ['hero'] }]

  const nextTextOverrides: Record<string, string> = {}
  let strippedOverrides = 0
  for (const [k, v] of Object.entries(site.textOverrides ?? {})) {
    if (ownedTextKeys.has(k) || k.startsWith(`mod-${target.id}-`)) {
      strippedOverrides += 1
      continue
    }
    nextTextOverrides[k] = v
  }

  const nextStyles: Record<string, ElementStyle> = {}
  for (const [k, v] of Object.entries(site.styles ?? {})) {
    if (ownedStyleKeys.has(k) || ownedSectionIds.has(k) || k.startsWith(`mod-${target.id}-`) || k.startsWith(`section-mod-${target.id}`)) {
      strippedOverrides += 1
      continue
    }
    nextStyles[k] = v
  }

  const nextMediaOverrides: Site['mediaOverrides'] = {}
  for (const [k, v] of Object.entries(site.mediaOverrides ?? {})) {
    if (ownedMediaKeys.has(k) || k.startsWith(`mod-${target.id}-`)) {
      strippedOverrides += 1
      continue
    }
    nextMediaOverrides[k] = v
  }

  const activeStillExists = safePages.some(p => p.id === site.activePageId)
  const nextActivePage = activeStillExists ? safePages.find(p => p.id === site.activePageId)! : safePages[0]

  const removedDependencyCount = countModuleDependencies(target) + strippedOverrides

  return {
    site: {
      ...site,
      modules: nextModules,
      pages: safePages,
      activePageId: nextActivePage.id,
      sections: [...nextActivePage.sections],
      textOverrides: nextTextOverrides,
      styles: nextStyles,
      mediaOverrides: nextMediaOverrides,
    },
    removedModule: target,
    removedDependencyCount,
  }
}

export function detectModuleTypeFromText(text: string): ModuleType | null {
  const lower = text.toLowerCase()
  if (/\b(store|shop|ecommerce|e-commerce|catalog|products?|cart|checkout|merch|boutique)\b/.test(lower)) return 'store'
  if (/\b(blog|articles?|journal|posts?|editorial|magazine|dispatches|news)\b/.test(lower)) return 'blog'
  if (/\b(booking|appointments?|schedule|calendar|reservations?|consultations?)\b/.test(lower)) return 'booking'
  if (/\b(law|legal|attorney|firm|practice areas?|counsel|services?|agency|intake)\b/.test(lower)) return 'services'
  if (/\b(workspace|dashboard|web\s*app|saas|portal|tracker|productivity|crm|app)\b/.test(lower)) return 'app-workspace'
  if (/\b(newsletter|subscribe|email\s*list|mailing\s*list)\b/.test(lower)) return 'newsletter'
  if (/\b(pricing|plans?|tiers?|subscriptions?)\b/.test(lower)) return 'pricing'
  if (/\b(faq|questions|help\s*center)\b/.test(lower)) return 'faq'
  return null
}

export function findMatchingModule(site: Site, text: string): SiteModule | null {
  const modules = (site.modules ?? []).map(normalizeModule)
  if (modules.length === 0) return null
  const lower = text.toLowerCase()

  // Exact name or slug match first
  for (const mod of modules) {
    const nameMatch = mod.name.toLowerCase()
    const slugMatch = mod.slug.toLowerCase()
    if (lower.includes(nameMatch) || lower.includes(slugMatch)) {
      return mod
    }
  }

  // Fallback to detected module type
  const type = detectModuleTypeFromText(lower)
  if (type) {
    return modules.find(m => m.type === type) ?? null
  }
  return null
}

export type ChatIntentResult =
  | { kind: 'delete-module'; module: SiteModule }
  | { kind: 'add-module'; moduleType: ModuleType }
  | { kind: 'new-site'; suggestedModuleType: ModuleType | null }
  | { kind: 'edit' }

export function classifyChatIntent(text: string, site: Site, hasSelectedElements: boolean): ChatIntentResult {
  const lower = text.trim().toLowerCase()
  if (hasSelectedElements) return { kind: 'edit' }

  // 1. Delete module intent
  const isDeleteVerb = /\b(delete|remove|drop|uninstall|strip|clear|get rid of)\b/.test(lower)
  if (isDeleteVerb) {
    const matched = findMatchingModule(site, lower)
    if (matched) {
      return { kind: 'delete-module', module: matched }
    }
  }

  // 2. New site build intent (from fresh prompt or explicit rebuild)
  const isBuildSiteVerb =
    /\b(build|create|make|design|launch|start)\b.*\b(site|website|app|store|shop|blog|firm|portfolio|platform|portal|landing)\b/.test(lower)
  const isExplicitModuleAdd =
    /\b(add|attach|install|include|create|build)\b.*\b(store|shop|blog|journal|booking|services?|practice areas?|workspace|dashboard|newsletter|pricing|faq|module)\b/.test(lower)

  if (
    isBuildSiteVerb &&
    !/\b(add|attach|install)\b/.test(lower) &&
    !/\b(section|pricing|faq|testimonials|about|our story|newsletter)\b/.test(lower)
  ) {
    // Only treat as a brand new two-stage site build when explicitly asking for a whole website/store/app/blog/firm
    if (/\b(website|site|web\s*app|law\s*firm|portfolio|platform|portal|my\s+own|from\s+scratch|new\s+(store|shop|blog|site|app))\b/.test(lower)) {
      return { kind: 'new-site', suggestedModuleType: detectModuleTypeFromText(lower) }
    }
  }

  // 3. Add module intent
  if (isExplicitModuleAdd) {
    const moduleType = detectModuleTypeFromText(lower)
    if (moduleType) {
      return { kind: 'add-module', moduleType }
    }
  }

  return { kind: 'edit' }
}

function escapeHtml(value: string) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}

export function renderModulePageHtml(
  rawModule: SiteModule,
  site: Site,
  images: string[],
  styleAttrFn: (style?: ElementStyle, extra?: string) => string,
): string {
  const mod = normalizeModule(rawModule)
  const prefix = `mod-${mod.id}`
  const txt = (id: string, fallback: string) => site.textOverrides[id] ?? fallback
  const mediaSrc = (id: string, idx: number) => site.mediaOverrides[id]?.src || images[idx % images.length] || images[0] || ''
  const sectionStyle = styleAttrFn(site.styles[`section-${prefix}`])
  const heading = escapeHtml(txt(`${prefix}-heading`, mod.data.heading))
  const subtitle = escapeHtml(txt(`${prefix}-subtitle`, mod.data.subtitle))

  const headHtml = `
    <div class="os-mod-head">
      <div class="section-label">${escapeHtml(mod.name.toUpperCase())}</div>
      <h2 data-el="${prefix}-heading"${styleAttrFn(site.styles[`${prefix}-heading`])}>${heading}</h2>
      <p data-el="${prefix}-subtitle" class="sub"${styleAttrFn(site.styles[`${prefix}-subtitle`])}>${subtitle}</p>
    </div>`

  if (mod.data.kind === 'store') {
    const storeData = mod.data
    const cats = storeData.categories.length > 0 ? storeData.categories : ['All']
    const filterHtml = cats
      .map((c, idx) => `<button type="button" class="os-mod-pill${idx === 0 ? ' is-active' : ''}" data-store-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`)
      .join('')
    const productsHtml = storeData.products
      .map(p => {
        const pid = `${prefix}-prod-${p.id}`
        const img = mediaSrc(`${pid}-img`, p.imageIndex)
        const priceLabel = `${storeData.currency}${p.price}`
        return `<article data-el="${pid}" class="os-store-card" data-category="${escapeHtml(p.category)}" data-product-id="${escapeHtml(p.id)}" data-product-name="${escapeHtml(p.name)}" data-product-price="${p.price}" data-product-currency="${escapeHtml(storeData.currency)}" data-product-desc="${escapeHtml(p.description)}" data-in-stock="${p.inStock ? 'true' : 'false'}"${styleAttrFn(site.styles[pid])}>
          <div class="os-store-media">
            <img data-el="${pid}-img" src="${escapeHtml(img)}" alt="${escapeHtml(p.name)}">
            ${p.badge ? `<span class="os-store-badge">${escapeHtml(p.badge)}</span>` : ''}
          </div>
          <div class="os-store-body">
            <div class="os-store-row">
              <strong data-el="${pid}-name">${escapeHtml(txt(`${pid}-name`, p.name))}</strong>
              <span data-el="${pid}-price" class="os-store-price">${escapeHtml(txt(`${pid}-price`, priceLabel))}</span>
            </div>
            <p data-el="${pid}-desc">${escapeHtml(txt(`${pid}-desc`, p.description))}</p>
            <div class="os-store-actions">
              <button type="button" class="os-mod-btn-ghost" data-store-detail="${escapeHtml(p.id)}">Details</button>
              <button type="button" class="os-mod-btn" data-store-add="${escapeHtml(p.id)}"${p.inStock ? '' : ' disabled'}>${!p.inStock ? 'Out of stock' : storeData.checkoutMode === 'inquiry' ? 'Inquire' : 'Add to cart'}</button>
            </div>
          </div>
        </article>`
      })
      .join('')

    return `<section data-el="section-${prefix}" class="os-mod-section" data-module-id="${escapeHtml(mod.id)}" data-module-type="store" data-checkout-mode="${storeData.checkoutMode}"${sectionStyle}>
      <div class="os-store-topbar">
        ${headHtml}
        <button type="button" class="os-cart-toggle" data-cart-open>Cart <span data-cart-count>0</span></button>
      </div>
      <div class="os-store-meta">
        <div class="os-mod-filters" role="tablist" aria-label="Product categories">${filterHtml}</div>
        <span class="os-store-ship">${escapeHtml(mod.data.shippingNote)}</span>
      </div>
      <div data-el="${prefix}-grid" class="os-store-grid"${styleAttrFn(site.styles[`${prefix}-grid`])}>${productsHtml}</div>
      <div class="os-mod-drawer" data-store-drawer hidden>
        <div class="os-mod-drawer-card">
          <div class="os-mod-drawer-head">
            <strong data-drawer-title>Your Cart</strong>
            <button type="button" class="os-mod-close" data-drawer-close aria-label="Close">✕</button>
          </div>
          <div data-drawer-body class="os-mod-drawer-body"></div>
        </div>
      </div>
    </section>`
  }

  if (mod.data.kind === 'blog') {
    const journal=site.sourceKind==='ourstudio.blog.v1'&&mod.id==='blog'
    const cats = mod.data.categories.length > 0 ? mod.data.categories : ['All']
    const filterHtml = cats
      .map((c, idx) => `<button type="button" class="os-mod-pill${idx === 0 ? ' is-active' : ''}" data-blog-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`)
      .join('')
    const postsHtml = mod.data.posts
      .map(p => {
        const pid = `${prefix}-post-${p.id}`
        const img = journal ? site.mediaOverrides[`${pid}-img`]?.src : mediaSrc(`${pid}-img`, p.imageIndex)
        return `<article data-el="${pid}" class="os-blog-card${p.featured ? ' is-featured' : ''}" data-category="${escapeHtml(p.category)}" data-post-title="${escapeHtml(txt(`${pid}-title`,p.title))}" data-post-meta="${escapeHtml([p.author,p.date,p.readTime].filter(Boolean).join(' · '))}" data-post-body="${escapeHtml(p.body)}"${styleAttrFn(site.styles[pid])}>
          ${img?`<img data-el="${pid}-img" src="${escapeHtml(img)}" alt="${escapeHtml(p.title)}">`:''}
          <div class="os-blog-body">
            <div class="os-blog-meta">${escapeHtml(p.category)} · ${escapeHtml(p.readTime)}</div>
            <strong data-el="${pid}-title">${escapeHtml(txt(`${pid}-title`, p.title))}</strong>
            <p data-el="${pid}-excerpt">${escapeHtml(txt(`${pid}-excerpt`, p.excerpt))}</p>
            <div class="os-blog-foot">
              <span>${escapeHtml([p.author,p.date].filter(Boolean).join(' · '))}</span>
              <button type="button" class="os-mod-btn-ghost" data-blog-read>Read article ↗</button>
            </div>
          </div>
        </article>`
      })
      .join('')
    return `<section data-el="section-${prefix}" class="os-mod-section" data-module-id="${escapeHtml(mod.id)}" data-module-type="blog"${sectionStyle}>
      ${headHtml}
      <div class="os-store-meta">
        <div class="os-mod-filters">${filterHtml}</div>
        <input type="search" class="os-mod-search" data-blog-search placeholder="Search articles…" aria-label="Search articles">
      </div>
      <div data-el="${prefix}-grid" ${journal?'id="articles"':''} class="os-blog-grid"${styleAttrFn(site.styles[`${prefix}-grid`])}>${postsHtml||(journal?'<p>No articles yet.</p>':'')}</div>
${journal?'':`      <form class="os-mod-subscribe" data-mod-subscribe>
        <div><strong>Get new dispatches</strong><span>Sent when a new essay publishes.</span></div>
        <div class="os-mod-sub-row">
          <input type="email" required placeholder="you@example.com" aria-label="Email address">
          <button type="submit" class="os-mod-btn">Subscribe</button>
        </div>
        <span class="os-mod-feedback" data-sub-feedback role="status" aria-live="polite">Preview only — use test details. Subscription delivery is not connected.</span>
      </form>`}
      <div class="os-mod-drawer" data-blog-drawer hidden>
        <div class="os-mod-drawer-card">
          <div class="os-mod-drawer-head">
            <strong data-blog-drawer-title>Article</strong>
            <button type="button" class="os-mod-close" data-blog-close aria-label="Close">✕</button>
          </div>
          <div class="os-blog-meta" data-blog-drawer-meta style="margin-bottom:12px"></div>
          <p data-blog-drawer-body style="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7;max-width:60ch;margin:0"></p>
        </div>
      </div>
    </section>`
  }

  if (mod.data.kind === 'booking') {
    const servicesHtml = mod.data.services
      .map((s, idx) => {
        const sid = `${prefix}-svc-${s.id}`
        return `<button type="button" data-el="${sid}" class="os-book-card${idx === 0 ? ' is-active' : ''}" data-book-service="${escapeHtml(s.name)}"${styleAttrFn(site.styles[sid])}>
          <div class="os-store-row"><strong data-el="${sid}-name">${escapeHtml(txt(`${sid}-name`, s.name))}</strong><span data-el="${sid}-price" class="os-store-price">${escapeHtml(txt(`${sid}-price`, s.price))}</span></div>
          <small>${escapeHtml(s.duration)} · ${escapeHtml(s.provider)}</small>
          <p>${escapeHtml(s.description)}</p>
        </button>`
      })
      .join('')
    const slotsHtml = mod.data.timeSlots
      .map((slot, idx) => `<button type="button" class="os-mod-pill${idx === 0 ? ' is-active' : ''}" data-book-slot="${escapeHtml(slot)}">${escapeHtml(slot)}</button>`)
      .join('')
    return `<section data-el="section-${prefix}" class="os-mod-section" data-module-id="${escapeHtml(mod.id)}" data-module-type="booking"${sectionStyle}>
      ${headHtml}
      <div class="os-book-layout">
        <div data-el="${prefix}-grid" class="os-book-list"${styleAttrFn(site.styles[`${prefix}-grid`])}>${servicesHtml}</div>
        <form class="os-book-panel" data-book-form>
          <strong>Pick a date &amp; time</strong>
          <label class="os-mod-field"><span>Date</span><input type="date" required data-book-date></label>
          <div class="os-mod-filters" style="margin:6px 0 4px">${slotsHtml}</div>
          <label class="os-mod-field"><span>Your name</span><input type="text" required placeholder="Alex Rivera" data-book-name></label>
          <label class="os-mod-field"><span>Email</span><input type="email" required placeholder="alex@example.com" data-book-email></label>
          <button type="submit" class="os-mod-btn" style="width:100%;justify-content:center">Preview reservation</button>
          <span class="os-mod-feedback" data-book-feedback></span>
        </form>
      </div>
    </section>`
  }

  if (mod.data.kind === 'services') {
    const metricsHtml = mod.data.caseHighlights
      .map(m => `<div class="os-stat-card"><strong>${escapeHtml(m.metric)}</strong><span>${escapeHtml(m.label)}</span></div>`)
      .join('')
    const areasHtml = mod.data.practiceAreas
      .map((a, idx) => {
        const aid = `${prefix}-area-${a.id}`
        return `<details data-el="${aid}" class="os-svc-card"${idx === 0 ? ' open' : ''}${styleAttrFn(site.styles[aid])}>
          <summary><strong data-el="${aid}-title">${escapeHtml(txt(`${aid}-title`, a.title))}</strong><span aria-hidden="true">+</span></summary>
          <p data-el="${aid}-summary">${escapeHtml(txt(`${aid}-summary`, a.summary))}</p>
          <p class="os-svc-detail">${escapeHtml(a.details)}</p>
          <small>Lead: ${escapeHtml(a.lead)}</small>
        </details>`
      })
      .join('')
    const teamHtml = mod.data.team
      .map(t => `<article class="os-team-card"><strong>${escapeHtml(t.name)}</strong><span>${escapeHtml(t.role)}</span><p>${escapeHtml(t.bio)}</p></article>`)
      .join('')
    return `<section data-el="section-${prefix}" class="os-mod-section" data-module-id="${escapeHtml(mod.id)}" data-module-type="services"${sectionStyle}>
      ${headHtml}
      <div class="os-stats-row">${metricsHtml}</div>
      <div data-el="${prefix}-grid" class="os-svc-grid"${styleAttrFn(site.styles[`${prefix}-grid`])}>${areasHtml}</div>
      <div class="os-team-grid">${teamHtml}</div>
      <form class="os-intake-form" data-intake-form>
        <strong>${escapeHtml(mod.data.intakeHeading)}</strong>
        <div class="os-intake-row">
          <input type="text" required placeholder="Full name" aria-label="Full name">
          <input type="email" required placeholder="Work email" aria-label="Work email">
        </div>
        <textarea rows="3" required placeholder="Briefly describe how we can help…" aria-label="Matter summary"></textarea>
        <div class="os-intake-foot">
          <button type="submit" class="os-mod-btn">Send inquiry</button>
          <span class="os-mod-feedback" data-intake-feedback role="status" aria-live="polite">Preview only — use test details. Inquiry delivery is not connected.</span>
        </div>
      </form>
    </section>`
  }

  if (mod.data.kind === 'app-workspace') {
    const metricsHtml = mod.data.metrics
      .map(m => `<div class="os-stat-card"><strong>${escapeHtml(m.value)}</strong><span>${escapeHtml(m.label)}</span><small>${escapeHtml(m.note)}</small></div>`)
      .join('')
    const filterHtml = mod.data.filters
      .map((f, idx) => `<button type="button" class="os-mod-pill${idx === 0 ? ' is-active' : ''}" data-ws-filter="${escapeHtml(f)}">${escapeHtml(f)}</button>`)
      .join('')
    const itemsHtml = mod.data.items
      .map(item => {
        const iid = `${prefix}-item-${item.id}`
        return `<div data-el="${iid}" class="os-ws-row" data-ws-status="${escapeHtml(item.status)}"${styleAttrFn(site.styles[iid])}>
          <button type="button" class="os-ws-check${item.status === 'Done' ? ' is-done' : ''}" data-ws-toggle aria-label="Toggle status">✓</button>
          <div class="os-ws-main"><strong data-el="${iid}-title">${escapeHtml(txt(`${iid}-title`, item.title))}</strong><span>${escapeHtml(item.tag)} · ${escapeHtml(item.meta)}</span></div>
          <span class="os-ws-status">${escapeHtml(item.status)}</span>
        </div>`
      })
      .join('')
    const stepsHtml = mod.data.onboardingSteps
      .map(s => `<li>${escapeHtml(s)}</li>`)
      .join('')
    return `<section data-el="section-${prefix}" class="os-mod-section" data-module-id="${escapeHtml(mod.id)}" data-module-type="app-workspace"${sectionStyle}>
      ${headHtml}
      <div class="os-stats-row">${metricsHtml}</div>
      <div class="os-ws-toolbar">
        <div class="os-mod-filters">${filterHtml}</div>
        <form class="os-ws-add" data-ws-add-form>
          <input type="text" placeholder="Add new item…" aria-label="New workspace item" required>
          <button type="submit" class="os-mod-btn">Add</button>
        </form>
      </div>
      <div data-el="${prefix}-grid" class="os-ws-list"${styleAttrFn(site.styles[`${prefix}-grid`])}>${itemsHtml}</div>
      <div class="os-ws-onboard"><strong>Onboarding checklist</strong><ol>${stepsHtml}</ol></div>
    </section>`
  }

  if (mod.data.kind === 'newsletter') {
    return `<section data-el="section-${prefix}" class="os-mod-section" data-module-id="${escapeHtml(mod.id)}" data-module-type="newsletter"${sectionStyle}>
      <form class="os-mod-subscribe is-standalone" data-mod-subscribe>
        <div class="section-label">${escapeHtml(mod.name.toUpperCase())}</div>
        <h2 data-el="${prefix}-heading"${styleAttrFn(site.styles[`${prefix}-heading`])}>${heading}</h2>
        <p data-el="${prefix}-subtitle" class="sub"${styleAttrFn(site.styles[`${prefix}-subtitle`])}>${subtitle}</p>
        <div class="os-mod-sub-row">
          <input type="email" required placeholder="${escapeHtml(mod.data.placeholder)}" aria-label="Email address">
          <button type="submit" class="os-mod-btn">${escapeHtml(mod.data.buttonLabel)}</button>
        </div>
        <small style="opacity:.7">${escapeHtml(mod.data.cadence)}</small>
        <span class="os-mod-feedback" data-sub-feedback role="status" aria-live="polite">Preview only — use test details. Subscription delivery is not connected.</span>
      </form>
    </section>`
  }

  if (mod.data.kind === 'pricing') {
    const plansHtml = mod.data.plans
      .map(plan => {
        const pid = `${prefix}-plan-${plan.id}`
        const feats = plan.features.map(f => `<li><span class="dot" aria-hidden="true"></span>${escapeHtml(f)}</li>`).join('')
        return `<article data-el="${pid}" class="plan-card${plan.highlighted ? ' plan-featured' : ''}"${styleAttrFn(site.styles[pid])}>
          <div class="plan-top"><strong data-el="${pid}-name">${escapeHtml(txt(`${pid}-name`, plan.name))}</strong>${plan.highlighted ? '<span class="plan-badge">Popular</span>' : ''}</div>
          <div class="plan-price"><span data-el="${pid}-price">${escapeHtml(txt(`${pid}-price`, plan.price))}</span><small>${escapeHtml(plan.cadence)}</small></div>
          <p class="plan-desc">${escapeHtml(plan.description)}</p>
          <ul class="plan-list">${feats}</ul>
          <a data-el="${pid}-cta" class="plan-cta" href="#contact">${escapeHtml(txt(`${pid}-cta`, plan.cta))} <span aria-hidden="true">↗</span></a>
        </article>`
      })
      .join('')
    return `<section data-el="section-${prefix}" class="os-mod-section" data-module-id="${escapeHtml(mod.id)}" data-module-type="pricing"${sectionStyle}>
      ${headHtml}
      <div data-el="${prefix}-grid" class="plans"${styleAttrFn(site.styles[`${prefix}-grid`])}>${plansHtml}</div>
    </section>`
  }

  // FAQ module
  const faqHtml = mod.data.items
    .map((item, idx) => {
      const fid = `${prefix}-faq-${item.id}`
      return `<details data-el="${fid}" class="faq-item"${idx === 0 ? ' open' : ''}${styleAttrFn(site.styles[fid])}>
        <summary><span data-el="${fid}-q">${escapeHtml(txt(`${fid}-q`, item.question))}</span><span aria-hidden="true">+</span></summary>
        <p data-el="${fid}-a" class="details">${escapeHtml(txt(`${fid}-a`, item.answer))}</p>
      </details>`
    })
    .join('')
  return `<section data-el="section-${prefix}" class="os-mod-section" data-module-id="${escapeHtml(mod.id)}" data-module-type="faq"${sectionStyle}>
    ${headHtml}
    <div data-el="${prefix}-grid" class="faq-list"${styleAttrFn(site.styles[`${prefix}-grid`])}>${faqHtml}</div>
  </section>`
}

export function getModulesPreviewCss(accent: string, ctaTextColor: string): string {
  return `
  .os-mod-section{padding:clamp(56px,7vw,92px) clamp(20px,5vw,64px)}
  .os-mod-section > *{max-width:1160px;margin-left:auto;margin-right:auto}
  .os-mod-head{max-width:62ch}
  .os-store-topbar{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;flex-wrap:wrap}
  .os-cart-toggle{min-height:42px;display:inline-flex;align-items:center;gap:10px;padding:0 16px;border-radius:8px;border:1px solid #121713;background:#121713;color:#f6f7f2;font:700 13px Manrope,sans-serif;cursor:pointer;font-variant-numeric:tabular-nums;transition:transform 180ms ease,filter 180ms ease}
  .os-cart-toggle:hover{transform:translateY(-1px);filter:brightness(1.08)}
  .os-cart-toggle span{display:inline-flex;min-width:20px;height:20px;align-items:center;justify-content:center;border-radius:999px;background:${accent};color:${ctaTextColor};font-size:11px;font-weight:800;padding:0 6px}
  .os-store-meta{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin:26px 0 22px;padding-bottom:14px;border-bottom:1px solid color-mix(in srgb,currentColor 12%,transparent)}
  .os-store-ship{font-size:13px;font-weight:500;color:color-mix(in srgb,currentColor 68%,transparent)}
  .os-mod-filters{display:flex;flex-wrap:wrap;gap:6px}
  .os-mod-pill{min-height:36px;padding:0 14px;border-radius:8px;border:1px solid color-mix(in srgb,currentColor 16%,transparent);background:transparent;color:inherit;font:600 13px Manrope,sans-serif;cursor:pointer;transition:background-color 160ms ease,border-color 160ms ease,color 160ms ease}
  .os-mod-pill:hover{border-color:color-mix(in srgb,currentColor 38%,transparent)}
  .os-mod-pill.is-active{background:#121713;color:#f6f7f2;border-color:#121713}
  .os-mod-btn{min-height:40px;padding:0 16px;border:0;border-radius:8px;background:${accent};color:${ctaTextColor};font:700 13px Manrope,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;transition:transform 180ms ease,filter 180ms ease}
  .os-mod-btn:hover{transform:translateY(-1px);filter:brightness(1.04)}
  .os-mod-btn-ghost{min-height:40px;padding:0 14px;border:1px solid color-mix(in srgb,currentColor 20%,transparent);border-radius:8px;background:transparent;color:inherit;font:600 13px Manrope,sans-serif;cursor:pointer;white-space:nowrap;transition:border-color 160ms ease,background-color 160ms ease}
  .os-mod-btn-ghost:hover{border-color:color-mix(in srgb,currentColor 45%,transparent);background:color-mix(in srgb,currentColor 5%,transparent)}
  .os-store-grid,.os-blog-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;align-items:stretch}
  .os-store-card,.os-blog-card{display:flex;flex-direction:column;border-radius:12px;overflow:hidden;background:color-mix(in srgb,currentColor 5%,transparent);border:1px solid color-mix(in srgb,currentColor 11%,transparent);color:inherit;transition:border-color 180ms ease,transform 200ms cubic-bezier(.16,1,.3,1)}
  .os-store-card:hover,.os-blog-card:hover{border-color:color-mix(in srgb,currentColor 24%,transparent);transform:translateY(-2px)}
  .os-store-media{position:relative;aspect-ratio:1.38;background:#24302a;overflow:hidden}
  .os-store-media img,.os-blog-card img{width:100%;height:100%;aspect-ratio:1.38;object-fit:cover;display:block}
  .os-store-badge{position:absolute;top:12px;left:12px;padding:4px 9px;border-radius:6px;background:rgba(17,21,18,.88);color:#f6f7f2;font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
  .os-store-body,.os-blog-body{padding:18px;display:flex;flex-direction:column;gap:8px;flex:1}
  .os-store-row{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
  .os-store-row strong,.os-blog-card strong{font-size:17px;font-weight:700;letter-spacing:-.015em;line-height:1.3}
  .os-store-price{font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}
  .os-store-body p,.os-blog-body p{margin:0;font-size:14px;line-height:1.6;color:color-mix(in srgb,currentColor 74%,transparent)}
  .os-store-actions{margin-top:auto;padding-top:14px;display:flex;gap:8px;justify-content:flex-end}
  .os-blog-meta{font-size:11.5px;font-weight:600;letter-spacing:.04em;color:color-mix(in srgb,currentColor 60%,transparent)}
  .os-blog-foot{margin-top:auto;padding-top:14px;border-top:1px solid color-mix(in srgb,currentColor 10%,transparent);display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px;color:color-mix(in srgb,currentColor 72%,transparent)}
  .os-mod-search{min-height:38px;min-width:220px;padding:0 12px;border-radius:8px;border:1px solid color-mix(in srgb,currentColor 20%,transparent);background:#fff;color:#121713;font:500 13.5px Manrope,sans-serif}
  .os-mod-subscribe{margin-top:36px;padding:clamp(24px,3.5vw,36px);border-radius:14px;background:#121713;color:#f6f7f2;display:flex;flex-direction:column;gap:14px;border:1px solid rgba(255,255,255,.08)}
  .os-mod-subscribe.is-standalone{max-width:680px;margin-top:0;margin-left:0}
  .os-mod-subscribe .section-label{color:${accent};margin-bottom:0}
  .os-mod-subscribe .sub{color:rgba(246,247,242,.78);margin-top:0}
  .os-mod-sub-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:4px}
  .os-mod-sub-row input{flex:1;min-width:220px;min-height:42px;padding:0 14px;border-radius:8px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.07);color:#fff;font:500 14px Manrope,sans-serif}
  .os-mod-feedback{font-size:13px;font-weight:600;color:${accent}}
  .os-mod-drawer{position:fixed;inset:0;z-index:90;background:rgba(8,10,9,.68);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:24px}
  .os-mod-drawer[hidden]{display:none}
  .os-mod-drawer-card{width:min(540px,100%);max-height:86vh;overflow:auto;background:#f3f3eb;color:#121713;border-radius:14px;padding:24px;border:1px solid rgba(18,23,19,.12);box-shadow:0 24px 64px rgba(0,0,0,.4)}
  .os-mod-drawer-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid rgba(18,23,19,.1)}
  .os-mod-close{width:34px;height:34px;border-radius:8px;border:1px solid rgba(18,23,19,.16);background:transparent;cursor:pointer;font-size:14px;color:#121713}
  .os-cart-item{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid rgba(18,23,19,.1);font-variant-numeric:tabular-nums}
  .os-cart-qty{display:inline-flex;align-items:center;gap:8px}
  .os-cart-qty button{width:28px;height:28px;border-radius:6px;border:1px solid rgba(18,23,19,.2);background:#fff;cursor:pointer;font-weight:700}
  .os-book-layout{display:grid;grid-template-columns:1.15fr .85fr;gap:24px;margin-top:28px;align-items:start}
  .os-book-list{display:flex;flex-direction:column;gap:12px}
  .os-book-card{text-align:left;padding:20px;border-radius:12px;border:1px solid color-mix(in srgb,currentColor 14%,transparent);background:color-mix(in srgb,currentColor 4%,transparent);color:inherit;cursor:pointer;display:flex;flex-direction:column;gap:6px;transition:border-color 160ms ease,background-color 160ms ease}
  .os-book-card:hover{border-color:color-mix(in srgb,currentColor 32%,transparent)}
  .os-book-card.is-active{border-color:#121713;background:#fff;color:#121713}
  .os-book-card p{margin:0;font-size:13.5px;line-height:1.55;color:color-mix(in srgb,currentColor 72%,transparent)}
  .os-book-panel,.os-intake-form,.os-ws-onboard{padding:26px;border-radius:14px;background:#121713;color:#f6f7f2;display:flex;flex-direction:column;gap:12px;border:1px solid rgba(255,255,255,.08)}
  .os-mod-field{display:flex;flex-direction:column;gap:6px;font-size:12.5px;font-weight:500}
  .os-mod-field input,.os-intake-form input,.os-intake-form textarea,.os-ws-add input{min-height:40px;padding:9px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);color:#fff;font:500 13.5px Manrope,sans-serif}
  .os-book-panel .os-mod-pill{border-color:rgba(255,255,255,.2);color:#fff}
  .os-book-panel .os-mod-pill.is-active{background:${accent};color:${ctaTextColor};border-color:${accent}}
  .os-stats-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:28px 0}
  .os-stat-card{padding:22px;border-radius:12px;background:color-mix(in srgb,currentColor 5%,transparent);border:1px solid color-mix(in srgb,currentColor 11%,transparent);color:inherit;display:flex;flex-direction:column;gap:4px;font-variant-numeric:tabular-nums}
  .os-stat-card strong{font-size:30px;font-weight:800;letter-spacing:-.03em;line-height:1.1}
  .os-stat-card span{font-size:13px;font-weight:600;color:color-mix(in srgb,currentColor 78%,transparent)}
  .os-stat-card small{font-size:12px;color:color-mix(in srgb,currentColor 58%,transparent)}
  .os-svc-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-bottom:24px;align-items:start}
  .os-svc-card{background:color-mix(in srgb,currentColor 5%,transparent);border:1px solid color-mix(in srgb,currentColor 11%,transparent);color:inherit;border-radius:12px;padding:18px}
  .os-svc-card summary{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:16px;font-weight:700;cursor:pointer}
  .os-svc-card p{margin:10px 0 0;font-size:14px;line-height:1.6;color:color-mix(in srgb,currentColor 78%,transparent)}
  .os-svc-card small{display:block;margin-top:10px;font-size:12px;font-weight:600;color:color-mix(in srgb,currentColor 62%,transparent)}
  .os-team-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-bottom:24px}
  .os-team-card{padding:22px;border-radius:12px;border:1px solid color-mix(in srgb,currentColor 14%,transparent);background:color-mix(in srgb,currentColor 3%,transparent);color:inherit}
  .os-team-card span{display:block;font-size:12.5px;font-weight:600;color:color-mix(in srgb,currentColor 62%,transparent);margin:3px 0 8px}
  .os-team-card p{margin:0;font-size:14px;line-height:1.6;color:color-mix(in srgb,currentColor 80%,transparent)}
  .os-intake-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .os-intake-foot{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding-top:4px}
  .os-ws-toolbar{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:18px}
  .os-ws-add{display:flex;gap:8px;flex-wrap:wrap}
  .os-ws-add input{background:#fff;color:#121713;border-color:color-mix(in srgb,currentColor 20%,transparent)}
  .os-ws-list{display:flex;flex-direction:column;gap:10px;margin-bottom:22px}
  .os-ws-row{display:flex;align-items:center;gap:14px;padding:14px 18px;border-radius:12px;background:color-mix(in srgb,currentColor 5%,transparent);border:1px solid color-mix(in srgb,currentColor 11%,transparent);color:inherit}
  .os-ws-check{width:24px;height:24px;border-radius:999px;border:1.5px solid color-mix(in srgb,currentColor 55%,transparent);background:transparent;color:transparent;cursor:pointer;font-size:12px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
  .os-ws-check.is-done{background:#121713;border-color:#121713;color:#fff}
  .os-ws-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
  .os-ws-main span{font-size:12.5px;color:color-mix(in srgb,currentColor 62%,transparent)}
  .os-ws-status{font-size:12px;font-weight:600;color:color-mix(in srgb,currentColor 72%,transparent);white-space:nowrap}
  .os-ws-onboard ol{margin:0;padding-left:20px;font-size:14px;line-height:1.75;color:rgba(246,247,242,.86)}
  @media(max-width:920px){.os-store-grid,.os-blog-grid,.os-svc-grid,.os-stats-row{grid-template-columns:1fr 1fr}.os-book-layout{grid-template-columns:1fr}}
  @media(max-width:640px){.os-store-grid,.os-blog-grid,.os-svc-grid,.os-team-grid,.os-stats-row,.os-intake-row{grid-template-columns:1fr}}
  `
}

export const MODULES_PREVIEW_SCRIPT = `<script>(function(){
  const carts = new WeakMap();
  function cartFor(section){
    if (!carts.has(section)) carts.set(section,new Map());
    return carts.get(section);
  }
  function updateCartBadges(section){
    let total = 0; cartFor(section).forEach(item => total += item.qty);
    section.querySelectorAll('[data-cart-count]').forEach(el => { el.textContent = String(total); });
  }
  function renderCart(drawer){
    const cart = cartFor(drawer.closest('section'));
    const title = drawer.querySelector('[data-drawer-title]');
    const body = drawer.querySelector('[data-drawer-body]');
    if (!body) return;
    if (title) title.textContent = 'Your Cart';
    if (cart.size === 0) { body.innerHTML = '<p style="margin:0;opacity:.7">Your cart is empty. Add a product to get started.</p>'; return; }
    let subtotal = 0; let currency = '$'; let html = '';
    cart.forEach((item, id) => {
      currency = item.currency || '$';
      subtotal += item.price * item.qty;
      html += '<div class="os-cart-item"><div><strong>' + item.name.replace(/</g,'&lt;') + '</strong><div style="font-size:12px;opacity:.7">' + currency + item.price + ' each</div></div><div class="os-cart-qty"><button type="button" data-qty-dec="' + id + '">−</button><span>' + item.qty + '</span><button type="button" data-qty-inc="' + id + '">+</button></div></div>';
    });
    html += '<div style="display:flex;justify-content:space-between;align-items:center;margin:14px 0"><strong>Subtotal</strong><strong>' + currency + subtotal + '</strong></div>';
    html += '<button type="button" class="os-mod-btn" style="width:100%;justify-content:center" data-cart-checkout>Preview checkout</button>';
    body.innerHTML = html;
  }
  document.addEventListener('click', function(e){
    const t = e.target;
    if (!t || !t.closest) return;
    const storeCat = t.closest('[data-store-cat]');
    if (storeCat) {
      const sec = storeCat.closest('section');
      const cat = storeCat.getAttribute('data-store-cat');
      sec.querySelectorAll('[data-store-cat]').forEach(b => b.classList.toggle('is-active', b === storeCat));
      sec.querySelectorAll('.os-store-card').forEach(card => {
        card.style.display = (cat === 'All' || card.getAttribute('data-category') === cat) ? '' : 'none';
      });
      return;
    }
    const addBtn = t.closest('[data-store-add]');
    if (addBtn) {
      const section = addBtn.closest('section');
      if (!section) return;
      const card = addBtn.closest('.os-store-card') || Array.from(section.querySelectorAll('.os-store-card')).find(c => c.getAttribute('data-product-id') === addBtn.getAttribute('data-store-add'));
      if (!card || card.getAttribute('data-in-stock') !== 'true') return;
      const drawer = section.querySelector('[data-store-drawer]');
      if (section.getAttribute('data-checkout-mode') === 'inquiry') {
        if (drawer) { drawer.querySelector('[data-drawer-body]').textContent = 'Preview only — inquiry delivery is not connected. No message was sent.'; drawer.hidden = false; }
        return;
      }
      const cart = cartFor(section);
      const id = card.getAttribute('data-product-id');
      const prev = cart.get(id);
      cart.set(id, {
        name: card.getAttribute('data-product-name') || 'Item',
        price: Number(card.getAttribute('data-product-price') || 0),
        currency: card.getAttribute('data-product-currency') || '$',
        qty: prev ? prev.qty + 1 : 1
      });
      updateCartBadges(section);
      if (drawer) { renderCart(drawer); drawer.hidden = false; }
      return;
    }
    const detailBtn = t.closest('[data-store-detail]');
    if (detailBtn) {
      const card = detailBtn.closest('.os-store-card');
      const drawer = card.closest('section').querySelector('[data-store-drawer]');
      if (drawer) {
        const title = drawer.querySelector('[data-drawer-title]');
        const body = drawer.querySelector('[data-drawer-body]');
        if (title) title.textContent = card.getAttribute('data-product-name') || 'Product';
        if (body) body.innerHTML = '<p style="line-height:1.6;margin:0 0 14px">' + (card.getAttribute('data-product-desc') || '').replace(/</g,'&lt;') + '</p><button type="button" class="os-mod-btn" data-store-add="' + card.getAttribute('data-product-id') + '"' + (card.getAttribute('data-in-stock') === 'true' ? '' : ' disabled') + '>' + (card.getAttribute('data-in-stock') !== 'true' ? 'Out of stock' : card.closest('section').getAttribute('data-checkout-mode') === 'inquiry' ? 'Inquire' : 'Add to cart') + ' · ' + (card.getAttribute('data-product-currency') || '$') + (card.getAttribute('data-product-price') || '0') + '</button>';
        drawer.hidden = false;
      }
      return;
    }
    const cartOpen = t.closest('[data-cart-open]');
    if (cartOpen) {
      const drawer = cartOpen.closest('section').querySelector('[data-store-drawer]');
      if (drawer) { renderCart(drawer); drawer.hidden = false; }
      return;
    }
    const inc = t.closest('[data-qty-inc]');
    if (inc) { const section=inc.closest('section'); const cart=cartFor(section); const item = cart.get(inc.getAttribute('data-qty-inc')); if (item) { item.qty += 1; updateCartBadges(section); renderCart(inc.closest('[data-store-drawer]')); } return; }
    const dec = t.closest('[data-qty-dec]');
    if (dec) { const section=dec.closest('section'); const cart=cartFor(section); const key = dec.getAttribute('data-qty-dec'); const item = cart.get(key); if (item) { item.qty -= 1; if (item.qty <= 0) cart.delete(key); updateCartBadges(section); renderCart(dec.closest('[data-store-drawer]')); } return; }
    const checkout = t.closest('[data-cart-checkout]');
    if (checkout) {
      const drawer = checkout.closest('[data-store-drawer]');
      drawer.querySelector('[data-drawer-body]').innerHTML = '<p style="font-weight:700;margin:0">Preview only — checkout is not connected. No order or payment was made.</p>';
      return;
    }
    if (t.closest('[data-drawer-close]')) { t.closest('[data-store-drawer]').hidden = true; return; }
    const blogCat = t.closest('[data-blog-cat]');
    if (blogCat) {
      const sec = blogCat.closest('section');
      sec.querySelectorAll('[data-blog-cat]').forEach(b => b.classList.toggle('is-active', b === blogCat));
      sec.querySelector('[data-blog-search]').dispatchEvent(new Event('input', {bubbles:true}));
      return;
    }
    const readBtn = t.closest('[data-blog-read]');
    if (readBtn) {
      const card = readBtn.closest('.os-blog-card');
      const drawer = card.closest('section').querySelector('[data-blog-drawer]');
      if (drawer) {
        drawer.querySelector('[data-blog-drawer-title]').textContent = card.getAttribute('data-post-title') || '';
        drawer.querySelector('[data-blog-drawer-meta]').textContent = card.getAttribute('data-post-meta') || '';
        drawer.querySelector('[data-blog-drawer-body]').textContent = card.getAttribute('data-post-body') || '';
        drawer.hidden = false;
      }
      return;
    }
    if (t.closest('[data-blog-close]')) { t.closest('[data-blog-drawer]').hidden = true; return; }
    const bookSvc = t.closest('[data-book-service]');
    if (bookSvc) { bookSvc.closest('.os-book-list').querySelectorAll('[data-book-service]').forEach(b => b.classList.toggle('is-active', b === bookSvc)); return; }
    const bookSlot = t.closest('[data-book-slot]');
    if (bookSlot) { bookSlot.parentElement.querySelectorAll('[data-book-slot]').forEach(b => b.classList.toggle('is-active', b === bookSlot)); return; }
    const wsFilter = t.closest('[data-ws-filter]');
    if (wsFilter) {
      const sec = wsFilter.closest('section');
      const st = wsFilter.getAttribute('data-ws-filter');
      sec.querySelectorAll('[data-ws-filter]').forEach(b => b.classList.toggle('is-active', b === wsFilter));
      sec.querySelectorAll('.os-ws-row').forEach(row => { row.style.display = (st === 'All' || row.getAttribute('data-ws-status') === st) ? '' : 'none'; });
      return;
    }
    const wsToggle = t.closest('[data-ws-toggle]');
    if (wsToggle) {
      const row = wsToggle.closest('.os-ws-row');
      const isDone = wsToggle.classList.toggle('is-done');
      const nextStatus = isDone ? 'Done' : 'Active';
      row.setAttribute('data-ws-status', nextStatus);
      row.querySelector('.os-ws-status').textContent = nextStatus;
      return;
    }
  });
  document.addEventListener('input', function(e){
    const s = e.target;
    if (s && s.matches && s.matches('[data-blog-search]')) {
      const q = s.value.trim().toLowerCase();
      const section = s.closest('section');
      const cat = section.querySelector('[data-blog-cat].is-active')?.getAttribute('data-blog-cat');
      section.querySelectorAll('.os-blog-card').forEach(card => {
        const hay = (card.getAttribute('data-post-title') + ' ' + card.textContent).toLowerCase();
        card.style.display = (!cat || cat === 'All' || card.getAttribute('data-category') === cat) && (!q || hay.includes(q)) ? '' : 'none';
      });
    }
  });
  document.addEventListener('submit', function(e){
    const f = e.target;
    if (!f || !f.matches) return;
    if (f.matches('[data-mod-subscribe]')) {
      e.preventDefault();
      if (!f.checkValidity()) return;
      f.querySelector('[data-sub-feedback]').textContent = 'Preview only — no subscription was made and no email was sent.';
      f.reset();
    } else if (f.matches('[data-book-form]')) {
      e.preventDefault();
      const slot = f.querySelector('[data-book-slot].is-active');
      const date = f.querySelector('[data-book-date]').value;
      f.querySelector('[data-book-feedback]').textContent = 'Preview only — no reservation was made for ' + date + (slot ? ' at ' + slot.textContent : '') + '.';
      f.reset();
    } else if (f.matches('[data-intake-form]')) {
      e.preventDefault();
      if (!f.checkValidity()) return;
      f.querySelector('[data-intake-feedback]').textContent = 'Preview only — no inquiry was submitted and no email was sent.';
      f.reset();
    } else if (f.matches('[data-ws-add-form]')) {
      e.preventDefault();
      const input = f.querySelector('input');
      const val = input.value.trim();
      if (!val) return;
      const list = f.closest('section').querySelector('.os-ws-list');
      const row = document.createElement('div');
      row.className = 'os-ws-row';
      row.setAttribute('data-ws-status', 'Active');
      row.innerHTML = '<button type="button" class="os-ws-check" data-ws-toggle aria-label="Toggle status">✓</button><div class="os-ws-main"><strong>' + val.replace(/</g,'&lt;') + '</strong><span>General · Just added</span></div><span class="os-ws-status">Active</span>';
      list.prepend(row);
      input.value = '';
    }
  });
})();</script>`
