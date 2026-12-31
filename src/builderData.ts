import {renderComponentPlacement,validComponentPlacement,type ComponentPlacement} from './dojoComponentGraph'
import {renderNeoTechnique,NEO_TECHNIQUE_CSS,type NeoTechnique} from './neoTechnique'
import {pageTextOverride} from './pageTextOverrides'
import { renderLocalPreviewMark, renderDraftCollection, renderDraftAboutArtwork, DRAFT_DETAIL_CSS } from './initialPreviewDetails'
import {OWNER_LOCAL_ONLY} from './localOnlyMode'
import {LOCAL_PEEL_CSS,LOCAL_PEEL_SCRIPT} from './localPeelPreview'
import {LOCAL_MOTION_CSS,LOCAL_MOTION_SCRIPT} from './localMotionPreview'
import { CONTEXT_CONTRAST_CSS, CONTEXT_CONTRAST_SCRIPT, type ContextContrastMode } from './contextContrast'
import {previewArtCss,renderPreviewArtwork,derivePreviewArt,validPreviewArt} from './initialPreviewArt'
import {previewStarterCopy} from './previewStarterCopy'
import {automaticPreviewHero,inheritedPreviewHeroText} from './previewHeroRoles'
import {renderFooterSocialLinks,type FooterSocialLink,type FooterSocialRequest} from './footerSocial'
import { hiddenElementCss } from './elementVisibility'
import { RESPONSIVE_SITE_CSS } from './responsiveCss'
import { BRAND_LAYOUT, getBrandingPreviewCss,resolveBrandTokens,validBrandWeight, type SiteBranding } from './branding'
import { getElementFontImportRule } from './googleFonts'
import { getLogoFont, renderSiteLogoHtml, type LogoPairRequest, type SiteLogo } from './logoStudio'
import {
  getModulesPreviewCss,
  MODULES_PREVIEW_SCRIPT,
  normalizeModule,
  renderModulePageHtml,
  type ModuleType,
  type PendingBuildPlan,
  type SiteArchetype,
  type SiteBuildPhase,
  type SiteModule,
} from './modules'
import { MOTION_CSS, MOTION_SCRIPT } from './motionRuntime'
import { GENIE_SCROLL_CSS, GENIE_SCROLL_SCRIPT } from './genieScrollEffect'
import { SCROLL_VIDEO_SCRIPT } from './scrollVideoEffect'

export type SectionId = 'hero' | 'journeys' | 'about' | 'pricing' | 'testimonials' | 'faq' | 'contact'
export type HeroBlockId = 'kicker' | 'title' | 'subtitle' | 'cta'

export type TripItem = {
  id: string
  place: string
  name: string
  details: string
  alt: string
  body: string
  imageIndex: number
}

export type PricingPlan = {
  id: string
  name: string
  price: string
  cadence: string
  description: string
  features: string[]
  cta: string
  highlighted?: boolean
}

export type TestimonialItem = {
  id: string
  quote: string
  author: string
  role: string
}

export type FaqItem = {
  id: string
  question: string
  answer: string
}

export type SitePage = {
  id: string
  name: string
  slug: string
  sections: SectionId[]
  moduleId?: string
}

export type ScrollAnimationType = 'none' | 'fade-up' | 'fade-in' | 'zoom-in' | 'slide-left' | 'parallax' | 'genie-scroll' | 'scroll-video'
export type ScrollBehavior = 'in-out' | 'once'
export type HoverEffectType = 'none' | 'lift' | 'scale' | 'glow' | 'tilt' | 'shimmer'
export type ShaderType = 'none' | 'wave' | 'water' | 'ripple' | 'aurora'
export type ShaderTrigger = 'always' | 'hover'
export type ShaderSpeed = 'slow' | 'medium' | 'fast'

export type ElementAnimation = {
  scroll?: ScrollAnimationType
  scrollMode?: ScrollBehavior
  hover?: HoverEffectType
  shader?: ShaderType
  shaderTrigger?: ShaderTrigger
  shaderIntensity?: number
  shaderSpeed?: ShaderSpeed
}

export type ElementStyle = {
  /** Generated role versus explicit editor selection; no derived pixel values stored. */
  colorSource?: 'preview-role' | 'owner'
  /** Explicit owner-selected context policy; absent means preserve existing styling. */
  contrastMode?: ContextContrastMode
  color?: string
  backgroundColor?: string
  fontFamily?: string
  fontSource?: 'google-selected'
  fontSize?: string
  fontWeight?: string
  fontStyle?: 'normal' | 'italic'
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize'
  letterSpacing?: string
  lineHeight?: string
  opacity?: string
  filter?: string
  aspectRatio?: string
  objectFit?: 'cover' | 'contain'
  padding?: string
  margin?: string
  minHeight?: string
  borderRadius?: string
  textAlign?: 'left' | 'center' | 'right'
  gridColumns?: '1' | '2' | '3'
  width?: string
  height?: string
  transform?: string
  animation?: ElementAnimation
}

export type MediaOverride = {
  src: string
  kind: 'image' | 'video'
  poster?: string
}

export type Site = {
  title: string
  subtitle: string
  accent: string
  compact: boolean
  about: boolean
  sections: SectionId[]
  heroOrder: HeroBlockId[]
  journeys: TripItem[]
  pricing?: PricingPlan[]
  testimonials?: TestimonialItem[]
  faq?: FaqItem[]
  pages?: SitePage[]
  activePageId?: string
  textOverrides: Record<string, string>
  styles: Record<string, ElementStyle>
  mediaOverrides: Record<string, MediaOverride>
  linkOverrides?: Record<string, string>
  footerSocialLinks?: FooterSocialLink[]
  hiddenElements?: Record<string, string[]>
  logo?: SiteLogo | null
  branding?: SiteBranding
  modules?: SiteModule[]
  buildPhase?: SiteBuildPhase
  archetype?: SiteArchetype
  buildPlan?: PendingBuildPlan
  sourceKind?: 'axiom.local-text-site.v1' | 'ourstudio.blog.v1' | 'axiom.local-preview.v2'
  previewArt?: import('./initialPreviewArt').PreviewArt
  previewCopyKind?: import('./previewStarterCopy').PreviewCopyKind
  previewLayout?: {architectural:boolean;horizontal:boolean;cinematic:boolean}
  previewComposition?: 'complete-v1'|'complete-v2'
  dojoIntent?: import('./generalDojoGraph').GoalScope
  previewGraph?: import('./initialPreviewGraph').PreviewGraphNode[]
  neoTechnique?:NeoTechnique
  previewVisual?: import('./initialPreviewVisual').PreviewVisual
  generatedComponents?:ComponentPlacement[]
}

export type SelectedElement = {
  id: string
  tag: string
  label: string
  kind: 'text' | 'media' | 'container'
  text: string
  color: string
  backgroundColor: string
  src?: string
  mediaKind?: 'image' | 'video'
}

export type Version = { site: Site; label: string; time?: string; published?: boolean; elementGraph?: import('./elementGraph').ElementGraphReference; capabilityBindings?: import('./capabilityInstallFlow').CapabilityBindings }
export type VisualABTest = {
  targetId: string
  targetLabel: string
  batch: number
  selected?: 'A' | 'B'
}

export type TodoStepStatus = 'pending' | 'in_progress' | 'done' | 'waiting' | 'failed'

export type TodoStepItem = {
  label: string
  status: TodoStepStatus
  detail?: string
  durationMs?: number
  error?: string
}

export type PlanReviewData = {
  title: string
  summary: string
  intent: 'new-site' | 'add-module' | 'edit'
  originalPrompt: string
  targetModuleType?: ModuleType
  scopeItems: Array<{ label: string; detail: string }>
  decisions: Array<{ question: string; answer: string }>
  plannedSteps: string[]
  status: 'pending' | 'approved' | 'dismissed'
  clarifyMsgIndex?: number
}

export type RetryAction =
  | { kind: 'edit'; prompt: string }
  | {
      kind: 'plan'
      phase: 'auto' | 'review' | 'build'
      intent: 'new-site' | 'add-module'
      originalPrompt: string
      targetModuleType?: ModuleType
      answeredAssumptions?: Array<{ question: string; answer: string }>
      clarifyMsgIndex?: number
    }
  | { kind: 'expand-graph'; msgIndex: number; choice: 'A' | 'B' }

export type Message = {
  speaker?:string
  /** Exact attempt starting revision, separate from successful rewind version. */
  retryBaseVersion?: number
  /** Local time of the actually recorded assistant turn, never backfilled. */
  recordedAtMs?: number
  /** Actual elapsed monotonic runtime; legacy UI duration floors are not evidence. */
  processingElapsedMs?: number
  footerSocialRequest?: FooterSocialRequest
  repairQuestion?: import('./repairQuestion').RepairQuestionBinding
  brandKitWorkflow?: import('./brandKitWorkflow').BrandKitWorkflowBinding
  releaseChatAction?: import('./releaseChatAction').ReleaseChatAction
  localBuildPlan?: import('./graphSiteCompiler').LocalBuildPlan
  localNameExecution?: Awaited<ReturnType<typeof import('./localCompute').runLocalNameEdit>>['execution']
  localStyleExecution?: Awaited<ReturnType<typeof import('./localCompute').runLocalStyleEdit>>['execution']
  graphEditExecution?: import('./dojoGraphEdit').GraphEditExecution
  localCopyExecution?: Awaited<ReturnType<typeof import('./localCompute').runLocalCopyEdit>>['execution']
  localPreviewExecution?: import('./localCompute').LocalPreviewExecution
  localCapabilityPlan?: boolean
  qualityAudit?: import('./dojoQuality').QualityAudit
  featureSuggestions?: {name:string;prompt:string}[]
  neoDagExecution?: import('./neoDagPresentation').NeoDagExecution
  goalPassReceipt?: import('./localGoalPass').GoalPassReceipt
  axiomChatReceipt?: import('./axiomBrowserRuntime/chat').AxiomChatReceipt
  siteEvidenceReceipt?: import('./dojoEvidenceQuestion').SiteEvidenceResult
  tutorialStudy?:{reference:string;logicalInstanceId:string;graph:{id:string;deps:string[];state:string}[]}
  researchReceipt?: import('./neoResearch').ResearchReceipt
  githubAuditReceipt?: import('./neoGithubAudit').GithubAuditReceipt
  localExecution?: Awaited<ReturnType<typeof import('./localCompute').runLocalGraph>>['execution']
  localBuildReceipt?: import('./graphSiteCompiler').LocalBuildReceipt
  capabilityInstall?: import('./capabilityInstallFlow').InstallRequest
  capabilityRemove?: { id: string; projectId: string; versionIndex: number; status: 'pending' | 'complete' | 'cancelled' }
  dependencyTimeline?: import('./dependencyTimeline').GraphTimelineSnapshot
  implementationPlan?: import('./implementationPlanArtifact').ImplementationPlanArtifact
  prompt: string
  reply: string
  target?: string
  siteSnapshot?: Site
  versionIndex?: number
  todo?: {
    steps: string[]
    stepItems?: TodoStepItem[]
    thoughts: string[]
    durationMs: number
    failed?: boolean
    stopped?: boolean
    retryAction?: RetryAction
  }
  clarifyingQuestions?: Array<{
    question: string
    options: string[]
    answered?: string
    isCustom?: boolean
    depNodeId?: string
    detail?: string
  }>
  clarifySubmitted?: boolean
  clarifyAction?: {
    kind: 'new-site' | 'add-module'
    originalPrompt: string
    targetModuleType?: ModuleType
    priorAnswers?: Array<{question: string; answer: string}>
  }
  planReview?: PlanReviewData
  retryAction?: RetryAction
  deletedModule?: {
    name: string
    dependencyCount: number
    undoVersionIndex: number
  }
  visualTest?: VisualABTest
  imageTest?: {
    targetId: string
    targetLabel: string
    prompt: string
    aspectRatio: '16:9' | '4:3' | '1:1'
    batch: number
    loading?: boolean
    error?: string
    selected?: 'A' | 'B'
    a?: { title: string; prompt: string; src: string }
    b?: { title: string; prompt: string; src: string }
  }
  logoTest?: {
    request: LogoPairRequest
    batch: number
    selected?: 'A' | 'B'
  }
  followUps?: Array<{
    label: string
    prompt: string
    action?: 'open-logo' | 'upload-logo'
  }>
  localGraphPair?: import('./dojoGraphPair').GraphPairReceipt
  abChoices?: {
    selected: 'A' | 'B'
    kind?: 'edit' | 'homepage' | 'local-preview' | 'local-edit'
    cancelled?: boolean
    locked?: boolean
    scope?: AbTargetScope
    plan?: PendingBuildPlan
    a: { title: string; summary: string; swatch?: string; site: Site }
    b: { title: string; summary: string; swatch?: string; site: Site }
  }
}

export type AbTargetScope = {
  pageId: string
  pageName: string
  sectionId?: SectionId
  sectionLabel: string
  allowedElementIds?: string[]
  isGlobalHomepage?: boolean
}
export type LogLevel = 'error' | 'warning' | 'info'
export type LogFilter = 'all' | LogLevel
export type LogEntry = { id: number; level: LogLevel; source: string; message: string; time: string; depNodeId?: string }

export const assets = ['alpine-hero.webp', 'journey-0.webp', 'journey-1.webp', 'journey-2.webp']

export const suggestions = [
  { icon: 'palette', label: 'Change colors', prompt: 'Make the accent color lavender.' },
  { icon: 'text', label: 'Refine copy', prompt: 'Make the hero copy shorter.' },
  { icon: 'plus', label: 'Add a section', prompt: 'Add an About section.' },
] as const

export const elementLabels: Record<string, string> = {
  body: 'Page body',
  main: 'Main content',
  header: 'Header bar',
  brand: 'Brand logo',
  'header-nav': 'Header nav',
  'nav-journeys': 'Nav · Journeys',
  'nav-story': 'Nav · Our story',
  'nav-contact': 'Nav · Contact',
  'header-cta': 'Header button',
  'section-hero': 'Hero section',
  'hero-img': 'Hero cover media',
  'hero-copy': 'Hero content',
  'hero-kicker': 'Hero kicker',
  'hero-title': 'Hero headline',
  'hero-subtitle': 'Hero subtitle',
  'hero-cta': 'Hero CTA button',
  'section-journeys': 'Journeys section',
  'journeys-head': 'Journeys header',
  'journeys-label': 'Journeys eyebrow',
  'journeys-title': 'Journeys heading',
  'journeys-all': 'All trips link',
  'journeys-grid': 'Journeys container',
  'section-about': 'Our story section',
  'section-contact': 'Contact section',
  'contact-title': 'Contact heading',
  'contact-body': 'Public contact details',
  'about-label': 'Our story eyebrow',
  'about-title': 'Our story heading',
  'about-body': 'Our story body',
  'section-pricing': 'Pricing section',
  'pricing-label': 'Pricing eyebrow',
  'pricing-title': 'Pricing heading',
  'pricing-subtitle': 'Pricing subtitle',
  'pricing-grid': 'Pricing plans grid',
  'section-testimonials': 'Testimonials section',
  'testimonials-label': 'Testimonials eyebrow',
  'testimonials-title': 'Testimonials heading',
  'testimonials-grid': 'Testimonials grid',
  'section-faq': 'FAQ section',
  'faq-label': 'FAQ eyebrow',
  'faq-title': 'FAQ heading',
  'faq-list': 'FAQ list',
  footer: 'Footer section',
  'footer-brand': 'Footer brand',
  'footer-tagline': 'Footer tagline',
  'footer-top': 'Back to top link',
}

export const defaultTrips: TripItem[] = [
  {
    id: 'dolomites',
    place: 'ITALY',
    name: 'The Dolomites',
    details: '8 days · Hiking',
    alt: 'Sunlit mountains above an alpine meadow',
    body: 'Walk beneath limestone spires and stay in mountain huts along the way.',
    imageIndex: 1,
  },
  {
    id: 'rockies',
    place: 'CANADA',
    name: 'The Canadian Rockies',
    details: '7 days · Hiking',
    alt: 'A turquoise lake in the Canadian Rockies',
    body: 'Follow quiet trails past glacier-fed lakes and forests of towering evergreens.',
    imageIndex: 2,
  },
  {
    id: 'iceland',
    place: 'ICELAND',
    name: 'Into the Highlands',
    details: '6 days · Road trip',
    alt: 'A road winding through the Icelandic Highlands',
    body: 'Head inland for volcanic valleys, empty roads, and long northern light.',
    imageIndex: 3,
  },
]

export const defaultPricing: PricingPlan[] = [
  {
    id: 'day',
    name: 'Day Hike',
    price: '$290',
    cadence: 'per person',
    description: 'Guided single-day alpine traverse for small groups.',
    features: ['Certified local guide', 'Trail lunch & coffee', 'Small group (max 8)'],
    cta: 'Reserve spot',
  },
  {
    id: 'expedition',
    name: 'Classic Expedition',
    price: '$2,450',
    cadence: '7–8 days',
    description: 'Our signature week-long hut-to-hut and trail journeys.',
    features: ['All mountain huts & stays', 'Daily breakfasts & dinners', 'Gear checklist & support'],
    cta: 'Book expedition',
    highlighted: true,
  },
  {
    id: 'private',
    name: 'Private Charter',
    price: '$6,800',
    cadence: 'up to 6 guests',
    description: 'Custom itinerary designed around your team or family.',
    features: ['Private lead guide', 'Flexible pace & dates', 'Door-to-trail transfers'],
    cta: 'Plan charter',
  },
]

export const defaultTestimonials: TestimonialItem[] = [
  {
    id: 'maya',
    quote: 'The Dolomites route felt effortlessly paced. Every hut, meal, and sunrise ridge exceeded what we imagined.',
    author: 'Maya Lin',
    role: 'Dolomites · 2026',
  },
  {
    id: 'jonas',
    quote: 'Small enough to feel like friends, organized enough that we never worried about a single logistical detail.',
    author: 'Jonas Berg',
    role: 'Iceland Highlands · 2026',
  },
  {
    id: 'elena',
    quote: 'Our guide knew the quietest viewpoints in the Rockies. I came home exhausted in the best possible way.',
    author: 'Elena Ruiz',
    role: 'Canadian Rockies · 2026',
  },
]

export const defaultFaq: FaqItem[] = [
  {
    id: 'fitness',
    question: 'How fit do I need to be for a Northline trip?',
    answer: 'Most journeys involve 4–7 hours of steady hiking per day. We share exact elevation and pacing notes before you book.',
  },
  {
    id: 'group-size',
    question: 'How large are your travel groups?',
    answer: 'Every departure is capped at 10 travelers plus one or two local guides so trails stay quiet and personal.',
  },
  {
    id: 'included',
    question: 'What is included in the trip price?',
    answer: 'Accommodations, local guiding, ground transfers during the route, and most meals are covered. Flights are separate.',
  },
  {
    id: 'cancellation',
    question: 'What if my plans change?',
    answer: 'You can switch departure dates or cancel for a full credit up to 45 days before your trip begins.',
  },
]

export const defaultPages: SitePage[] = [
  { id: 'home', name: 'Home', slug: 'home', sections: ['hero', 'journeys'] },
  { id: 'pricing', name: 'Pricing', slug: 'pricing', sections: ['pricing', 'faq'] },
  { id: 'story', name: 'Our story', slug: 'story', sections: ['about', 'testimonials'] },
]

export const original: Site = {
  title: 'Go where you\nfeel alive.',
  subtitle: 'Small-group adventures to wild places, led by people who know them best.',
  accent: '#e6f66a',
  compact: false,
  about: false,
  sections: ['hero', 'journeys'],
  heroOrder: ['kicker', 'title', 'subtitle', 'cta'],
  journeys: defaultTrips,
  pricing: defaultPricing,
  testimonials: defaultTestimonials,
  faq: defaultFaq,
  pages: defaultPages,
  activePageId: 'home',
  textOverrides: {},
  styles: {},
  mediaOverrides: {},
  linkOverrides: {},
}

// Local projects must never inherit business facts or imagery from the demo.
function usesOwnerContent(site: Site) {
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

export function getReadableTextColor(bgColor: string): '#09090b' | '#f5f5f5' {
  const normalized = bgColor.trim().toLowerCase()
  let r = 20
  let g = 20
  let b = 20
  const hexMatch = normalized.match(/^#([\da-f]{3}|[\da-f]{6})$/)
  if (hexMatch) {
    const raw = hexMatch[1]
    const full = raw.length === 3 ? raw.split('').map(c => c + c).join('') : raw
    r = parseInt(full.slice(0, 2), 16)
    g = parseInt(full.slice(2, 4), 16)
    b = parseInt(full.slice(4, 6), 16)
  } else {
    const rgbMatch = normalized.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
    if (!rgbMatch) return '#f5f5f5'
    r = Number(rgbMatch[1])
    g = Number(rgbMatch[2])
    b = Number(rgbMatch[3])
  }
  const linearize = (v: number) => {
    const s = Math.max(0, Math.min(255, v)) / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  const lum = 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
  const contrastLight = (0.913 + 0.05) / (lum + 0.05)
  const contrastDark = (lum + 0.05) / (0.0027 + 0.05)
  return contrastDark >= contrastLight ? '#09090b' : '#f5f5f5'
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}

function hasNonZeroSpacing(value?: string): boolean {
  if (!value) return false
  const matches = value.match(/-?\d+(?:\.\d+)?/g)
  if (!matches) return false
  return matches.some(n => Number(n) !== 0)
}

function renderStyleAttr(style?: ElementStyle, extra = '', contextual = false): string {
  const parts: string[] = []
  if (extra) parts.push(extra)
  const resolvedColor = style?.contrastMode ? undefined : style?.color ?? (style?.backgroundColor ? getReadableTextColor(style.backgroundColor) : undefined)
  if (resolvedColor) parts.push(`color:${resolvedColor}`)
  if (style?.backgroundColor) parts.push(`background:${style.backgroundColor}`)
  if (style?.fontFamily) parts.push(`font-family:${style.fontFamily}`)
  if (style?.fontSize) parts.push(`font-size:${style.fontSize}`)
  if (style?.fontWeight) parts.push(`font-weight:${style.fontWeight}`)
  if (style?.fontStyle) parts.push(`font-style:${style.fontStyle}`)
  if (style?.textTransform) parts.push(`text-transform:${style.textTransform}`)
  if (style?.letterSpacing) parts.push(`letter-spacing:${style.letterSpacing}`)
  if (style?.lineHeight) parts.push(`line-height:${style.lineHeight}`)
  if (style?.opacity) parts.push(`opacity:${style.opacity}`)
  if (style?.filter) parts.push(`filter:${style.filter}`)
  if (style?.aspectRatio) parts.push(`aspect-ratio:${style.aspectRatio}`)
  if (style?.objectFit) parts.push(`object-fit:${style.objectFit}`)
  if (style?.padding) parts.push(`padding:${style.padding}`)
  if (style?.margin) parts.push(`margin:${style.margin}`)
  if (style?.minHeight) parts.push(`min-height:${style.minHeight}`)
  if (style?.borderRadius) parts.push(`border-radius:${style.borderRadius}`)
  if (style?.textAlign) parts.push(`text-align:${style.textAlign}`)
  if (style?.gridColumns) {
    parts.push(`--os-grid-cols:${style.gridColumns}`)
  }
  if (style?.width) parts.push(`width:${style.width};max-width:100%;flex-shrink:0`)
  if (style?.height) parts.push(`height:${style.height}`)
  if (style?.transform) parts.push(`transform:${style.transform}`)
  const styleText = parts.length ? ` style="${escapeHtml(parts.join(';'))}"` : ''
  const insetAttr = (hasNonZeroSpacing(style?.margin) ? ' data-inset="1"' : '') + ((style?.width||style?.height)?' data-os-sized="1"':'')
  const anim = style?.animation
  const animParts: string[] = []
  if (anim?.scroll && anim.scroll !== 'none') {
    animParts.push(`data-anim-scroll="${escapeHtml(anim.scroll)}"`)
    animParts.push(`data-anim-scroll-mode="${escapeHtml(anim.scrollMode || 'in-out')}"`)
  }
  if (anim?.hover && anim.hover !== 'none') {
    animParts.push(`data-anim-hover="${escapeHtml(anim.hover)}"`)
  }
  if (anim?.shader && anim.shader !== 'none') {
    animParts.push(`data-anim-shader="${escapeHtml(anim.shader)}"`)
    animParts.push(`data-anim-shader-trigger="${escapeHtml(anim.shaderTrigger || 'always')}"`)
    animParts.push(`data-anim-shader-intensity="${String(anim.shaderIntensity ?? 0.65)}"`)
    animParts.push(`data-anim-shader-speed="${escapeHtml(anim.shaderSpeed || 'medium')}"`)
  }
  const contrastAttr = contextual && style?.contrastMode && ['auto','light','dark'].includes(style.contrastMode)
    ? ' data-os-contrast-mode="'+style.contrastMode+'"' : contextual && style?.color && style.colorSource!=='preview-role' ? ' data-os-explicit-color=""' : ''
  return styleText + insetAttr + contrastAttr + (animParts.length ? ' ' + animParts.join(' ') : '')
}

export function editScript(selectedIdsInput: string[], initialEnabled = true) {
  const safeSelected = JSON.stringify(selectedIdsInput)
  return `
<style>
  /* Editor chrome must never enter the published-looking document flow. */
  body:not(.os-edit) :is(#os-hover-overlay,#os-corner-layer,#os-snap-v,#os-snap-h,#os-geom-badge,#os-hover-tag,#os-crumb-pill){display:none!important}
  body.os-edit [data-el]{cursor:default;outline:none !important;transition:opacity .14s ease,background-color .14s ease}
  body.os-edit [data-el]:hover{outline:none !important}
  body.os-edit [data-el].os-selected{outline:none !important;box-shadow:none}
  body.os-edit [data-el].os-ancestor-preview{outline:none !important;box-shadow:inset 0 0 0 9999px rgba(255,255,255,.07) !important}
  body.os-edit [data-el].os-ancestor-preview.is-dark-tint{box-shadow:inset 0 0 0 9999px rgba(15,17,20,.07) !important}
  body.os-edit [data-section-id],
  body.os-edit [data-card-index],
  body.os-edit [data-hero-row]{cursor:default}
  body.os-edit [data-dragging="true"]{opacity:.42 !important;cursor:grabbing !important}
  body.os-edit [data-drop="before"]{box-shadow:0 -3px 0 0 #ffffff !important}
  body.os-edit [data-drop="after"]{box-shadow:0 3px 0 0 #ffffff !important}
  body.os-edit [data-card-index][data-drop="before"]{box-shadow:-3px 0 0 0 #ffffff !important}
  body.os-edit [data-card-index][data-drop="after"]{box-shadow:3px 0 0 0 #ffffff !important}
  body.os-edit .os-hover-overlay{position:fixed;z-index:9995;pointer-events:none;background:rgba(255,255,255,.11);border:none;outline:none;box-shadow:none;opacity:0;transition:opacity .14s ease,background-color .14s ease}
  body.os-edit .os-hover-overlay.is-dark-tint{background:rgba(15,17,20,.085)}
  body.os-edit .os-hover-overlay.is-visible{opacity:1}
  body.os-edit .os-corner-layer{position:fixed;inset:0;z-index:9997;pointer-events:none;display:none}
  body.os-edit .os-corner-layer.is-visible{display:block}
  body.os-edit .os-corner{position:fixed;width:28px;height:28px;margin:-14px 0 0 -14px;padding:0;border:none;background:transparent;pointer-events:auto;display:flex;align-items:center;justify-content:center;touch-action:none}
  body.os-edit .os-corner::after{content:'';width:10px;height:10px;border-radius:2px;border:1px solid #252525;background:#fff;transition:transform .12s ease,background-color .12s ease,opacity .12s ease;opacity:.75}
  body.os-edit .os-corner.is-dark-tint::after{background:#252525;border-color:#fff}
  body.os-edit .os-corner:hover::after,body.os-edit .os-corner.is-active::after{transform:scale(1.45);opacity:1;background:rgba(255,255,255,.95)}
  body.os-edit .os-corner.is-dark-tint:hover::after,body.os-edit .os-corner.is-dark-tint.is-active::after{background:rgba(15,17,20,.88)}
  body.os-edit .os-corner[data-corner="move"]{cursor:move}
  body.os-edit .os-corner[data-corner="move"]::after{content:"✥";display:grid;place-items:center;width:20px;height:20px;font:700 15px/1 system-ui;color:#111;background:#fff;border-radius:5px;opacity:1} body.os-edit .os-corner[data-corner="move"].is-dark-tint::after{color:#fff;background:#252525}
  body.os-edit .os-corner[data-corner="ne"]{cursor:nesw-resize}
  body.os-edit .os-corner[data-corner="sw"]{cursor:nesw-resize}
  body.os-edit .os-corner[data-corner="se"]{cursor:nwse-resize}
  body.os-edit .os-geom-badge{position:fixed;z-index:10001;pointer-events:none;display:none;background:rgba(15,15,17,.9);color:#fff;border:none;border-radius:6px;padding:2px 7px;font:600 10px/1.35 Inter,system-ui,sans-serif;letter-spacing:.02em;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.35)}
  body.os-edit .os-snap-guide{position:fixed;z-index:9996;pointer-events:none;opacity:0;transition:opacity .08s ease;background:rgba(230,246,106,.55)}
  body.os-edit .os-snap-guide.is-dark-tint{background:rgba(15,17,20,.38)}
  body.os-edit .os-snap-guide.is-visible{opacity:1}
  body.os-edit .os-snap-v{top:0;bottom:0;width:1px}
  body.os-edit .os-snap-h{left:0;right:0;height:1px}
  body.os-edit .os-tag{position:fixed;z-index:9998;pointer-events:none;background:rgba(15,15,17,.88);color:#fff;border:none;border-radius:6px;padding:2px 6px;font:600 10px/1.3 Inter,system-ui,sans-serif;letter-spacing:.03em;text-transform:uppercase;box-shadow:0 4px 16px rgba(0,0,0,.38);display:none;white-space:nowrap;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
  body.os-edit .os-crumb{position:fixed;z-index:10000;display:none;align-items:center;gap:2px;max-width:calc(100vw - 20px);overflow-x:auto;scrollbar-width:none;padding:2px;border-radius:999px;background:rgba(15,15,17,.92);color:#f5f5f5;border:1px solid rgba(255,255,255,.16);box-shadow:0 8px 24px rgba(0,0,0,.5),0 0 0 0 rgba(230,246,106,0);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);font:500 10.5px/1 Inter,system-ui,-apple-system,sans-serif;user-select:none;transform-origin:left center;transition:transform .2s cubic-bezier(.22,1,.36,1),box-shadow .22s ease,border-color .2s ease,background-color .2s ease,padding .18s ease}
  body.os-edit .os-crumb.is-expanded{padding:3px;border-color:rgba(255,255,255,.22);box-shadow:0 12px 32px rgba(0,0,0,.6)}
  body.os-edit .os-crumb:hover,body.os-edit .os-crumb:focus-within{background:rgba(20,20,23,.97);border-color:rgba(230,246,106,.45);box-shadow:0 12px 28px rgba(0,0,0,.62),0 0 0 1px rgba(230,246,106,.16),0 0 18px rgba(230,246,106,.18)}
  body.os-edit .os-crumb::-webkit-scrollbar{display:none}
  body.os-edit .os-crumb button{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 7px;border-radius:999px;white-space:nowrap;color:rgba(255,255,255,.68);font:500 10.5px/1 Inter,system-ui,-apple-system,sans-serif;letter-spacing:.01em;transition:background-color .14s ease,color .14s ease,transform .14s ease,box-shadow .18s ease}
  body.os-edit .os-crumb button:hover{background:rgba(255,255,255,.12);color:#fff}
  body.os-edit .os-crumb button:active{transform:scale(.95)}
  body.os-edit .os-crumb button.is-active{background:rgba(255,255,255,.14);color:#fff;font-weight:600}
  body.os-edit .os-crumb button.os-crumb-chip{height:20px;padding:0 6px 0 7px;gap:4px;background:transparent;color:#f5f5f5;font-weight:600;font-size:10px;letter-spacing:.015em}
  body.os-edit .os-crumb button.os-crumb-chip:hover{background:rgba(255,255,255,.08);color:#fff}
  body.os-edit .os-crumb-chip-dot{width:5px;height:5px;border-radius:999px;background:#e6f66a;flex-shrink:0}
  body.os-edit .os-crumb-chev{color:rgba(255,255,255,.52);display:inline-flex;align-items:center;flex-shrink:0}
  body.os-edit .os-crumb-dot{width:5px;height:5px;border-radius:999px;background:#e6f66a;flex-shrink:0}
  body.os-edit .os-crumb-sep{color:rgba(255,255,255,.28);font-size:11px;line-height:1;padding:0 1px;flex-shrink:0}
  body.os-edit .os-crumb-div{width:1px;height:12px;background:rgba(255,255,255,.16);margin:0 3px;flex-shrink:0}
  body.os-edit .os-crumb button.os-crumb-parent{height:20px;padding:0 8px 0 6px;gap:3px;background:rgba(230,246,106,.1);color:#e6f66a;border:1px solid rgba(230,246,106,.24);font-weight:600;font-size:10px;letter-spacing:.015em}
  body.os-edit .os-crumb button.os-crumb-parent:hover{background:rgba(230,246,106,.2);border-color:rgba(230,246,106,.55);color:#f4ffa0;box-shadow:0 0 12px rgba(230,246,106,.26)}
  body.os-edit .os-crumb button.os-crumb-parent svg{display:block;flex-shrink:0}
  body.os-edit .os-crumb button.os-crumb-act{width:20px;padding:0;justify-content:center;color:rgba(255,255,255,.72);font-weight:600;font-size:12px}
  body.os-edit .os-crumb button.os-crumb-act:hover{background:rgba(255,255,255,.16);color:#fff}
  body.os-edit .os-crumb button.os-crumb-close{width:20px;padding:0;justify-content:center;color:rgba(255,255,255,.52);font-size:12px}
  body.os-edit .os-crumb button.os-crumb-close:hover{background:rgba(255,255,255,.14);color:#fff}
  @media(prefers-reduced-motion:reduce){body.os-edit .os-crumb,body.os-edit .os-crumb button,body.os-edit .os-hover-overlay,body.os-edit .os-corner::after{transition:none !important}body.os-edit .os-crumb button:active{transform:none !important}}
  body.os-edit [contenteditable="true"]{outline:none !important;border:none;background:rgba(255,255,255,.09);border-radius:4px;cursor:text !important}
  body.os-edit [contenteditable="true"].is-dark-tint{background:rgba(15,17,20,.075)}
  body.os-edit .hero-media-wrap{pointer-events:auto}
</style>
<div id="os-hover-overlay" class="os-hover-overlay"></div>
<div id="os-corner-layer" class="os-corner-layer" aria-label="Element geometry controls">
  <button type="button" class="os-corner" data-corner="move" draggable="false" title="Drag to move element" aria-label="Drag to move element" tabindex="-1"></button>
  <button type="button" class="os-corner" data-corner="ne" draggable="false" title="Drag to resize element" aria-label="Drag to resize element" tabindex="-1"></button>
  <button type="button" class="os-corner" data-corner="sw" draggable="false" title="Drag to resize element" aria-label="Drag to resize element" tabindex="-1"></button>
  <button type="button" class="os-corner" data-corner="se" draggable="false" title="Drag to resize element" aria-label="Drag to resize element" tabindex="-1"></button>
</div>
<div id="os-snap-v" class="os-snap-guide os-snap-v" aria-hidden="true"></div>
<div id="os-snap-h" class="os-snap-guide os-snap-h" aria-hidden="true"></div>
<div id="os-geom-badge" class="os-geom-badge"></div>
<div id="os-hover-tag" class="os-tag"></div>
<div id="os-crumb-pill" class="os-crumb" role="navigation" aria-label="Selected element hierarchy"></div>
<script>
(function(){
  let editEnabled = ${initialEnabled ? 'true' : 'false'};
  document.body.classList.toggle('os-edit', editEnabled);
  if (editEnabled) document.body.dataset.osEditing = 'true';
  else delete document.body.dataset.osEditing;
  const overlayEl = document.getElementById('os-hover-overlay');
  const cornerLayer = document.getElementById('os-corner-layer');
  const cornerBtns = cornerLayer ? Array.from(cornerLayer.querySelectorAll('.os-corner')) : [];
  const snapV = document.getElementById('os-snap-v');
  const snapH = document.getElementById('os-snap-h');
  const geomBadge = document.getElementById('os-geom-badge');
  const tagEl = document.getElementById('os-hover-tag');
  const crumbEl = document.getElementById('os-crumb-pill');
  let hoveredEl = null;
  let activeCorner = null;
  let cornerDrag = null;
  const containerIds = new Set(['body','main','header','header-nav','footer','journeys-grid','hero-copy','journeys-head','pricing-grid','testimonials-grid','faq-list','section-about','section-contact','section-pricing','section-testimonials','section-faq']);
  const shortNames = {
    body:'body', main:'main', header:'header', 'header-nav':'nav', brand:'brand', 'header-cta':'btn',
    'section-hero':'hero', 'hero-img':'img', 'hero-copy':'copy', 'hero-kicker':'kicker', 'hero-title':'h1', 'hero-subtitle':'sub', 'hero-cta':'btn',
    'section-journeys':'journeys', 'journeys-head':'head', 'journeys-label':'label', 'journeys-title':'h2', 'journeys-all':'link', 'journeys-grid':'grid',
    'section-about':'about', 'about-label':'label', 'about-title':'h2', 'about-body':'p',
    'section-contact':'contact', 'contact-title':'h2', 'contact-body':'p',
    'section-pricing':'pricing', 'pricing-label':'label', 'pricing-title':'h2', 'pricing-subtitle':'sub', 'pricing-grid':'grid',
    'section-testimonials':'quotes', 'testimonials-label':'label', 'testimonials-title':'h2', 'testimonials-grid':'grid',
    'section-faq':'faq', 'faq-label':'label', 'faq-title':'h2', 'faq-list':'list',
    footer:'footer', 'footer-brand':'brand', 'footer-tagline':'text', 'footer-top':'link',
  };
  let selectedIds = ${safeSelected};
  let crumbExpanded = false;
  let lastActiveId = selectedIds[selectedIds.length - 1] || '';
  let dragKind = null;
  let dragValue = null;
  let justDragged = false;
  let previewAncestorEl = null;
  let rafPos = 0;

  function isSurfaceLight(el){
    let node = el;
    while (node && node.nodeType === 1) {
      const cs = window.getComputedStyle(node);
      if (cs.backgroundImage && cs.backgroundImage !== 'none' && /url\\(/i.test(cs.backgroundImage)) {
        if (node.classList && (node.classList.contains('hero') || node.classList.contains('hero-media-wrap'))) return false;
      }
      const bg = cs.backgroundColor || '';
      const m = bg.match(/rgba?\\(\\s*([\\d.]+)\\s*,\\s*([\\d.]+)\\s*,\\s*([\\d.]+)(?:\\s*,\\s*([\\d.]+))?\\s*\\)/i);
      if (m) {
        const a = m[4] === undefined ? 1 : parseFloat(m[4]);
        if (a >= 0.25) {
          const r = parseFloat(m[1]);
          const g = parseFloat(m[2]);
          const b = parseFloat(m[3]);
          const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          return lum > 0.55;
        }
      }
      if (node.classList && node.classList.contains('hero')) return false;
      if (node.tagName === 'HEADER' || node.tagName === 'FOOTER') return false;
      node = node.parentElement;
    }
    return true;
  }

  function clearAncestorPreview(){
    if (previewAncestorEl) {
      previewAncestorEl.classList.remove('os-ancestor-preview', 'is-dark-tint');
      previewAncestorEl = null;
    }
  }

  function isContainerEl(el, id){
    const tag = el.tagName.toLowerCase();
    return tag !== 'img' && tag !== 'video' && (
      containerIds.has(id) ||
      el.hasAttribute('data-section-id') ||
      el.hasAttribute('data-card-index') ||
      el.classList.contains('plan-card') ||
      el.classList.contains('quote-card') ||
      el.classList.contains('faq-item')
    );
  }

  function getChain(el){
    const chain = [];
    let cur = el;
    while (cur && cur.nodeType === 1) {
      if (cur.hasAttribute('data-el')) chain.unshift(cur);
      if (cur === document.body) break;
      cur = cur.parentElement;
    }
    return chain;
  }

  function crumbLabel(el){
    const id = el.getAttribute('data-el') || '';
    if (shortNames[id]) return shortNames[id];
    const cardChild = id.match(/^card-([a-z0-9-]+?)-(img|place|name|details|body)$/);
    if (cardChild) return cardChild[2];
    const cardRoot = id.match(/^card-([a-z0-9-]+)$/);
    if (cardRoot) return cardRoot[1];
    if (id.startsWith('nav-')) return id.replace('nav-','');
    return el.tagName.toLowerCase();
  }

  function placeOutOfWay(el, boxW, boxH, gap, pad){
    const rect = el.getBoundingClientRect();
    const id = el.getAttribute('data-el') || '';
    const isHuge = id === 'body' || id === 'main' || rect.height > window.innerHeight * 0.72;
    let top;
    let left;
    if (isHuge) {
      top = Math.max(pad, window.innerHeight - boxH - 12);
      left = 12;
    } else {
      const headerEl = el.closest && el.closest('header');
      const hasSpaceAbove = rect.top >= boxH + gap + 6;
      if (hasSpaceAbove && !headerEl) {
        top = rect.top - boxH - gap;
      } else if (headerEl) {
        const hRect = headerEl.getBoundingClientRect();
        top = Math.max(rect.bottom + gap, hRect.bottom + 8);
      } else if (rect.bottom + gap + boxH + 6 <= window.innerHeight) {
        top = rect.bottom + gap;
      } else {
        top = Math.max(pad, window.innerHeight - boxH - 12);
      }
      left = rect.left;
    }
    const maxLeft = Math.max(pad, window.innerWidth - boxW - pad);
    const maxTop = Math.max(pad, window.innerHeight - boxH - pad);
    return {
      top: Math.max(pad, Math.min(maxTop, Math.round(top))),
      left: Math.max(pad, Math.min(maxLeft, Math.round(left))),
    };
  }

  function positionCrumb(){
    if (!crumbEl || crumbEl.style.display === 'none') return;
    const activeId = selectedIds[selectedIds.length - 1];
    if (!activeId) return hideCrumb();
    const el = document.querySelector('[data-el="' + CSS.escape(activeId) + '"]');
    if (!el) return hideCrumb();
    const pillW = crumbEl.offsetWidth || 84;
    const pillH = crumbEl.offsetHeight || 26;
    const pos = placeOutOfWay(el, pillW, pillH, 10, 8);
    crumbEl.style.top = pos.top + 'px';
    crumbEl.style.left = pos.left + 'px';
  }

  function hideCrumb(){
    clearAncestorPreview();
    if (crumbEl) {
      crumbEl.style.display = 'none';
      crumbEl.classList.remove('is-expanded');
      crumbEl.innerHTML = '';
    }
  }

  function renderCrumb(){
    if (!crumbEl || dragKind) return hideCrumb();
    const activeEl = document.activeElement;
    if (activeEl && activeEl.getAttribute && activeEl.getAttribute('contenteditable') === 'true') return hideCrumb();
    const activeId = selectedIds[selectedIds.length - 1];
    if (!activeId) return hideCrumb();
    const el = document.querySelector('[data-el="' + CSS.escape(activeId) + '"]');
    if (!el) return hideCrumb();
    const chain = getChain(el);
    if (!chain.length) return hideCrumb();

    crumbEl.innerHTML = '';
    crumbEl.classList.toggle('is-expanded', crumbExpanded);

    if (!crumbExpanded) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'os-crumb-chip';
      chip.title = 'Click to expand element path for #' + activeId;
      chip.setAttribute('aria-expanded', 'false');
      chip.setAttribute('aria-label', 'Expand path for ' + crumbLabel(el));

      const dot = document.createElement('span');
      dot.className = 'os-crumb-chip-dot';
      dot.setAttribute('aria-hidden', 'true');
      chip.appendChild(dot);

      const label = document.createElement('span');
      label.textContent = crumbLabel(el);
      chip.appendChild(label);

      if (chain.length > 1) {
        const chev = document.createElement('span');
        chev.className = 'os-crumb-chev';
        chev.setAttribute('aria-hidden', 'true');
        chev.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';
        chip.appendChild(chev);
      }

      chip.addEventListener('click', ev => {
        ev.preventDefault();
        ev.stopPropagation();
        crumbExpanded = true;
        renderCrumb();
      });
      crumbEl.appendChild(chip);
      crumbEl.style.display = 'flex';
      positionCrumb();
      return;
    }

    chain.forEach((node, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.className = 'os-crumb-sep';
        sep.textContent = '›';
        sep.setAttribute('aria-hidden', 'true');
        crumbEl.appendChild(sep);
      }
      const id = node.getAttribute('data-el') || '';
      const isLast = idx === chain.length - 1;
      const inMulti = !isLast && selectedIds.includes(id);
      const btn = document.createElement('button');
      btn.type = 'button';
      if (isLast) btn.className = 'is-active';
      btn.title = (isLast ? 'Selected: ' : 'Click to select · Shift+click to add to chat: ') + '<' + node.tagName.toLowerCase() + '> #' + id;
      if (inMulti) {
        const dot = document.createElement('span');
        dot.className = 'os-crumb-dot';
        btn.appendChild(dot);
      }
      const txt = document.createElement('span');
      txt.textContent = crumbLabel(node);
      btn.appendChild(txt);

      btn.addEventListener('mouseenter', () => {
        clearAncestorPreview();
        if (!isLast) {
          previewAncestorEl = node;
          node.classList.add('os-ancestor-preview');
          node.classList.toggle('is-dark-tint', isSurfaceLight(node));
        }
      });
      btn.addEventListener('mouseleave', () => {
        clearAncestorPreview();
      });
      btn.addEventListener('click', ev => {
        ev.preventDefault();
        ev.stopPropagation();
        clearAncestorPreview();
        if (ev.shiftKey && id) {
          const next = selectedIds.includes(id)
            ? selectedIds.filter(item => item !== id)
            : selectedIds.concat(id);
          markSelected(next);
          parent.postMessage(describe(node, true, false), '*');
        } else {
          crumbExpanded = false;
          markSelected(id);
          parent.postMessage(describe(node, false, false), '*');
        }
      });
      crumbEl.appendChild(btn);
    });

    if (chain.length > 1) {
      const parentNode = chain[chain.length - 2];
      const parentId = parentNode.getAttribute('data-el') || '';
      const div = document.createElement('span');
      div.className = 'os-crumb-div';
      crumbEl.appendChild(div);

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'os-crumb-parent';
      upBtn.title = 'Instantly select parent container (#' + parentId + ')';
      upBtn.setAttribute('aria-label', 'Select parent container ' + parentId);
      upBtn.innerHTML = '<svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5m-6 6 6-6 6 6"/></svg><span>Parent</span>';
      upBtn.addEventListener('mouseenter', () => {
        clearAncestorPreview();
        previewAncestorEl = parentNode;
        parentNode.classList.add('os-ancestor-preview');
      });
      upBtn.addEventListener('mouseleave', clearAncestorPreview);
      upBtn.addEventListener('click', ev => {
        ev.preventDefault();
        ev.stopPropagation();
        clearAncestorPreview();
        crumbExpanded = false;
        markSelected(parentId);
        parent.postMessage(describe(parentNode, false, false), '*');
      });
      crumbEl.appendChild(upBtn);

      if (!selectedIds.includes(parentId)) {
        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'os-crumb-act';
        addBtn.title = 'Add wrapping parent (#' + parentId + ') to chat';
        addBtn.setAttribute('aria-label', 'Add parent ' + parentId + ' to chat');
        addBtn.textContent = '+';
        addBtn.addEventListener('mouseenter', () => {
          clearAncestorPreview();
          previewAncestorEl = parentNode;
          parentNode.classList.add('os-ancestor-preview');
        });
        addBtn.addEventListener('mouseleave', clearAncestorPreview);
        addBtn.addEventListener('click', ev => {
          ev.preventDefault();
          ev.stopPropagation();
          clearAncestorPreview();
          const next = [parentId].concat(selectedIds.filter(item => item !== parentId));
          markSelected(next);
          parent.postMessage(describe(parentNode, true, true), '*');
        });
        crumbEl.appendChild(addBtn);
      }
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'os-crumb-close';
    closeBtn.title = 'Collapse path';
    closeBtn.setAttribute('aria-label', 'Collapse element path');
    closeBtn.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>';
    closeBtn.addEventListener('click', ev => {
      ev.preventDefault();
      ev.stopPropagation();
      clearAncestorPreview();
      crumbExpanded = false;
      renderCrumb();
    });
    crumbEl.appendChild(closeBtn);

    crumbEl.style.display = 'flex';
    positionCrumb();
    crumbEl.scrollLeft = crumbEl.scrollWidth;
  }

  function markSelected(next){
    if (Array.isArray(next)) {
      selectedIds = next.filter(Boolean);
    } else if (next) {
      selectedIds = [next];
    } else {
      selectedIds = [];
    }
    const nextActiveId = selectedIds[selectedIds.length - 1] || '';
    if (nextActiveId !== lastActiveId) {
      crumbExpanded = false;
      lastActiveId = nextActiveId;
    }
    document.querySelectorAll('.os-selected').forEach(el => el.classList.remove('os-selected'));
    selectedIds.forEach(id => {
      const target = document.querySelector('[data-el="' + CSS.escape(id) + '"]');
      if (target) target.classList.add('os-selected');
    });
    renderCrumb();
  }

  function parseTranslate(str){
    if (!str) return { x: 0, y: 0 };
    const m = String(str).match(/translate\\(\\s*(-?[\\d.]+)px\\s*,\\s*(-?[\\d.]+)px\\s*\\)/i);
    if (m) return { x: parseFloat(m[1]) || 0, y: parseFloat(m[2]) || 0 };
    const m2 = String(str).match(/translate3d\\(\\s*(-?[\\d.]+)px\\s*,\\s*(-?[\\d.]+)px/i);
    if (m2) return { x: parseFloat(m2[1]) || 0, y: parseFloat(m2[2]) || 0 };
    return { x: 0, y: 0 };
  }

  function hideCorners(){
    if (cornerLayer) cornerLayer.classList.remove('is-visible');
    activeCorner = null;
  }

  function positionOverlay(){
    const selectedId=selectedIds[selectedIds.length-1];
    const target = cornerDrag ? cornerDrag.el : hoveredEl || (selectedId?document.querySelector('[data-el="'+CSS.escape(selectedId)+'"]'):null);
    if (!overlayEl || !target || !target.isConnected) {
      if (overlayEl) overlayEl.classList.remove('is-visible');
      hideCorners();
      return;
    }
    const id = target.getAttribute('data-el') || '';
    if (id === 'body' || id === 'main' || target.getAttribute('contenteditable') === 'true') {
      overlayEl.classList.remove('is-visible');
      hideCorners();
      return;
    }
    const r = target.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom<=0 || r.right<=0 || r.top>=innerHeight || r.left>=innerWidth) {
      overlayEl.classList.remove('is-visible');
      hideCorners();
      return;
    }
    const light = isSurfaceLight(target);
    const pad = (r.width < 280 && r.height < 96) ? 4 : 0;
    const x = r.left - pad;
    const y = r.top - pad;
    const w = r.width + pad * 2;
    const h = r.height + pad * 2;
    const cs = window.getComputedStyle(target);
    const parsedBr = parseFloat(cs.borderTopLeftRadius) || 0;
    const br = pad > 0 ? Math.max(6, Math.min(18, parsedBr)) : Math.min(18, parsedBr);
    overlayEl.style.top = y + 'px';
    overlayEl.style.left = x + 'px';
    overlayEl.style.width = w + 'px';
    overlayEl.style.height = h + 'px';
    overlayEl.style.borderRadius = br + 'px';
    overlayEl.classList.toggle('is-dark-tint', light);
    overlayEl.classList.add('is-visible');

    const isHeaderNavLink = Boolean(
      target.closest &&
      target.closest('nav[data-el="header-nav"]') &&
      (target.tagName === 'A' || target.hasAttribute('data-page-link'))
    );
    if (cornerLayer && cornerBtns.length === 4 && !dragKind && !isHeaderNavLink) {
      activeCorner = target;
      const coords = [
        [x, y],
        [x + w, y],
        [x, y + h],
        [x + w, y + h],
      ];
      cornerBtns.forEach((btn, idx) => {
        btn.style.left = Math.min(innerWidth-14,Math.max(14,coords[idx][0])) + 'px';
        btn.style.top = Math.min(innerHeight-14,Math.max(14,coords[idx][1])) + 'px';
        btn.classList.toggle('is-dark-tint', light);
      });
      cornerLayer.classList.add('is-visible');
    } else {
      hideCorners();
    }
  }

  function hideSnapGuides(){
    if (snapV) snapV.classList.remove('is-visible', 'is-dark-tint');
    if (snapH) snapH.classList.remove('is-visible', 'is-dark-tint');
  }

  function showGeomBadge(text, clientX, clientY){
    if (!geomBadge) return;
    geomBadge.textContent = text;
    geomBadge.style.display = 'block';
    const x = Math.min(window.innerWidth - 96, Math.max(8, clientX + 12));
    const y = Math.max(8, clientY - 26);
    geomBadge.style.left = x + 'px';
    geomBadge.style.top = y + 'px';
  }

  function hideGeomBadge(){
    if (geomBadge) geomBadge.style.display = 'none';
  }

  function showTag(el, prefix){
    if (!el || !tagEl || cornerDrag) return;
    hoveredEl = el;
    positionOverlay();
    const id = el.getAttribute('data-el') || '';
    if (id && id === selectedIds[selectedIds.length - 1]) {
      tagEl.style.display = 'none';
      return;
    }
    const tag = el.tagName.toLowerCase();
    tagEl.textContent = (prefix || tag) + (id ? ' #' + id : '');
    tagEl.style.display = 'block';
    const pos = placeOutOfWay(el, tagEl.offsetWidth || 80, tagEl.offsetHeight || 20, 8, 6);
    tagEl.style.top = pos.top + 'px';
    tagEl.style.left = pos.left + 'px';
  }

  function hideTag(){
    if (cornerDrag) return;
    hoveredEl = null;
    if (tagEl) tagEl.style.display = 'none';
    if(editEnabled&&selectedIds.length){positionOverlay();return;}
    if (overlayEl) overlayEl.classList.remove('is-visible');
    hideCorners();
  }

  cornerBtns.forEach(btn => {
    btn.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); });
    btn.addEventListener('mousedown', ev => { ev.preventDefault(); ev.stopPropagation(); });
    btn.addEventListener('pointerdown', ev => {
      const target = activeCorner || hoveredEl;
      if (!target || !target.isConnected) return;
      const id = target.getAttribute('data-el') || '';
      if (!id || id === 'body' || id === 'main') return;
      ev.preventDefault();
      ev.stopPropagation();
      const mode = btn.getAttribute('data-corner') || 'se';
      const rect = target.getBoundingClientRect();
      const baseT = parseTranslate(target.style.transform);
      cornerDrag = {
        el: target,
        id,
        mode,
        btn,
        pointerId: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        startW: Math.max(24, rect.width),
        startH: Math.max(20, rect.height),
        baseTx: baseT.x,
        baseTy: baseT.y,
        moved: false,
        lastW: Math.round(rect.width),
        lastH: Math.round(rect.height),
        lastTx: Math.round(baseT.x),
        lastTy: Math.round(baseT.y),
      };
      btn.classList.add('is-active');
      if (tagEl) tagEl.style.display = 'none';
      markSelected(id);
      parent.postMessage(describe(target, false, false), '*');
      try { btn.setPointerCapture(ev.pointerId); } catch {}
    });

    btn.addEventListener('pointermove', ev => {
      if (!cornerDrag || ev.pointerId !== cornerDrag.pointerId) return;
      ev.preventDefault();
      const dx = ev.clientX - cornerDrag.startX;
      const dy = ev.clientY - cornerDrag.startY;
      if (Math.hypot(dx, dy) > 2) cornerDrag.moved = true;
      const el = cornerDrag.el;
      if (cornerDrag.mode === 'move') {
        let tx = Math.round(cornerDrag.baseTx + dx);
        let ty = Math.round(cornerDrag.baseTy + dy);
        el.style.transform = 'translate(' + tx + 'px, ' + ty + 'px)';
        const elRect = el.getBoundingClientRect();
        const elCx = elRect.left + elRect.width / 2;
        const elCy = elRect.top + elRect.height / 2;
        const refContainer = (el.closest && el.closest('section, header, footer')) || document.body;
        const refRect = refContainer && refContainer !== document.body ? refContainer.getBoundingClientRect() : null;
        const targetCx = refRect ? refRect.left + refRect.width / 2 : window.innerWidth / 2;
        const targetCy = refRect ? refRect.top + refRect.height / 2 : window.innerHeight / 2;
        const light = isSurfaceLight(el);
        const SNAP_THRESHOLD = 6;
        let snappedX = false;
        let snappedY = false;
        if (Math.abs(elCx - targetCx) <= SNAP_THRESHOLD) {
          tx = Math.round(tx + (targetCx - elCx));
          snappedX = true;
        }
        if (Math.abs(elCy - targetCy) <= SNAP_THRESHOLD) {
          ty = Math.round(ty + (targetCy - elCy));
          snappedY = true;
        }
        if (snappedX || snappedY) {
          el.style.transform = 'translate(' + tx + 'px, ' + ty + 'px)';
        }
        if (snapV) {
          snapV.style.left = Math.round(targetCx) + 'px';
          snapV.classList.toggle('is-dark-tint', light);
          snapV.classList.toggle('is-visible', snappedX);
        }
        if (snapH) {
          snapH.style.top = Math.round(targetCy) + 'px';
          snapH.classList.toggle('is-dark-tint', light);
          snapH.classList.toggle('is-visible', snappedY);
        }
        cornerDrag.lastTx = tx;
        cornerDrag.lastTy = ty;
        showGeomBadge((tx >= 0 ? '+' : '') + tx + ', ' + (ty >= 0 ? '+' : '') + ty + ' px', ev.clientX, ev.clientY);
      } else {
        hideSnapGuides();
        const dirX = cornerDrag.mode === 'sw' ? -1 : 1;
        const dirY = cornerDrag.mode === 'ne' ? -1 : 1;
        let nextW = Math.max(24, Math.round(cornerDrag.startW + dx * dirX));
        let nextH = Math.max(20, Math.round(cornerDrag.startH + dy * dirY));
        if (ev.shiftKey && cornerDrag.startH > 0) {
          const ratio = cornerDrag.startW / cornerDrag.startH;
          nextH = Math.max(20, Math.round(nextW / ratio));
        }
        el.setAttribute('data-os-sized','1');
        el.style.width = nextW + 'px';
        el.style.maxWidth='100%';el.style.flexShrink='0';
        el.style.height = nextH + 'px';
        cornerDrag.lastW = nextW;
        cornerDrag.lastH = nextH;
        showGeomBadge(nextW + ' × ' + nextH, ev.clientX, ev.clientY);
      }
      positionOverlay();
      positionCrumb();
    });

    const endCornerDrag = ev => {
      if (!cornerDrag || (ev.pointerId !== undefined && ev.pointerId !== cornerDrag.pointerId)) return;
      const d = cornerDrag;
      cornerDrag = null;
      d.btn.classList.remove('is-active');
      hideGeomBadge();
      hideSnapGuides();
      try { d.btn.releasePointerCapture(d.pointerId); } catch {}
      if (d.moved) {
        justDragged = true;
        window.setTimeout(() => { justDragged = false; }, 120);
        if (d.mode === 'move') {
          parent.postMessage({
            type: 'os-update-geometry',
            id: d.id,
            mode: 'move',
            transform: 'translate(' + d.lastTx + 'px, ' + d.lastTy + 'px)',
          }, '*');
        } else {
          parent.postMessage({
            type: 'os-update-geometry',
            id: d.id,
            mode: 'resize',
            width: d.lastW + 'px',
            height: d.lastH + 'px',
          }, '*');
        }
      }
    };
    btn.addEventListener('pointerup', endCornerDrag);
    btn.addEventListener('pointercancel', endCornerDrag);
  });

  function describe(el, shiftKey, keepFocus){
    const id = el.getAttribute('data-el');
    const tag = el.tagName.toLowerCase();
    const cs = window.getComputedStyle(el);
    const kind = (tag === 'img' || tag === 'video') ? 'media' : (isContainerEl(el, id || '') ? 'container' : 'text');
    return {
      type: 'os-select',
      id,
      tag,
      kind,
      shiftKey: Boolean(shiftKey),
      keepFocus: Boolean(keepFocus),
      text: kind === 'text' ? (el.innerText || el.textContent || '').trim() : '',
      color: cs.color || '',
      backgroundColor: cs.backgroundColor || '',
      src: kind === 'media' ? el.getAttribute('src') || '' : '',
      mediaKind: tag === 'video' ? 'video' : (tag === 'img' ? 'image' : undefined),
    };
  }

  function clearDrops(){
    document.querySelectorAll('[data-drop]').forEach(el => el.removeAttribute('data-drop'));
    document.querySelectorAll('[data-dragging]').forEach(el => el.removeAttribute('data-dragging'));
  }

  if (crumbEl) {
    crumbEl.addEventListener('mouseenter', hideTag);
    crumbEl.addEventListener('click', ev => ev.stopPropagation());
    crumbEl.addEventListener('mousedown', ev => ev.stopPropagation());
  }

  let scrollReportRaf = 0;
  const scrollInitAt = performance.now();
  const schedulePos = () => {
    if (!rafPos) {
      rafPos = requestAnimationFrame(() => {
        rafPos = 0;
        if (editEnabled) {
          positionCrumb();
          positionOverlay();
        }
      });
    }
    if (performance.now() - scrollInitAt < 280) return;
    if (!scrollReportRaf) {
      scrollReportRaf = requestAnimationFrame(() => {
        scrollReportRaf = 0;
        parent.postMessage({ type: 'os-scroll-y', y: Math.round(window.scrollY || 0) }, '*');
      });
    }
  };
  window.addEventListener('scroll', schedulePos, { passive: true, capture: true });
  window.addEventListener('resize', schedulePos, { passive: true });

  function syncDraggableAttrs(on){
    document.querySelectorAll('[data-section-id],[data-card-index],[data-hero-row]').forEach(el => {
      if (on) el.setAttribute('draggable', 'true');
      else el.removeAttribute('draggable');
    });
  }
  syncDraggableAttrs(editEnabled);

  function setEditEnabled(on, nextIds){
    editEnabled = Boolean(on);
    document.body.classList.toggle('os-edit', editEnabled);
    if (editEnabled) {
      document.body.dataset.osEditing = 'true';
    } else {
      delete document.body.dataset.osEditing;
    }
    syncDraggableAttrs(editEnabled);
    if (!editEnabled) {
      if (cornerDrag) {
        try { cornerDrag.btn.releasePointerCapture(cornerDrag.pointerId); } catch {}
        cornerDrag.btn.classList.remove('is-active');
        cornerDrag = null;
      }
      dragKind = null;
      dragValue = null;
      crumbExpanded = false;
      hideGeomBadge();
      hideSnapGuides();
      hideTag();
      hideCrumb();
      clearAncestorPreview();
      clearDrops();
      document.querySelectorAll('[contenteditable="true"]').forEach(el => el.blur());
      document.querySelectorAll('.os-selected').forEach(el => el.classList.remove('os-selected'));
    } else if (Array.isArray(nextIds)) {
      markSelected(nextIds);
    } else if (selectedIds.length) {
      markSelected(selectedIds);
    }
  }

  document.addEventListener('mouseover', e => {
    if (!editEnabled) return;
    if (cornerDrag) return;
    if (cornerLayer && cornerLayer.contains(e.target)) return;
    if (crumbEl && crumbEl.contains(e.target)) return hideTag();
    const el = e.target && e.target.closest ? e.target.closest('[data-el]') : null;
    if (!el || dragKind) return hideTag();
    showTag(el);
  });

  document.addEventListener('mouseout', e => {
    if (!editEnabled) return;
    if (cornerDrag) return;
    if (cornerLayer && e.relatedTarget && cornerLayer.contains(e.relatedTarget)) return;
    if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('[data-el]')) {
      hideTag();
    }
  });

  document.addEventListener('click', e => {
    if (!editEnabled) return;
    if (crumbEl && crumbEl.contains(e.target)) return;
    if (justDragged) {
      justDragged = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const el = e.target && e.target.closest ? e.target.closest('[data-el]') : null;
    if (!el) return;
    if (el.getAttribute('contenteditable') === 'true') return;
    e.preventDefault();
    e.stopPropagation();
    const id = el.getAttribute('data-el');
    const inHeaderNav = Boolean(el.closest && el.closest('nav[data-el="header-nav"]'));
    if (inHeaderNav && !e.shiftKey && id !== 'brand') {
      const navPageLink = el.closest('[data-page-link]');
      if (navPageLink) {
        const targetPageId = navPageLink.getAttribute('data-page-link');
        if (targetPageId) {
          hideTag();
          parent.postMessage({ type: 'os-navigate-page', pageId: targetPageId }, '*');
          return;
        }
      }
      const navAnchor = el.closest('a[href]');
      if (navAnchor) {
        const href = navAnchor.getAttribute('href') || '';
        if (href.startsWith('#page-')) {
          hideTag();
          parent.postMessage({ type: 'os-navigate-page-slug', slug: href.slice(6) }, '*');
          return;
        }
        if (href.startsWith('#')) {
          const secId = href.slice(1);
          const localTarget = secId && secId !== 'top' ? document.getElementById(secId) : null;
          if (localTarget) {
            hideTag();
            localTarget.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
            return;
          }
          if (secId && secId !== 'top') {
            hideTag();
            parent.postMessage({ type: 'os-navigate-section', sectionId: secId }, '*');
            return;
          }
        }
      }
    }
    if (crumbExpanded && id && id === selectedIds[selectedIds.length - 1] && !e.shiftKey) {
      crumbExpanded = false;
      renderCrumb();
      return;
    }
    if (e.shiftKey && id) {
      const next = selectedIds.includes(id)
        ? selectedIds.filter(item => item !== id)
        : selectedIds.concat(id);
      markSelected(next);
      parent.postMessage(describe(el, true, false), '*');
    } else {
      crumbExpanded = false;
      markSelected(id);
      parent.postMessage(describe(el, false, false), '*');
    }
    hideTag();
  }, true);

  document.addEventListener('keydown', e => {
    if (!editEnabled) return;
    if (e.key === 'Escape' && document.activeElement?.getAttribute('contenteditable') !== 'true') {
      if (crumbExpanded) {
        crumbExpanded = false;
        renderCrumb();
        return;
      }
      markSelected('');
      parent.postMessage({ type: 'os-deselect' }, '*');
    }
  });

  document.addEventListener('dblclick', e => {
    if (!editEnabled) return;
    if (crumbEl && crumbEl.contains(e.target)) return;
    const el = e.target && e.target.closest ? e.target.closest('[data-el]') : null;
    if (!el) return;
    const id = el.getAttribute('data-el') || '';
    const tag = el.tagName.toLowerCase();
    if (tag === 'img' || tag === 'video' || isContainerEl(el, id)) return;
    e.preventDefault();
    e.stopPropagation();
    markSelected(id);
    parent.postMessage(describe(el, false, false), '*');
    hideCrumb();
    el.setAttribute('contenteditable', 'true');
    el.classList.toggle('is-dark-tint', isSurfaceLight(el));
    el.setAttribute('draggable', 'false');
    el.focus();
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(range);

    let dirtySent = false;
    const onInput = () => {
      if (dirtySent) return;
      dirtySent = true;
      parent.postMessage({ type: 'os-dirty-edit' }, '*');
    };
    const finish = () => {
      el.removeAttribute('contenteditable');
      if (el.hasAttribute('data-hero-row') || el.hasAttribute('data-card-index')) el.setAttribute('draggable', 'true');
      el.removeEventListener('blur', finish);
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('input', onInput);
      parent.postMessage({ type: 'os-update-text', id, text: (el.innerText || '').trim() }, '*');
      renderCrumb();
    };
    const onKey = ev => {
      if (ev.key === 'Escape') { ev.preventDefault(); el.blur(); }
      if (ev.key === 'Enter' && !ev.shiftKey && tag !== 'h1') { ev.preventDefault(); el.blur(); }
    };
    el.addEventListener('blur', finish);
    el.addEventListener('keydown', onKey);
    el.addEventListener('input', onInput);
  }, true);

  document.addEventListener('dragstart', e => {
    if (!editEnabled) { e.preventDefault(); return; }
    const card = e.target.closest ? e.target.closest('[data-card-index]') : null;
    const row = e.target.closest ? e.target.closest('[data-hero-row]') : null;
    const sec = e.target.closest ? e.target.closest('[data-section-id]') : null;
    const target = card || row || sec;
    if (!target || target.getAttribute('contenteditable') === 'true') {
      e.preventDefault();
      return;
    }
    if (card) {
      dragKind = 'card';
      dragValue = Number(card.getAttribute('data-card-index'));
    } else if (row) {
      dragKind = 'hero-row';
      dragValue = row.getAttribute('data-hero-row');
    } else if (sec) {
      dragKind = 'section';
      dragValue = sec.getAttribute('data-section-id');
    }
    target.setAttribute('data-dragging', 'true');
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', String(dragValue)); } catch {}
    hideTag();
    hideCrumb();
  });

  document.addEventListener('dragover', e => {
    if (!editEnabled || !dragKind) return;
    let target = null;
    if (dragKind === 'card') target = e.target.closest('[data-card-index]');
    else if (dragKind === 'hero-row') target = e.target.closest('[data-hero-row]');
    else if (dragKind === 'section') target = e.target.closest('[data-section-id]');
    if (!target) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    document.querySelectorAll('[data-drop]').forEach(el => { if (el !== target) el.removeAttribute('data-drop'); });
    const rect = target.getBoundingClientRect();
    const after = dragKind === 'card'
      ? (e.clientX - rect.left) > rect.width / 2
      : (e.clientY - rect.top) > rect.height / 2;
    target.setAttribute('data-drop', after ? 'after' : 'before');
  });

  document.addEventListener('drop', e => {
    if (!editEnabled || !dragKind) return;
    let target = null;
    if (dragKind === 'card') target = e.target.closest('[data-card-index]');
    else if (dragKind === 'hero-row') target = e.target.closest('[data-hero-row]');
    else if (dragKind === 'section') target = e.target.closest('[data-section-id]');
    const pos = target ? target.getAttribute('data-drop') || 'before' : 'before';
    if (target) {
      e.preventDefault();
      if (dragKind === 'card') {
        const toIndex = Number(target.getAttribute('data-card-index'));
        if (toIndex !== dragValue) {
          parent.postMessage({ type: 'os-reorder-cards', fromIndex: dragValue, toIndex, position: pos }, '*');
        }
      } else if (dragKind === 'hero-row') {
        const toId = target.getAttribute('data-hero-row');
        if (toId && toId !== dragValue) {
          parent.postMessage({ type: 'os-reorder-hero-rows', fromId: dragValue, toId, position: pos }, '*');
        }
      } else if (dragKind === 'section') {
        const toId = target.getAttribute('data-section-id');
        if (toId && toId !== dragValue) {
          parent.postMessage({ type: 'os-reorder-sections', fromId: dragValue, toId, position: pos }, '*');
        }
      }
    }
    dragKind = null;
    dragValue = null;
    justDragged = true;
    setTimeout(() => { justDragged = false; }, 120);
    clearDrops();
  });

  document.addEventListener('dragend', () => {
    dragKind = null;
    dragValue = null;
    clearDrops();
    renderCrumb();
  });

  document.addEventListener('contextmenu', e => {
    if (!editEnabled) return;
    if (crumbEl && crumbEl.contains(e.target)) return;
    const el = e.target && e.target.closest ? e.target.closest('[data-el]') : null;
    if (!el) return;
    const id = el.getAttribute('data-el');
    if (!id) return;
    e.preventDefault();
    e.stopPropagation();
    markSelected(id);
    parent.postMessage({
      type: 'os-context-menu',
      clientX: e.clientX,
      clientY: e.clientY,
      element: describe(el, false, false),
    }, '*');
  }, true);

  window.addEventListener('message', e => {
    const msg = e.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'os-set-edit-mode') {
      setEditEnabled(Boolean(msg.enabled), Array.isArray(msg.selectedIds) ? msg.selectedIds : undefined);
    } else if (msg.type === 'os-set-selected') {
      if (editEnabled) markSelected(Array.isArray(msg.ids) ? msg.ids : msg.id);
    } else if (msg.type === 'os-focus-element' && e.source===parent && typeof msg.id==='string') {
      const matches=document.querySelectorAll('[data-el="' + CSS.escape(msg.id) + '"]');
      if(matches.length===1&&matches[0].getClientRects().length){if(editEnabled)markSelected(msg.id);matches[0].scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});}
    } else if (msg.type === 'os-preview-style' && msg.id && msg.patch) {
      const target = document.querySelector('[data-el="' + CSS.escape(msg.id) + '"]');
      if (target) {
        if (msg.patch.backgroundColor !== undefined) target.style.background = msg.patch.backgroundColor;
        if (msg.patch.contrastMode && ['auto','light','dark'].includes(msg.patch.contrastMode)) {
          target.dataset.osContrastMode=msg.patch.contrastMode;
          target.removeAttribute('data-os-explicit-color');target.style.color='';
        }
        if (msg.patch.color !== undefined) {
          target.style.color = msg.patch.color;
          target.removeAttribute('data-os-contrast-mode');target.setAttribute('data-os-explicit-color','');
          if (msg.id === 'header') {
            target.querySelectorAll('nav a').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if (msg.id === 'section-journeys') {
            target.querySelectorAll('.section-label, h2, .all').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if ((msg.id === 'section-about' || msg.id === 'section-contact')) {
            target.querySelectorAll('.section-label, h2, p').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if (msg.id === 'section-pricing') {
            target.querySelectorAll('.section-label, h2, .sub').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if (msg.id === 'section-testimonials') {
            target.querySelectorAll('.section-label, h2').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if (msg.id === 'section-faq') {
            target.querySelectorAll('.section-label, h2').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if (msg.id === 'section-hero') {
            target.querySelectorAll('.kicker, h1, .intro').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if (msg.id === 'body' || msg.id === 'main') {
            target.querySelectorAll('#journeys .section-label, #journeys h2, #journeys .all, #about .section-label, #about h2, #about p, #contact-details h2, #contact-details p, #pricing .section-label, #pricing h2, #pricing .sub, #testimonials .section-label, #testimonials h2, #faq .section-label, #faq h2').forEach(node => {
              const sec = node.closest('[data-section-id]');
              if (!sec || !sec.style.color) {
                if (!node.style.color) node.style.color = msg.patch.color;
              }
            });
          }
        }
        if ('fontFamily' in msg.patch) {
          if (msg.patch.fontFamily) {
            const rawFam = String(msg.patch.fontFamily).split(',')[0].replace(/^['"]+|['"]+$/g, '').trim();
            if (${!OWNER_LOCAL_ONLY} && rawFam && !document.querySelector('link[data-os-gfont="' + CSS.escape(rawFam.toLowerCase()) + '"]')) {
              const link = document.createElement('link');
              link.rel = 'stylesheet';
              const enc = encodeURIComponent(rawFam).replace(/%20/g, '+');
              link.href = 'https://fonts.googleapis.com/css2?family=' + enc + ':ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,600;1,700&display=swap';
              link.setAttribute('data-os-gfont', rawFam.toLowerCase());
              document.head.appendChild(link);
            }
            target.style.fontFamily = msg.patch.fontFamily;
          } else {
            target.style.fontFamily = '';
          }
        }
        if (msg.patch.fontSize !== undefined) target.style.fontSize = msg.patch.fontSize;
        if (msg.patch.fontWeight !== undefined) target.style.fontWeight = msg.patch.fontWeight;
        if ('fontStyle' in msg.patch) target.style.fontStyle = msg.patch.fontStyle || '';
        if ('textTransform' in msg.patch) target.style.textTransform = msg.patch.textTransform || '';
        if (msg.patch.letterSpacing !== undefined) target.style.letterSpacing = msg.patch.letterSpacing;
        if (msg.patch.lineHeight !== undefined) target.style.lineHeight = msg.patch.lineHeight;
        if (msg.patch.opacity !== undefined) target.style.opacity = msg.patch.opacity;
        if (msg.patch.filter !== undefined) target.style.filter = msg.patch.filter;
        if (msg.patch.aspectRatio !== undefined) target.style.aspectRatio = msg.patch.aspectRatio;
        if (msg.patch.objectFit !== undefined) target.style.objectFit = msg.patch.objectFit;
        if ('padding' in msg.patch) {
          target.style.padding = msg.patch.padding || '';
        }
        if ('margin' in msg.patch) {
          if (msg.patch.margin) {
            target.style.margin = msg.patch.margin;
            const nums = String(msg.patch.margin).match(/-?\\d+(?:\\.\\d+)?/g);
            target.toggleAttribute('data-inset', !!nums && nums.some(n => Number(n) !== 0));
          } else {
            target.style.margin = '';
            target.removeAttribute('data-inset');
          }
        }
        if ('minHeight' in msg.patch) {
          target.style.minHeight = msg.patch.minHeight || '';
        }
        if (msg.patch.borderRadius !== undefined) target.style.borderRadius = msg.patch.borderRadius;
        if (msg.patch.textAlign !== undefined) target.style.textAlign = msg.patch.textAlign;
        if (msg.patch.gridColumns !== undefined) target.style.setProperty('--os-grid-cols', msg.patch.gridColumns);
        if (msg.patch.width !== undefined){target.style.width=msg.patch.width;target.style.maxWidth='100%';target.style.flexShrink='0';target.setAttribute('data-os-sized','1');}
        if (msg.patch.height !== undefined){target.style.height=msg.patch.height;target.setAttribute('data-os-sized','1');}
        if (msg.patch.transform !== undefined)target.style.transform=msg.patch.transform;
        window.osRefreshContextContrast?.();
        schedulePos();
      }
    } else if (msg.type === 'os-preview-text' && msg.id && typeof msg.text === 'string') {
      const target = document.querySelector('[data-el="' + CSS.escape(msg.id) + '"]');
      if (target) {
        const hasIconChildren = target.querySelector('svg, .arrow, [aria-hidden="true"]');
        if (!hasIconChildren) {
          target.textContent = msg.text;
        } else {
          let updated = false;
          for (let i = 0; i < target.childNodes.length; i++) {
            const node = target.childNodes[i];
            if (node.nodeType === 3 && (node.nodeValue || '').trim().length > 0) {
              node.nodeValue = msg.id === 'brand' ? msg.text : (msg.text + ' ');
              updated = true;
              break;
            }
          }
          if (!updated) {
            const firstHidden = target.querySelector('.arrow, [aria-hidden="true"]');
            if (msg.id === 'brand') {
              target.appendChild(document.createTextNode(msg.text));
            } else if (firstHidden && firstHidden.parentNode === target) {
              target.insertBefore(document.createTextNode(msg.text + ' '), firstHidden);
            } else {
              target.appendChild(document.createTextNode(msg.text));
            }
          }
        }
        schedulePos();
      }
    }
  });

  if (editEnabled && selectedIds.length) markSelected(selectedIds);
})();
</script>`
}

function pixelWaveScript(_defaultAccent: string) {
  return `
<style>
  [data-os-pos-fix="1"]{position:relative!important}
  .os-sec-overlay{
    position:absolute;
    inset:0;
    pointer-events:none!important;
    overflow:hidden;
    border-radius:inherit;
    z-index:40;
    opacity:0;
    transition:opacity 220ms ease;
    contain:layout style paint;
  }
  .os-sec-overlay.is-active{opacity:1}
  .os-sec-overlay.is-commit{opacity:1;animation:os-ov-commit-fade 1100ms ease forwards}
  .os-sec-overlay::before{
    content:'';
    position:absolute;
    inset:0;
    background:rgba(14,14,16,0.16);
    pointer-events:none;
  }
  .os-sec-overlay-dots{
    position:absolute;
    inset:0;
    background-image:radial-gradient(rgba(255,255,255,0.52) 1.35px, transparent 1.35px);
    background-size:14px 14px;
    background-position:center;
    pointer-events:none;
    will-change:opacity,transform;
    animation:os-ov-dots-pulse 2.2s ease-in-out infinite;
  }
  .os-sec-overlay-sweep{
    position:absolute;
    inset:0;
    background:linear-gradient(108deg, transparent 18%, rgba(255,255,255,0.22) 46%, rgba(255,255,255,0.06) 56%, transparent 78%);
    background-size:240% 100%;
    pointer-events:none;
    will-change:background-position,opacity;
    animation:os-ov-sweep 2.1s linear infinite;
  }
  .os-sec-overlay.is-commit{
    opacity:1;
    transition:none;
    animation:os-ov-commit-fade 1050ms cubic-bezier(0.22,1,0.36,1) forwards;
  }
  .os-sec-overlay.is-commit::before{
    background:linear-gradient(100deg, rgba(16,16,18,0.48) 0%, rgba(255,255,255,0.08) 52%, rgba(16,16,18,0.04) 100%);
    clip-path:inset(0 0 0 0);
    animation:os-ov-curtain-reveal 780ms cubic-bezier(0.22,1,0.36,1) forwards;
  }
  .os-sec-overlay.is-commit .os-sec-overlay-dots{
    background-image:radial-gradient(rgba(255,255,255,0.88) 1.55px, transparent 1.7px);
    background-size:13px 13px;
    -webkit-mask-image:linear-gradient(105deg, transparent 0%, #000 32%, #000 68%, transparent 100%);
    mask-image:linear-gradient(105deg, transparent 0%, #000 32%, #000 68%, transparent 100%);
    -webkit-mask-size:260% 100%;
    mask-size:260% 100%;
    animation:os-ov-commit-dots 960ms cubic-bezier(0.22,1,0.36,1) forwards;
  }
  .os-sec-overlay.is-commit .os-sec-overlay-sweep{
    animation:os-ov-sweep 920ms cubic-bezier(0.22,1,0.36,1) forwards;
  }
  [data-os-revealing="1"]{
    animation:os-target-reveal 640ms cubic-bezier(0.22,1,0.36,1) both;
  }
  @keyframes os-ov-dots-pulse{
    0%,100%{opacity:0.35;transform:scale(1)}
    50%{opacity:0.88;transform:scale(1.015)}
  }
  @keyframes os-ov-sweep{
    0%{background-position:155% 0;opacity:0}
    18%{opacity:1}
    82%{opacity:0.9}
    100%{background-position:-65% 0;opacity:0}
  }
  @keyframes os-ov-curtain-reveal{
    0%{clip-path:inset(0 0 0 0);opacity:0.95}
    100%{clip-path:inset(0 0 0 100%);opacity:0}
  }
  @keyframes os-ov-commit-fade{
    0%{opacity:0}
    10%{opacity:1}
    78%{opacity:0.9}
    100%{opacity:0}
  }
  @keyframes os-ov-commit-dots{
    0%{
      opacity:0;
      transform:scale(0.99);
      -webkit-mask-position:160% 0;
      mask-position:160% 0;
    }
    20%{opacity:0.96}
    75%{opacity:0.75}
    100%{
      opacity:0;
      transform:scale(1.02);
      -webkit-mask-position:-60% 0;
      mask-position:-60% 0;
    }
  }
  @keyframes os-target-reveal{
    0%{opacity:0.42;filter:blur(2.5px)}
    45%{opacity:0.9;filter:blur(0.4px)}
    100%{opacity:1;filter:blur(0)}
  }
  @media(prefers-reduced-motion:reduce){
    .os-sec-overlay-dots,.os-sec-overlay-sweep,.os-sec-overlay.is-commit,.os-sec-overlay.is-commit::before,[data-os-revealing="1"]{animation:none!important}
  }
</style>
<script>
(function(){
  let lastWaveKey = -1;
  const activeMap = new Map();

  function filterTargets(rawIds){
    const ids = Array.isArray(rawIds)
      ? Array.from(new Set(rawIds.filter(id => typeof id === 'string' && /^[a-z0-9_-]+$/i.test(id) && id !== 'body' && id !== 'main')))
      : [];
    const els = [];
    const seen = new Set();
    ids.forEach(id => {
      const el = document.querySelector('[data-el="' + CSS.escape(id) + '"]');
      if (el && el !== document.body && !seen.has(el)) {
        seen.add(el);
        els.push(el);
      }
    });
    return els;
  }

  function removeOverlay(el){
    const rec = activeMap.get(el);
    if (!rec) return;
    if (rec.timer) window.clearTimeout(rec.timer);
    if (rec.revealTimer) window.clearTimeout(rec.revealTimer);
    if (rec.overlay && rec.overlay.parentNode) rec.overlay.parentNode.removeChild(rec.overlay);
    if (rec.posFixed && rec.host) {
      rec.host.removeAttribute('data-os-pos-fix');
    }
    if (rec.host) {
      rec.host.removeAttribute('data-os-revealing');
    }
    activeMap.delete(el);
  }

  function clearByMode(mode){
    Array.from(activeMap.entries()).forEach(([el, rec]) => {
      if (rec.mode === mode) {
        if (mode === 'skeleton') {
          rec.overlay.classList.remove('is-active');
          if (rec.timer) window.clearTimeout(rec.timer);
          rec.timer = window.setTimeout(() => removeOverlay(el), 240);
        } else {
          removeOverlay(el);
        }
      }
    });
  }

  function mountOverlay(el, mode){
    removeOverlay(el);
    const isVoid = el.tagName === 'IMG' || el.tagName === 'VIDEO' || el.tagName === 'INPUT';
    const host = isVoid ? (el.offsetParent || el.parentElement) : el;
    if (!host || host === document.documentElement || host === document.body) return;

    let posFixed = false;
    const cs = window.getComputedStyle(host);
    if (cs.position === 'static') {
      host.setAttribute('data-os-pos-fix', '1');
      posFixed = true;
    }

    const ov = document.createElement('div');
    ov.className = 'os-sec-overlay' + (mode === 'commit' ? ' is-commit' : '');
    ov.setAttribute('aria-hidden', 'true');
    ov.setAttribute('data-os-overlay', '1');

    if (isVoid) {
      const hr = host.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      ov.style.inset = 'auto';
      ov.style.left = Math.round(er.left - hr.left) + 'px';
      ov.style.top = Math.round(er.top - hr.top) + 'px';
      ov.style.width = Math.round(er.width) + 'px';
      ov.style.height = Math.round(er.height) + 'px';
      const ecs = window.getComputedStyle(el);
      ov.style.borderRadius = ecs.borderRadius || 'inherit';
    }

    const dots = document.createElement('div');
    dots.className = 'os-sec-overlay-dots';
    const sweep = document.createElement('div');
    sweep.className = 'os-sec-overlay-sweep';
    ov.appendChild(dots);
    ov.appendChild(sweep);
    host.appendChild(ov);

    let timer = 0;
    let revealTimer = 0;
    if (mode === 'skeleton') {
      requestAnimationFrame(() => ov.classList.add('is-active'));
    } else {
      host.setAttribute('data-os-revealing', '1');
      revealTimer = window.setTimeout(() => host.removeAttribute('data-os-revealing'), 680);
      timer = window.setTimeout(() => removeOverlay(el), 1120);
    }

    activeMap.set(el, { overlay: ov, host, posFixed, mode, timer, revealTimer });
  }

  window.addEventListener('message', e => {
    const msg = e.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'os-set-skeleton') {
      clearByMode('skeleton');
      const els = filterTargets(msg.ids);
      els.forEach(el => mountOverlay(el, 'skeleton'));
    } else if (msg.type === 'os-clear-skeleton') {
      clearByMode('skeleton');
    } else if (msg.type === 'os-play-wave') {
      if (typeof msg.key === 'number' && msg.key === lastWaveKey) return;
      if (typeof msg.key === 'number') lastWaveKey = msg.key;
      clearByMode('skeleton');
      const els = filterTargets(msg.ids);
      els.forEach(el => mountOverlay(el, 'commit'));
    }
  });
})();
</script>`
}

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

export function documentFor(
  rawSite: Site,
  images: string[],
  options?: {
    editMode?: boolean
    selectedId?: string | null
    selectedIds?: string[]
    exportMultiPage?: boolean
    /** Static DOM/CSS only, for the isolated nonce-authenticated geometry verifier. */
    scriptlessGeometry?: true
    abSpotlightIds?: string[]
    initialScrollY?: number
    localMotionPreview?: boolean
    localPeelPreview?: boolean
  },
) {
  const site = normalizeSite(rawSite)
  const autoHero=automaticPreviewHero(site)
  const heroMotif=site.sourceKind==='axiom.local-preview.v2'&&!site.mediaOverrides['hero-img']?(validPreviewArt(site.previewArt)?site.previewArt.motif:'plain'):null
  const contextual = autoHero || !options?.exportMultiPage || Object.values(site.styles).some(style => ['auto','light','dark'].includes(style?.contrastMode ?? ''))
  const styleAttr = (style?: ElementStyle, extra = '') => renderStyleAttr(style, extra, contextual)
  const pages = site.pages ?? defaultPages
  const activePage = getActivePage(site)
  const localPreview = site.sourceKind==='axiom.local-preview.v2'
  const generatedPreviewMark=localPreview&&(!site.previewComposition||site.previewGraph?.some(node=>node.id==='preview-mark'))
  const typography=resolveBrandTokens(site,'#000000')
  const artTypography={family:site.branding?.displayFont||site.branding?.displayFontName?'var(--brand-display-font)':undefined,weight:validBrandWeight(site.branding?.displayWeight)||site.branding?.displayFont||site.branding?.displayFontName?typography.displayWeight:undefined,scale:site.branding?.displayScale}
  const renderedBody=site.sourceKind==='axiom.local-preview.v2'&&(site.branding?.displayFont||site.branding?.bodyFontName)&&site.styles.body?.fontFamily==='Arial, sans-serif'?{...site.styles.body,fontFamily:undefined}:site.styles.body
  const visualArt=site.previewArt??(site.buildPhase==='awaiting-homepage-ab'&&site.buildPlan?derivePreviewArt(site.buildPlan.originalPrompt):undefined)
  const localMotion=localPreview&&options?.localMotionPreview===true&&!options.exportMultiPage
  const localPeel=localPreview&&options?.localPeelPreview===true&&!options.exportMultiPage
  // Unknown business facts stay empty in SiteState and remain exact chat questions.
  // Only neutral, intent-derived navigation copy is shown while they are unanswered.
  const previewHeading=(site.textOverrides['journeys-title']|| (visualArt?.graphic==='health'?'Healthcare':site.dojoIntent?.kind==='app'?'Workspace':site.dojoIntent?.requested.includes('services')?'Services':'Welcome'))
  const previewPlaceholders:Record<string,string>={brand:'Website','hero-title':previewHeading,'footer-brand':'Website'}
  const textFor = (id: string, fallback: string,pageId?:string) => {
    const value=pageTextOverride(site.textOverrides,pageId,id)??site.textOverrides[id] ?? (usesOwnerContent(site) ? id.startsWith('nav-page-')?fallback:id==='hero-title'?site.title:id==='hero-subtitle'?site.subtitle:'' : fallback)
    if(localPreview&&id==='journeys-label'&&value==='Add approved content')return 'Overview'
    return localPreview && !value ? previewStarterCopy(site,id)??previewPlaceholders[id]??'' : value
  }
  const txt=(id:string,fallback:string)=>textFor(id,fallback)
  const media = (id: string, fallbackSrc: string, alt: string, className = '') => {
    const ov = site.mediaOverrides[id]
    if (usesOwnerContent(site) && !ov?.src) return ''
    const src = ov?.src || fallbackSrc
    const cls = className ? ` class="${className}"` : ''
    if (ov?.kind === 'video') {
      const scrub=site.styles[id]?.animation?.scroll==='scroll-video'||(id==='hero-img'&&site.styles['section-hero']?.animation?.scroll==='scroll-video')
      const poster=ov.poster&&/^(?:data:image\/(?:png|jpeg|webp);base64,|https?:\/\/|\/)/i.test(ov.poster)?` poster="${escapeHtml(ov.poster)}"`:''
      return `<video data-el="${id}" src="${escapeHtml(src)}"${cls}${styleAttr(site.styles[id])}${poster} ${scrub?'muted playsinline preload="metadata"':'autoplay muted loop playsinline'} aria-label="${escapeHtml(alt)}"></video>`
    }
    return `<img data-el="${id}" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"${cls}${styleAttr(site.styles[id])}>`
  }

  const ctaTextColor = getReadableTextColor(site.accent)

  const linkAttrs = (elId: string, fallbackHref: string, fallbackPageId?: string): string => {
    const raw = (site.linkOverrides?.[elId] ?? '').trim()
    if (raw) {
      if (raw.startsWith('page:')) {
        const pid = raw.slice(5)
        const target = pages.find(p => p.id === pid)
        if (target) return `href="#page-${escapeHtml(target.slug)}" data-page-link="${escapeHtml(target.id)}"`
      }
      if (raw.startsWith('#page-')) {
        const slug = raw.slice(6)
        const target = pages.find(p => p.slug === slug)
        if (target) return `href="#page-${escapeHtml(target.slug)}" data-page-link="${escapeHtml(target.id)}"`
      }
      if (raw.startsWith('#')) {
        return `href="${escapeHtml(raw)}" data-anchor-link="${escapeHtml(raw.slice(1))}"`
      }
      if (/^(mailto:|tel:)/i.test(raw)) {
        return `href="${escapeHtml(raw)}" data-ext-link="1"`
      }
      const normalizedUrl = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
      return `href="${escapeHtml(normalizedUrl)}" target="_blank" rel="noopener noreferrer" data-ext-link="1"`
    }
    if (fallbackPageId) {
      const target = pages.find(p => p.id === fallbackPageId)
      if (target) return `href="#page-${escapeHtml(target.slug)}" data-page-link="${escapeHtml(target.id)}"`
    }
    if (fallbackHref.startsWith('#')) {
      return `href="${escapeHtml(fallbackHref)}" data-anchor-link="${escapeHtml(fallbackHref.slice(1))}"`
    }
    return `href="${escapeHtml(fallbackHref)}"`
  }

  const heroRowHtml: Record<HeroBlockId, () => string> = {
    kicker: () => `<p data-el="hero-kicker" data-hero-row="kicker" class="kicker"${styleAttr(inheritedPreviewHeroText(site,'hero-kicker'))}>${escapeHtml(txt('hero-kicker', 'The outdoors is calling'))}</p>`,
    title: () => `<h1 data-el="hero-title" data-hero-row="title"${styleAttr(site.styles['hero-title'])}>${escapeHtml(txt('hero-title', site.title))}</h1>`,
    subtitle: () => `<p data-el="hero-subtitle" data-hero-row="subtitle" class="intro"${styleAttr(inheritedPreviewHeroText(site,'hero-subtitle'))}>${escapeHtml(txt('hero-subtitle', site.subtitle))}</p>`,
    cta: () => `<a data-el="hero-cta" data-hero-row="cta" class="cta" ${linkAttrs('hero-cta', '#journeys')}${styleAttr(site.styles['hero-cta'])}>${escapeHtml(txt('hero-cta', 'Explore journeys'))} <span class="arrow" aria-hidden="true">↗</span></a>`,
  }

  const renderPageSections = (ordered: SectionId[],pageId:string) => {
    const txt=(id:string,fallback:string)=>{const value=textFor(id,fallback,pageId);return localPreview&&pageId==='services'&&id==='about-body'&&!pageTextOverride(site.textOverrides,pageId,id)?'Service details are pending. Add the approved offerings, scope and inquiry details before publication.':value}
    let sectionIndex = 0
    const blocks: Record<SectionId, () => string> = {
      hero: () => `<div data-el="section-hero" data-section-id="hero" class="hero" id="top"${styleAttr(site.styles['section-hero'])}${autoHero?' data-os-contrast-mode="auto"':''}${heroMotif?' data-os-generated-hero="'+heroMotif+'"':''}${site.previewLayout?.cinematic?' data-preview-cinematic="true"':''}>${media('hero-img', images[0], usesOwnerContent(site)?'Website cover image':'Mountain peaks reflected in a dark alpine lake', 'hero-media')}${usesOwnerContent(site)&&!site.mediaOverrides['hero-img']?.src?(site.previewLayout?.cinematic?renderPreviewArtwork(visualArt).replace('viewBox=','preserveAspectRatio="xMidYMid slice" viewBox='):renderPreviewArtwork(visualArt)) :''}${renderNeoTechnique(site,pageId)}<div data-el="hero-copy" class="hero-copy"${styleAttr(site.styles['hero-copy'])}>${site.heroOrder.map(id => heroRowHtml[id]()).join('')}</div></div>`,
      journeys: () => {
        sectionIndex += 1
        const num = String(sectionIndex).padStart(2, '0')
        const gridStyle = site.styles['journeys-grid']
        const draftGrid=localPreview&&!site.journeys.length
        const compactDraft=pageId==='home'&&pages.length>1
        const collectionPage=pages.find(p=>p.id!=='home'&&p.sections.includes('journeys'))
        const draftGridLink=compactDraft&&collectionPage?`<a class="all" data-el="journeys-all" ${linkAttrs('journeys-all','#trip-list',collectionPage.id)}>View full collection <span aria-hidden="true">↗</span></a>`:''

        const cardsHtml = site.journeys
          .map((trip, i) => {
            const cardId = `card-${trip.id}`
            const imgSrc = images[trip.imageIndex] ?? images[1]
            return `<details data-el="${cardId}" data-card-index="${i}"${styleAttr(site.styles[cardId])}${options?.editMode ? ' open' : ''}><summary>${media(`${cardId}-img`, imgSrc, trip.alt)}<span class="card-copy"><small data-el="${cardId}-place"${styleAttr(site.styles[`${cardId}-place`])}>${escapeHtml(txt(`${cardId}-place`, trip.place))}</small><strong data-el="${cardId}-name"${styleAttr(site.styles[`${cardId}-name`])}>${escapeHtml(txt(`${cardId}-name`, trip.name))}</strong><span data-el="${cardId}-details"${styleAttr(site.styles[`${cardId}-details`])}>${escapeHtml(txt(`${cardId}-details`, trip.details))}</span> <span aria-hidden="true">+</span></span></summary><p data-el="${cardId}-body" class="details"${styleAttr(site.styles[`${cardId}-body`])}>${escapeHtml(txt(`${cardId}-body`, trip.body))}</p></details>`
          })
          .join('')
        return `<section data-el="section-journeys" data-section-id="journeys" id="journeys"${styleAttr(site.styles['section-journeys'])}><div data-el="journeys-head" class="section-head"${styleAttr(site.styles['journeys-head'])}><div><div data-el="journeys-label" class="section-label"${styleAttr(site.styles['journeys-label'])}>${escapeHtml(txt('journeys-label', `${num} / THE JOURNEYS`))}</div><h2 data-el="journeys-title"${styleAttr(site.styles['journeys-title'])}>${escapeHtml(txt('journeys-title', 'Out of the ordinary.'))}</h2></div>${draftGrid?draftGridLink:`<a data-el="journeys-all" class="all" ${linkAttrs('journeys-all', '#trip-list')}${styleAttr(site.styles['journeys-all'])}>${escapeHtml(txt('journeys-all', 'All trips'))} <span aria-hidden="true">↗</span></a>`}</div><div data-el="journeys-grid" class="${draftGrid?'os-draft-collection-wrapper':'cards'}" id="trip-list"${styleAttr(gridStyle)}>${draftGrid?renderDraftCollection(site,compactDraft,pageId):cardsHtml}</div></section>`
      },
      about: () => {
        sectionIndex += 1
        const num = String(sectionIndex).padStart(2, '0')
        const aboutCopy=`<div data-el="about-label" class="section-label"${styleAttr(site.styles['about-label'])}>${escapeHtml(txt('about-label', `${num} / OUR STORY`))}</div><h2 data-el="about-title"${styleAttr(site.styles['about-title'])}>${escapeHtml(txt('about-title', 'Made for the long way home.'))}</h2><p data-el="about-body"${styleAttr(site.styles['about-body'])}>${escapeHtml(txt('about-body', 'Northline brings curious people together for small-group journeys led by local guides. Expect good company, wild landscapes, and time to take it all in.'))}</p>`
        const contactPage=pages.find(p=>p.id!=='home'&&p.sections.includes('contact'))
        const contactLink=contactPage?`<a class="all" ${linkAttrs('about-cta','#contact-details',contactPage.id)}>Contact <span aria-hidden="true">↗</span></a>`:ordered.includes('contact')?`<a class="all" ${linkAttrs('about-cta','#contact-details')}>Contact <span aria-hidden="true">↗</span></a>`:''
        return `<section data-el="section-about" data-section-id="about" id="about"${styleAttr(site.styles['section-about'])}>${localPreview?`<div class="os-draft-about-layout"><div>${aboutCopy}${contactLink}</div>${renderDraftAboutArtwork(site)}</div>`:aboutCopy}</section>`
      },
      contact: () => {
        const contactTitle=`<h2 data-el="contact-title"${styleAttr(site.styles['contact-title'])}>${escapeHtml(txt('contact-title','Contact'))}</h2>`
        const contactCopy=`<p data-el="contact-body"${styleAttr(site.styles['contact-body'],'overflow-wrap:anywhere;')}>${escapeHtml(txt('contact-body',''))}</p>`
        const galleryPage=pages.find(p=>p.id!=='home'&&p.sections.includes('journeys'))
        const backLink=`<a class="all" ${galleryPage?linkAttrs('contact-back','#journeys',galleryPage.id):linkAttrs('contact-back','#top',pages[0].id)}>${galleryPage?'Back to the collection':'Back to Home'} <span aria-hidden="true">↗</span></a>`
        return `<section data-el="section-contact" data-section-id="contact" id="contact-details"${styleAttr(site.styles['section-contact'])}>${localPreview?`<div class="os-draft-inquiry"><div><div class="section-label">Inquiries</div>${contactTitle}</div><div class="os-draft-inquiry-card">${contactCopy}${backLink}</div></div>`:`${contactTitle}${contactCopy}`}</section>`
      },
      pricing: () => {
        sectionIndex += 1
        const num = String(sectionIndex).padStart(2, '0')
        const plans = site.pricing ?? defaultPricing
        const plansHtml = plans
          .map(plan => {
            const planId = `plan-${plan.id}`
            const feats = plan.features.map(f => `<li><span class="dot" aria-hidden="true"></span>${escapeHtml(f)}</li>`).join('')
            return `<article data-el="${planId}" class="plan-card${plan.highlighted ? ' plan-featured' : ''}"${styleAttr(site.styles[planId])}>
              <div class="plan-top"><strong data-el="${planId}-name"${styleAttr(site.styles[`${planId}-name`])}>${escapeHtml(txt(`${planId}-name`, plan.name))}</strong>${plan.highlighted ? `<span class="plan-badge">Popular</span>` : ''}</div>
              <div class="plan-price"><span data-el="${planId}-price"${styleAttr(site.styles[`${planId}-price`])}>${escapeHtml(txt(`${planId}-price`, plan.price))}</span><small>${escapeHtml(plan.cadence)}</small></div>
              <p data-el="${planId}-desc" class="plan-desc"${styleAttr(site.styles[`${planId}-desc`])}>${escapeHtml(txt(`${planId}-desc`, plan.description))}</p>
              <ul class="plan-list">${feats}</ul>
              <a data-el="${planId}-cta" class="plan-cta" ${linkAttrs(`${planId}-cta`, '#contact')}${styleAttr(site.styles[`${planId}-cta`])}>${escapeHtml(txt(`${planId}-cta`, plan.cta))} <span aria-hidden="true">↗</span></a>
            </article>`
          })
          .join('')
        return `<section data-el="section-pricing" data-section-id="pricing" id="pricing"${styleAttr(site.styles['section-pricing'])}><div class="section-head"><div><div data-el="pricing-label" class="section-label"${styleAttr(site.styles['pricing-label'])}>${escapeHtml(txt('pricing-label', `${num} / PRICING`))}</div><h2 data-el="pricing-title"${styleAttr(site.styles['pricing-title'])}>${escapeHtml(txt('pricing-title', 'Clear rates, zero surprises.'))}</h2><p data-el="pricing-subtitle" class="sub"${styleAttr(site.styles['pricing-subtitle'])}>${escapeHtml(txt('pricing-subtitle', 'Every tier includes certified local guides, curated routes, and small-group pacing.'))}</p></div></div><div data-el="pricing-grid" class="plans"${styleAttr(site.styles['pricing-grid'])}>${plansHtml}</div></section>`
      },
      testimonials: () => {
        sectionIndex += 1
        const num = String(sectionIndex).padStart(2, '0')
        const items = site.testimonials ?? defaultTestimonials
        const html = items
          .map(item => {
            const tid = `testimonial-${item.id}`
            return `<blockquote data-el="${tid}" class="quote-card"${styleAttr(site.styles[tid])}><p data-el="${tid}-quote"${styleAttr(site.styles[`${tid}-quote`])}>“${escapeHtml(txt(`${tid}-quote`, item.quote))}”</p><footer><strong data-el="${tid}-author"${styleAttr(site.styles[`${tid}-author`])}>${escapeHtml(txt(`${tid}-author`, item.author))}</strong><span data-el="${tid}-role"${styleAttr(site.styles[`${tid}-role`])}>${escapeHtml(txt(`${tid}-role`, item.role))}</span></footer></blockquote>`
          })
          .join('')
        return `<section data-el="section-testimonials" data-section-id="testimonials" id="testimonials"${styleAttr(site.styles['section-testimonials'])}><div data-el="testimonials-label" class="section-label"${styleAttr(site.styles['testimonials-label'])}>${escapeHtml(txt('testimonials-label', `${num} / FIELD NOTES`))}</div><h2 data-el="testimonials-title"${styleAttr(site.styles['testimonials-title'])}>${escapeHtml(txt('testimonials-title', 'Stories from the trail.'))}</h2><div data-el="testimonials-grid" class="quotes"${styleAttr(site.styles['testimonials-grid'])}>${html}</div></section>`
      },
      faq: () => {
        sectionIndex += 1
        const num = String(sectionIndex).padStart(2, '0')
        const items = site.faq ?? defaultFaq
        const html = items
          .map((item, idx) => {
            const fid = `faq-item-${item.id}`
            return `<details data-el="${fid}" class="faq-item"${idx === 0 || options?.editMode ? ' open' : ''}${styleAttr(site.styles[fid])}><summary><span data-el="${fid}-q"${styleAttr(site.styles[`${fid}-q`])}>${escapeHtml(txt(`${fid}-q`, item.question))}</span><span aria-hidden="true">+</span></summary><p data-el="${fid}-a" class="details"${styleAttr(site.styles[`${fid}-a`])}>${escapeHtml(txt(`${fid}-a`, item.answer))}</p></details>`
          })
          .join('')
        return `<section data-el="section-faq" data-section-id="faq" id="faq"${styleAttr(site.styles['section-faq'])}><div data-el="faq-label" class="section-label"${styleAttr(site.styles['faq-label'])}>${escapeHtml(txt('faq-label', `${num} / FAQ`))}</div><h2 data-el="faq-title"${styleAttr(site.styles['faq-title'])}>${escapeHtml(txt('faq-title', 'Good to know before you go.'))}</h2><div data-el="faq-list" class="faq-list"${styleAttr(site.styles['faq-list'])}>${html}</div></section>`
      },
    }
    return ordered.map(id => blocks[id]()).join('\n  ')
  }

  const colorFor = (style?: ElementStyle) =>
    style?.contrastMode ? undefined : style?.color ?? (style?.backgroundColor ? getReadableTextColor(style.backgroundColor) : undefined)
  const bodyColor = colorFor(site.styles.body)
  const mainColor = colorFor(site.styles.main)
  const headerColor = colorFor(site.styles.header)
  const journeysColor = colorFor(site.styles['section-journeys']) ?? mainColor ?? bodyColor
  const contactColor = colorFor(site.styles['section-contact']) ?? mainColor ?? bodyColor
  const aboutColor = colorFor(site.styles['section-about']) ?? mainColor ?? bodyColor
  const pricingColor = colorFor(site.styles['section-pricing']) ?? mainColor ?? bodyColor
  const testimonialsColor = colorFor(site.styles['section-testimonials']) ?? mainColor ?? bodyColor
  const faqColor = colorFor(site.styles['section-faq']) ?? mainColor ?? bodyColor
  const heroColor = colorFor(site.styles['section-hero'])

  const cascadeRules = [
    headerColor ? `header nav a{color:${headerColor}}` : '',
    journeysColor ? `[data-section-id=journeys] .section-label,[data-section-id=journeys] h2,[data-section-id=journeys] .all{color:${journeysColor}}` : '',
    aboutColor ? `[data-section-id=about] .section-label,[data-section-id=about] h2,[data-section-id=about] p{color:${aboutColor}}` : '',
    contactColor ? `[data-section-id=contact] h2,[data-section-id=contact] p{color:${contactColor}}` : '',
    pricingColor ? `#pricing .section-label,#pricing h2,#pricing .sub{color:${pricingColor}}` : '',
    testimonialsColor ? `#testimonials .section-label,#testimonials h2{color:${testimonialsColor}}` : '',
    faqColor ? `#faq .section-label,#faq h2{color:${faqColor}}` : '',
    heroColor ? `.hero .kicker,.hero h1,.hero .intro{color:${heroColor}}` : '',
  ].filter(Boolean).join('')

  const hasAnimations = Object.values(site.styles).some(s => {
    const a = s?.animation
    return Boolean(a && ((a.scroll && a.scroll !== 'none') || (a.hover && a.hover !== 'none') || (a.shader && a.shader !== 'none')))
  })
  const includeMotion = Boolean(options?.editMode || hasAnimations)

  const logoFontImport =
    site.logo && site.logo.kind === 'custom' && site.logo.font !== 'manrope'
      ? `@import url('https://fonts.googleapis.com/css2?family=${getLogoFont(site.logo.font).googleParam}&display=swap');`
      : ''
  const elementFontImports = Array.from(
    new Set(
      Object.values(site.styles)
        .map(st => getElementFontImportRule(st?.fontFamily, st?.fontSource))
        .filter(Boolean),
    ),
  ).join('\n  ')
  const headerBrandInner = site.logo
    ? renderSiteLogoHtml(site.logo, 'header')
    : usesOwnerContent(site) || site.branding?.wordmarkOnly ? localPreview?(generatedPreviewMark?renderLocalPreviewMark(site):'')+escapeHtml(txt('brand','')):escapeHtml(site.textOverrides.brand??'') : `<svg width="25" height="21" viewBox="0 0 30 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m1 21 10-16 6 9 4-6 8 13H1Zm6-9 4 2 3-3"/></svg>${escapeHtml(txt('brand', 'NORTHLINE'))}`
  const footerBrandInner = site.logo
    ? renderSiteLogoHtml(site.logo, 'footer')
    : localPreview?(generatedPreviewMark?renderLocalPreviewMark(site):'')+escapeHtml(txt('footer-brand','')):escapeHtml(txt('footer-brand', 'NORTHLINE'))

  const navLinksHtml = pages
    .map(p => {
      const isActive = p.id === activePage.id
      return `<a data-el="nav-page-${escapeHtml(p.id)}" ${linkAttrs(`nav-page-${p.id}`, `#page-${p.slug}`, p.id)} class="${isActive ? 'active-nav' : ''}"${isActive ? ' aria-current="page"' : ''}${styleAttr(site.styles[`nav-page-${p.id}`])}>${escapeHtml(txt(`nav-page-${p.id}`, p.name))}</a>`
    })
    .join('')

  const siteModules = site.modules ?? []
  const moduleById = new Map(siteModules.map(m => [m.id, m]))
  const renderSinglePage = (p: SitePage) => {
    if (p.moduleId && moduleById.has(p.moduleId)) {
      return renderModulePageHtml(moduleById.get(p.moduleId)!, site, images, styleAttr)
    }
    const rendered=renderPageSections(p.sections,p.id)+(site.generatedComponents??[]).filter(c=>validComponentPlacement(c)&&c.pageId===p.id).map(c=>renderComponentPlacement(c,(id,v)=>site.textOverrides[id]??v,id=>styleAttr(site.styles[id]))).join('')
    return options?.exportMultiPage&&Boolean(site.previewComposition)&&p.id!=='home'
      ?rendered.replace(/\sid="(top|journeys|trip-list|about|contact-details|pricing|testimonials|faq)"/g,(_full,id:string)=>` id="${id}--${escapeHtml(p.slug)}" data-export-anchor="${id}"`)
      :rendered
  }

  const mainContentHtml = options?.exportMultiPage
    ? pages
        .map(p => `<div data-export-page="${escapeHtml(p.id)}" data-export-slug="${escapeHtml(p.slug)}" style="display:${p.id === activePage.id ? 'block' : 'none'}">${renderSinglePage(p)}</div>`)
        .join('\n  ')
    : renderSinglePage(activePage)
  const hasModules = siteModules.length > 0

  const navScript = options?.exportMultiPage
    ? `<script>(function(){const pages=Array.from(document.querySelectorAll('[data-export-page]'));const links=Array.from(document.querySelectorAll('[data-page-link]'));let active=pages.find(p=>p.style.display!=='none')||pages[0];function anchor(id){const scope=active||document;return Array.from(scope.querySelectorAll('[id],[data-export-anchor]')).find(el=>el.id===id||el.dataset.exportAnchor===id)||Array.from(document.querySelectorAll('header[id],footer[id]')).find(el=>el.id===id);}function scroll(id){if(id==='top'){window.scrollTo(0,0);return true;}const target=anchor(id);if(!target)return false;target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return true;}function show(id,section){active=pages.find(p=>p.dataset.exportPage===id)||active;pages.forEach(p=>p.style.display=p===active?'block':'none');links.forEach(a=>{const selected=a.dataset.pageLink===active?.dataset.exportPage;a.classList.toggle('active-nav',selected);if(a.closest('nav')){if(selected)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}});if(!section||!scroll(section))window.scrollTo(0,0);}function readHash(){const hash=location.hash.slice(1);if(hash.startsWith('page-')){const slug=hash.slice(5);const hit=pages.find(p=>p.dataset.exportSlug===slug);if(hit){show(hit.dataset.exportPage);return;}}if(hash)scroll(hash);}document.addEventListener('click',e=>{const pl=e.target&&e.target.closest?e.target.closest('[data-page-link]'):null;if(pl){e.preventDefault();show(pl.dataset.pageLink);const href=pl.getAttribute('href');if(href&&location.hash!==href)history.pushState(null,'',href);return;}const al=e.target&&e.target.closest?e.target.closest('[data-anchor-link],a[href^="#"]'):null;if(al){const href=al.getAttribute('href')||'';if(!href.startsWith('#')||href.startsWith('#page-'))return;const id=href.slice(1);if(scroll(id))e.preventDefault();}});window.addEventListener('hashchange',readHash);window.addEventListener('popstate',function(){if(!location.hash){show(pages[0]?.dataset.exportPage);return;}readHash();});readHash();})();</script>`
    : `<script>(function(){document.addEventListener('click',function(e){if(document.body.dataset.osEditing==='true')return;var raw=e.target;var node=raw&&raw.nodeType===1?raw:(raw&&raw.parentElement?raw.parentElement:null);if(!node||!node.closest)return;var pl=node.closest('[data-page-link]');if(pl){e.preventDefault();var pid=pl.getAttribute('data-page-link');if(pid)parent.postMessage({type:'os-navigate-page',pageId:pid},'*');return;}var a=node.closest('a[href]');if(!a)return;var href=a.getAttribute('href')||'';var lower=href.toLowerCase();if(${OWNER_LOCAL_ONLY}&&!href.startsWith('#')){e.preventDefault();return;}if(a.hasAttribute('data-ext-link')||lower.indexOf('http://')===0||lower.indexOf('https://')===0||lower.indexOf('mailto:')===0||lower.indexOf('tel:')===0){return;}if(href.startsWith('#page-')){e.preventDefault();parent.postMessage({type:'os-navigate-page-slug',slug:href.slice(6)},'*');return;}if(href.startsWith('#')){var id=href.slice(1);if(id==='top'){e.preventDefault();window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return;}var target=document.getElementById(id);if(target){e.preventDefault();target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return;}e.preventDefault();parent.postMessage({type:'os-navigate-section',sectionId:id},'*');}},true);document.addEventListener('contextmenu',function(e){if(document.body.dataset.osEditing==='true')return;var raw=e.target;var node=raw&&raw.nodeType===1?raw:(raw&&raw.parentElement?raw.parentElement:null);var el=node&&node.closest?node.closest('[data-el]'):null;if(!el)return;var id=el.getAttribute('data-el');if(!id)return;e.preventDefault();parent.postMessage({type:'os-context-menu-browse',id:id,tag:(el.tagName||'div').toLowerCase(),label:el.getAttribute('data-label')||id,kind:(el.tagName==='IMG'||el.tagName==='VIDEO')?'media':(/^(H1|H2|H3|H4|P|A|BUTTON|SPAN|SMALL|STRONG|BLOCKQUOTE|SUMMARY)$/.test(el.tagName)?'text':'container'),text:(el.innerText||'').trim().slice(0,220),src:(el.getAttribute&&el.getAttribute('src'))||'',mediaKind:el.tagName==='VIDEO'?'video':(el.tagName==='IMG'?'image':undefined),clientX:e.clientX,clientY:e.clientY},'*');});})();</script>`

  // One canonical nav: the mobile control reveals the same links used on desktop.
  const mobileNavScript = '<script>(function(){const button=document.getElementById("os-mobile-nav-toggle");const menu=document.getElementById("os-site-nav");if(!button||!menu)return;const small=matchMedia("(max-width:920px)");function setOpen(open){button.setAttribute("aria-expanded",String(open));menu.dataset.mobileOpen=String(open);}function close(focus){if(button.getAttribute("aria-expanded")!=="true")return;setOpen(false);if(focus)button.focus();}button.addEventListener("click",function(e){e.stopPropagation();setOpen(button.getAttribute("aria-expanded")!=="true");});button.addEventListener("pointerdown",e=>e.stopPropagation());menu.addEventListener("click",function(e){if(small.matches&&e.target.closest("a"))close(true);});document.addEventListener("keydown",function(e){if(e.key==="Escape"&&button.getAttribute("aria-expanded")==="true"){e.preventDefault();e.stopPropagation();close(true);}},true);document.addEventListener("pointerdown",function(e){if(!menu.contains(e.target)&&!button.contains(e.target))close(false);});small.addEventListener("change",function(){close(false);});})();</script>'

  const safeSpotlightIds = (options?.abSpotlightIds ?? []).filter(id => /^[a-z0-9_-]+$/i.test(id))
  const isWholePageSpot = safeSpotlightIds.includes('body') || safeSpotlightIds.includes('main')
  const hasSpotlight = safeSpotlightIds.length > 0 && !isWholePageSpot && !options?.exportMultiPage
  const spotlightCss = ''
  const restoreScrollY =
    typeof options?.initialScrollY === 'number' && options.initialScrollY > 0 && !options?.exportMultiPage
      ? Math.round(options.initialScrollY)
      : 0
  const scrollRestoreScript = restoreScrollY
    ? `<script>(function(){var y=${restoreScrollY};try{window.scrollTo(0,y);}catch(_){}})();</script>`
    : ''
  const spotlightScript = ''
  const baseTransitionCss = options?.exportMultiPage
    ? ''
    : `@media(prefers-reduced-motion:reduce){body.os-ab-focus::after{animation:none!important}}`

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(txt('brand', 'Northline'))} — ${escapeHtml(activePage.name)}</title><style>
  ${usesOwnerContent(site) ? '' : "@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');"}
  ${logoFontImport}
  ${elementFontImports}
  *{box-sizing:border-box}
  html{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}
  body{margin:0;color:#1d221c;background:#f3f3eb;font:${BRAND_LAYOUT.bodySize}/${BRAND_LAYOUT.bodyLineHeight} Manrope,Arial,sans-serif;overflow-x:hidden}
  a{color:inherit;text-decoration:none}
  a:focus-visible,summary:focus-visible,button:focus-visible{outline:2px solid currentColor;outline-offset:3px}
  h1,h2,h3,p,blockquote{margin:0}
  svg{vertical-align:middle;flex-shrink:0}
  span[data-os-sized],strong[data-os-sized],em[data-os-sized]{display:inline-block}
  header{position:relative;z-index:50;min-height:${BRAND_LAYOUT.headerHeight};background:#111512;color:#f6f7f2;padding:0 ${BRAND_LAYOUT.pageGutter};border-bottom:1px solid rgba(255,255,255,.08)}
  .header-inner{max-width:${BRAND_LAYOUT.contentMax};margin:0 auto;min-height:${BRAND_LAYOUT.headerHeight};display:flex;align-items:center;justify-content:space-between;gap:24px}
  header a,nav a{min-height:40px;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap}
  .brand{font-size:15px;font-weight:800;letter-spacing:.12em;gap:10px;flex-shrink:0}
  nav{display:flex;align-items:center;gap:clamp(16px,2.6vw,32px);font-size:14px;font-weight:500;color:rgba(246,247,242,.72)}
  nav a{transition:color 180ms ease}
  nav a:hover{color:#fff}
  nav a.active-nav{color:#fff;font-weight:600;text-decoration:underline;text-underline-offset:8px;text-decoration-thickness:1.5px}
  .header-cta{border:1px solid color-mix(in srgb,currentColor 28%,transparent);border-radius:8px;padding:${BRAND_LAYOUT.headerCtaPadding};height:${BRAND_LAYOUT.headerCtaHeight};font-size:13px;font-weight:700;flex-shrink:0;transition:background-color 180ms ease,color 180ms ease,border-color 180ms ease,transform 180ms ease}
  .mobile-nav-toggle{display:none;border:1px solid color-mix(in srgb,currentColor 28%,transparent);background:transparent;color:inherit;border-radius:8px;min-width:44px;min-height:44px;align-items:center;justify-content:center;flex-shrink:0;cursor:pointer}
  .header-cta:hover{background:color-mix(in srgb,currentColor 10%,transparent);border-color:color-mix(in srgb,currentColor 55%,transparent)}
  .hero{min-height:${site.compact ? 'clamp(340px,46vh,460px)' : 'clamp(440px,64vh,620px)'};position:relative;isolation:isolate;display:flex;align-items:flex-end;color:#fff;padding:clamp(48px,7vw,88px) ${BRAND_LAYOUT.pageGutter};background:#16201c}
  .hero-media,.hero:after{z-index:-1;position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 55%}
  .hero:after{content:"";pointer-events:none;background:linear-gradient(90deg,rgba(8,14,11,.84),rgba(8,14,11,.46) 55%,rgba(8,14,11,.14)),linear-gradient(0deg,rgba(8,14,11,.62),transparent 62%)}
  ${usesOwnerContent(site) && !site.mediaOverrides['hero-img'] ? '.hero:after{display:none}.hero{align-items:center}.hero-copy h1{max-width:24ch}.footer-inner{flex-wrap:wrap}.footer-inner [data-el=footer-tagline]{overflow-wrap:anywhere}.header-inner>.brand{white-space:normal;overflow-wrap:anywhere}' : ''}
  ${localPreview ? '.os-preview-slot{min-height:180px;display:grid;place-items:center;text-align:center;padding:16px;border:1px dashed currentColor;border-radius:10px;opacity:.66}.hero-copy,.header-inner{min-width:0}.header-inner .brand{letter-spacing:0;flex-shrink:1}.section-label{color:inherit}.all{color:inherit}' : ''}
  .hero-copy{position:relative;z-index:1;width:100%;max-width:${BRAND_LAYOUT.contentMax};margin:0 auto;display:flex;flex-direction:column;align-items:flex-start}
  .kicker{text-transform:uppercase;font-size:11.5px;font-weight:700;letter-spacing:.14em;color:${site.accent};display:inline-flex;align-items:center;gap:10px}
  .kicker:before{content:"";width:20px;height:1px;background:currentColor;opacity:.85}
  h1{font-size:${BRAND_LAYOUT.h1Base};line-height:1.04;letter-spacing:-.035em;font-weight:800;max-width:16ch;margin:16px 0 18px;white-space:pre-line;overflow-wrap:anywhere;text-wrap:balance}
  .intro{max-width:48ch;color:rgba(245,247,241,.9);line-height:1.65;font-size:clamp(15px,1.25vw,17px)}
  .cta{min-height:${BRAND_LAYOUT.ctaMinHeight};display:inline-flex;align-items:center;gap:14px;margin-top:26px;padding:${BRAND_LAYOUT.ctaPadding};background:${site.accent};color:${ctaTextColor};border-radius:8px;font-size:14px;font-weight:700;transition:transform 180ms cubic-bezier(.16,1,.3,1),filter 180ms ease}
  .cta:hover{transform:translateY(-1px);filter:brightness(1.04)}
  .arrow{font-size:16px;line-height:1}
  main > section,main > [data-export-page] > section{padding:${BRAND_LAYOUT.sectionPadding} ${BRAND_LAYOUT.pageGutter};border-radius:0}
  main > section:not([data-inset]),main > .hero:not([data-inset]),header:not([data-inset]),footer:not([data-inset]){border-radius:0!important}
  main > section > *,main > [data-export-page] > section > *{max-width:${BRAND_LAYOUT.contentMax};margin-left:auto;margin-right:auto}
  .section-label{font-size:11.5px;font-weight:700;letter-spacing:.13em;text-transform:uppercase;color:color-mix(in srgb,currentColor 62%,transparent);margin-bottom:10px}
  .section-head{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;margin-bottom:clamp(24px,3.2vw,36px);flex-wrap:wrap}
  h2{font-size:${BRAND_LAYOUT.h2Base};letter-spacing:-.025em;line-height:1.12;font-weight:700;text-wrap:balance}
  .sub{color:color-mix(in srgb,currentColor 72%,transparent);margin-top:12px;max-width:58ch;line-height:1.65;font-size:15.5px}
  section p{line-height:1.68;margin-top:14px;max-width:60ch;font-size:15.5px;color:color-mix(in srgb,currentColor 80%,transparent)}
  .about-inner{max-width:740px}
  .about-inner h2{font-size:clamp(30px,4vw,48px);line-height:1.1}
  .about-inner p{font-size:clamp(16px,1.35vw,18px);line-height:1.72;margin-top:18px;max-width:60ch}
  section[style*="text-align:center"],section[style*="text-align: center"],
  main[style*="text-align:center"],main[style*="text-align: center"],
  body[style*="text-align:center"],body[style*="text-align: center"],
  div[style*="text-align:center"],div[style*="text-align: center"],
  .hero[style*="text-align:center"],.hero[style*="text-align: center"],
  .hero-copy[style*="text-align:center"],.hero-copy[style*="text-align: center"]{text-align:center}
  section[style*="text-align:center"] .hero-copy,section[style*="text-align: center"] .hero-copy,
  main[style*="text-align:center"] .hero-copy,main[style*="text-align: center"] .hero-copy,
  body[style*="text-align:center"] .hero-copy,body[style*="text-align: center"] .hero-copy,
  .hero[style*="text-align:center"] .hero-copy,.hero[style*="text-align: center"] .hero-copy,
  .hero-copy[style*="text-align:center"],.hero-copy[style*="text-align: center"]{align-items:center!important;text-align:center!important}
  section[style*="text-align:center"] .kicker,section[style*="text-align: center"] .kicker,
  main[style*="text-align:center"] .kicker,main[style*="text-align: center"] .kicker,
  body[style*="text-align:center"] .kicker,body[style*="text-align: center"] .kicker,
  div[style*="text-align:center"] .kicker,div[style*="text-align: center"] .kicker,
  .hero[style*="text-align:center"] .kicker,.hero[style*="text-align: center"] .kicker{justify-content:center;margin-left:auto;margin-right:auto}
  section[style*="text-align:center"] h1,section[style*="text-align: center"] h1,
  section[style*="text-align:center"] h2,section[style*="text-align: center"] h2,
  section[style*="text-align:center"] h3,section[style*="text-align: center"] h3,
  section[style*="text-align:center"] p,section[style*="text-align: center"] p,
  section[style*="text-align:center"] .intro,section[style*="text-align: center"] .intro,
  section[style*="text-align:center"] .sub,section[style*="text-align: center"] .sub,
  section[style*="text-align:center"] .about-inner,section[style*="text-align: center"] .about-inner,
  section[style*="text-align:center"] .cta,section[style*="text-align: center"] .cta,
  section[style*="text-align:center"] .all,section[style*="text-align: center"] .all,
  div[style*="text-align:center"] > h1,div[style*="text-align: center"] > h1,
  div[style*="text-align:center"] > h2,div[style*="text-align: center"] > h2,
  div[style*="text-align:center"] > h3,div[style*="text-align: center"] > h3,
  div[style*="text-align:center"] > p,div[style*="text-align: center"] > p,
  div[style*="text-align:center"] > .intro,div[style*="text-align: center"] > .intro,
  div[style*="text-align:center"] > .sub,div[style*="text-align: center"] > .sub,
  div[style*="text-align:center"] > .cta,div[style*="text-align: center"] > .cta,
  div[style*="text-align:center"] > .all,div[style*="text-align: center"] > .all,
  main[style*="text-align:center"] h1,main[style*="text-align: center"] h1,
  main[style*="text-align:center"] h2,main[style*="text-align: center"] h2,
  main[style*="text-align:center"] p,main[style*="text-align: center"] p,
  main[style*="text-align:center"] .intro,main[style*="text-align: center"] .intro,
  main[style*="text-align:center"] .sub,main[style*="text-align: center"] .sub,
  main[style*="text-align:center"] .cta,main[style*="text-align: center"] .cta,
  body[style*="text-align:center"] h1,body[style*="text-align: center"] h1,
  body[style*="text-align:center"] h2,body[style*="text-align: center"] h2,
  body[style*="text-align:center"] p,body[style*="text-align: center"] p,
  body[style*="text-align:center"] .intro,body[style*="text-align: center"] .intro,
  body[style*="text-align:center"] .sub,body[style*="text-align: center"] .sub,
  body[style*="text-align:center"] .cta,body[style*="text-align: center"] .cta{margin-left:auto;margin-right:auto}
  section[style*="text-align:center"] .section-head,section[style*="text-align: center"] .section-head,
  main[style*="text-align:center"] .section-head,main[style*="text-align: center"] .section-head,
  body[style*="text-align:center"] .section-head,body[style*="text-align: center"] .section-head{flex-direction:column;align-items:center;justify-content:center;text-align:center}
  section[style*="text-align:center"] .card-copy,section[style*="text-align: center"] .card-copy,
  div[style*="text-align:center"] .card-copy,div[style*="text-align: center"] .card-copy{align-items:center;text-align:center}
  section[style*="text-align:center"] .card-meta,section[style*="text-align: center"] .card-meta,
  div[style*="text-align:center"] .card-meta,div[style*="text-align: center"] .card-meta{justify-content:center}
  section[style*="text-align:center"] .plan-card,section[style*="text-align: center"] .plan-card,
  div[style*="text-align:center"] .plan-card,div[style*="text-align: center"] .plan-card{align-items:center;text-align:center}
  section[style*="text-align:center"] .plan-top,section[style*="text-align: center"] .plan-top,
  section[style*="text-align:center"] .plan-price,section[style*="text-align: center"] .plan-price,
  section[style*="text-align:center"] .plan-list li,section[style*="text-align: center"] .plan-list li,
  div[style*="text-align:center"] .plan-top,div[style*="text-align: center"] .plan-top,
  div[style*="text-align:center"] .plan-price,div[style*="text-align: center"] .plan-price,
  div[style*="text-align:center"] .plan-list li,div[style*="text-align: center"] .plan-list li{justify-content:center}
  section[style*="text-align:center"] .plan-cta,section[style*="text-align: center"] .plan-cta,
  div[style*="text-align:center"] .plan-cta,div[style*="text-align: center"] .plan-cta{align-self:center}
  section[style*="text-align:center"] .quote-card,section[style*="text-align: center"] .quote-card,
  section[style*="text-align:center"] .quote-card footer,section[style*="text-align: center"] .quote-card footer,
  div[style*="text-align:center"] .quote-card,div[style*="text-align: center"] .quote-card,
  div[style*="text-align:center"] .quote-card footer,div[style*="text-align: center"] .quote-card footer{align-items:center;text-align:center}
  header[style*="text-align:center"] .header-inner,header[style*="text-align: center"] .header-inner,
  footer[style*="text-align:center"] .footer-inner,footer[style*="text-align: center"] .footer-inner{flex-direction:column;justify-content:center;text-align:center;padding:12px 0}
  .all{display:inline-flex;align-items:center;gap:8px;min-height:40px;font-size:14px;font-weight:700;white-space:nowrap;border-bottom:1px solid color-mix(in srgb,currentColor 28%,transparent);transition:border-color 180ms ease}
  .all:hover{border-color:currentColor}
  .cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:${BRAND_LAYOUT.cardGap};align-items:stretch}
  .cards details{min-width:0;display:flex;flex-direction:column;border-radius:12px;overflow:hidden;background:color-mix(in srgb,currentColor 5%,transparent);border:1px solid color-mix(in srgb,currentColor 11%,transparent);transition:border-color 180ms ease,transform 200ms cubic-bezier(.16,1,.3,1)}
  .cards details:hover{border-color:color-mix(in srgb,currentColor 24%,transparent);transform:translateY(-2px)}
  details img,details video{width:100%;aspect-ratio:1.55;object-fit:cover;display:block;background:#2b3a32;color:#fff}
  summary{cursor:pointer;list-style:none}
  summary::-webkit-details-marker{display:none}
  .card-copy{padding:18px;display:flex;flex-direction:column;gap:5px}
  .card-copy small{font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:color-mix(in srgb,currentColor 60%,transparent)}
  .card-copy strong{display:block;font-size:18px;font-weight:700;letter-spacing:-.015em;line-height:1.25}
  .card-meta{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:6px;font-size:13px;color:color-mix(in srgb,currentColor 72%,transparent);font-variant-numeric:tabular-nums}
  .toggle-icon{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;flex-shrink:0;font-size:19px;font-weight:400;line-height:1;color:color-mix(in srgb,currentColor 72%,transparent);transition:transform 200ms cubic-bezier(.16,1,.3,1),color 180ms ease}
  details[open] > summary .toggle-icon{transform:rotate(45deg);color:currentColor}
  .details{padding:0 18px 20px;margin-top:0;line-height:1.65;font-size:14px;color:color-mix(in srgb,currentColor 78%,transparent);max-width:none}
  .plans{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:${BRAND_LAYOUT.cardGap};align-items:stretch}
  .plan-card{display:flex;flex-direction:column;gap:14px;border-radius:14px;padding:28px;background:color-mix(in srgb,currentColor 5%,transparent);border:1px solid color-mix(in srgb,currentColor 11%,transparent)}
  .plan-card.plan-featured{background:#121713;color:#f5f7f0;border-color:#121713}
  .plan-top{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
  .plan-top strong{font-size:16px;font-weight:700;letter-spacing:-.01em}
  .plan-badge{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${site.accent}}
  .plan-price{display:flex;align-items:baseline;gap:8px;font-variant-numeric:tabular-nums;padding-top:4px}
  .plan-price span{font-size:38px;font-weight:800;letter-spacing:-.03em;line-height:1}
  .plan-price small{font-size:13px;color:color-mix(in srgb,currentColor 62%,transparent)}
  .plan-desc{font-size:14px;line-height:1.6;color:color-mix(in srgb,currentColor 74%,transparent);margin-top:0}
  .plan-list{list-style:none;padding:14px 0 0;margin:2px 0 8px;border-top:1px solid color-mix(in srgb,currentColor 11%,transparent);display:flex;flex-direction:column;gap:10px;font-size:13.5px}
  .plan-list li{display:flex;align-items:center;gap:10px;color:color-mix(in srgb,currentColor 85%,transparent)}
  .plan-list .dot{width:5px;height:5px;border-radius:50%;background:currentColor;opacity:.45;flex-shrink:0}
  .plan-cta{margin-top:auto;min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:8px;font-size:14px;font-weight:700;background:#121713;color:#f5f7f0;padding:0 18px;transition:transform 180ms ease,filter 180ms ease}
  .plan-cta:hover{transform:translateY(-1px);filter:brightness(1.06)}
  .plan-featured .plan-cta{background:${site.accent};color:${ctaTextColor}}
  .quotes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:${BRAND_LAYOUT.cardGap};align-items:stretch}
  .quote-card{display:flex;flex-direction:column;justify-content:space-between;gap:24px;border-radius:14px;padding:28px;background:color-mix(in srgb,currentColor 5%,transparent);border:1px solid color-mix(in srgb,currentColor 11%,transparent)}
  .quote-card p{font-size:15px;line-height:1.68;margin-top:0;color:color-mix(in srgb,currentColor 88%,transparent)}
  .quote-card footer{background:transparent;border-top:1px solid color-mix(in srgb,currentColor 11%,transparent);padding:14px 0 0;color:color-mix(in srgb,currentColor 68%,transparent);display:flex;flex-direction:column;align-items:flex-start;gap:2px;font-size:12.5px}
  .quote-card footer strong{color:currentColor;font-size:13.5px;font-weight:700}
  .faq-layout{display:grid;grid-template-columns:minmax(0,0.85fr) minmax(0,1.15fr);gap:clamp(28px,5vw,72px);align-items:start}
  .faq-head{position:sticky;top:24px}
  .faq-list{display:flex;flex-direction:column;width:100%;border-top:1px solid color-mix(in srgb,currentColor 15%,transparent)}
  .faq-item{background:transparent;border-radius:0;border-bottom:1px solid color-mix(in srgb,currentColor 15%,transparent)}
  .faq-item summary{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:20px 0;font-weight:600;font-size:16px;line-height:1.4;transition:color 180ms ease}
  .faq-item summary:hover .toggle-icon{color:currentColor}
  .faq-item .details{padding:0 0 22px;margin-top:0;font-size:14.5px;line-height:1.68;color:color-mix(in srgb,currentColor 72%,transparent);max-width:62ch}
  section[style*="text-align:center"] .faq-layout,section[style*="text-align: center"] .faq-layout{grid-template-columns:1fr;max-width:780px}
  section[style*="text-align:center"] .faq-head,section[style*="text-align: center"] .faq-head{position:static;text-align:center}
  section[style*="text-align:center"] .faq-item summary,section[style*="text-align: center"] .faq-item summary{justify-content:center;text-align:center}
  section[style*="text-align:center"] .faq-item .details,section[style*="text-align: center"] .faq-item .details{text-align:center;margin-left:auto;margin-right:auto}
  footer{padding:32px ${BRAND_LAYOUT.pageGutter};background:#111512;color:rgba(246,247,242,.82);border-top:1px solid rgba(255,255,255,.08)}
  .footer-inner{max-width:${BRAND_LAYOUT.contentMax};margin:0 auto;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;font-size:14px}
  .footer-inner strong{color:#fff;font-weight:800;letter-spacing:.1em;font-size:13px}
  footer a{display:inline-flex;align-items:center;min-height:40px;color:#fff;font-weight:600;border-bottom:1px solid rgba(255,255,255,.3);transition:border-color 180ms ease}
  footer a:hover{border-color:#fff}
  .footer-socials{display:flex;align-items:center;flex-wrap:wrap;gap:4px;min-width:0}
  footer .footer-social-link{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;border:0;border-radius:8px;text-decoration:none}
  footer .footer-social-link:hover,footer .footer-social-link:focus-visible{outline:2px solid currentColor;outline-offset:-3px}
  ${cascadeRules}
  ${localPreview?'.hero .kicker,.hero .intro{color:inherit}.hero .cta:hover{filter:none}':''}
  ${hasModules ? getModulesPreviewCss(site.accent, ctaTextColor) : ''}
  ${getBrandingPreviewCss(site, ctaTextColor)}
  ${contextual ? CONTEXT_CONTRAST_CSS : ''}
  ${baseTransitionCss}
  ${spotlightCss}
  ${GENIE_SCROLL_CSS}
  ${includeMotion ? MOTION_CSS : ''}
  @media(max-width:920px){.faq-layout{grid-template-columns:1fr;gap:28px}.faq-head{position:static}.plans,.quotes{grid-template-columns:1fr 1fr}}
  @media(max-width:920px){.header-inner{gap:8px;flex-wrap:wrap;padding:10px 0}.header-inner>.brand{margin-right:auto;min-width:0;max-width:100%;flex-shrink:1;white-space:normal;overflow-wrap:anywhere}.header-inner>.header-cta{order:1;padding:0 10px;font-size:12px;min-height:44px;white-space:normal;text-align:center}.mobile-nav-toggle{display:inline-flex;order:2}.header-inner>nav{display:none!important;order:3;flex-basis:100%;flex-direction:column;align-items:stretch;gap:4px;padding:8px 0 4px;border-top:1px solid color-mix(in srgb,currentColor 18%,transparent)}.header-inner>nav[data-mobile-open="true"]{display:flex!important}.header-inner>nav a{justify-content:flex-start;min-height:44px;padding:0 8px;white-space:normal}.header-inner{min-height:64px}header{min-height:64px}}
  @media(max-width:680px){.hero{min-height:390px}.section-head{align-items:flex-start}}
  ${usesOwnerContent(site)&&visualArt?previewArtCss(visualArt,Boolean(site.mediaOverrides['hero-img']),artTypography):''}
  ${localPreview?DRAFT_DETAIL_CSS:''}
  ${NEO_TECHNIQUE_CSS}
  ${localMotion?LOCAL_MOTION_CSS:''}
  ${localPeel?LOCAL_PEEL_CSS:''}
  ${RESPONSIVE_SITE_CSS}
  ${hiddenElementCss(site, pages, activePage.id, Boolean(options?.exportMultiPage))}
  </style></head><body data-el="body"${options?.editMode ? ' data-os-editing="true"' : ''}${hasSpotlight ? ' class="os-ab-focus"' : ''}${styleAttr(renderedBody)}>
  <header data-el="header"${styleAttr(site.styles.header)}><div class="header-inner"><a data-el="brand" class="brand" ${linkAttrs('brand', `#page-${pages[0].slug}`, pages[0].id)}${styleAttr(site.styles.brand)}>${headerBrandInner}</a><nav id="os-site-nav" data-el="header-nav" aria-label="Website" data-mobile-open="false"${styleAttr(site.styles['header-nav'])}>${navLinksHtml}</nav><button type="button" class="mobile-nav-toggle" id="os-mobile-nav-toggle" aria-label="Website menu" aria-controls="os-site-nav" aria-expanded="false"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg></button><a data-el="header-cta" class="header-cta" ${linkAttrs('header-cta', '#contact')}${styleAttr(site.styles['header-cta'])}>${escapeHtml(txt('header-cta', 'Find a trip'))} <span aria-hidden="true">&nbsp;↗</span></a></div></header>
  <main data-el="main"${styleAttr(site.styles.main)}>${mainContentHtml}</main><footer data-el="footer" id="contact"${styleAttr(site.styles.footer)}><div class="footer-inner"><strong data-el="footer-brand"${styleAttr(site.styles['footer-brand'])}>${footerBrandInner}</strong><span data-el="footer-tagline"${styleAttr(site.styles['footer-tagline'])}>${escapeHtml(txt('footer-tagline', 'Small groups. Wild places.'))}</span>${renderFooterSocialLinks(site.footerSocialLinks,site.styles.footer?.backgroundColor)}<a data-el="footer-top" ${linkAttrs('footer-top', '#top')}${styleAttr(site.styles['footer-top'])}>${escapeHtml(txt('footer-top', 'Back to top ↑'))}</a></div></footer>${options?.scriptlessGeometry ? '' : mobileNavScript+navScript+(hasModules ? MODULES_PREVIEW_SCRIPT : '')+scrollRestoreScript+spotlightScript+(includeMotion ? MOTION_SCRIPT+GENIE_SCROLL_SCRIPT+SCROLL_VIDEO_SCRIPT : '')+(options?.exportMultiPage ? '' : pixelWaveScript(site.accent))+(contextual ? CONTEXT_CONTRAST_SCRIPT : '')+(options?.exportMultiPage ? '' : editScript(options?.selectedIds ?? (options?.selectedId ? [options.selectedId] : []), Boolean(options?.editMode)))+(localMotion?LOCAL_MOTION_SCRIPT:'')+(localPeel?LOCAL_PEEL_SCRIPT:'')}</body></html>`
  return OWNER_LOCAL_ONLY?html.replace(/@import\s+url\(\s*['"]?https?:[^)]*\)\s*;/gi,''):html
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
