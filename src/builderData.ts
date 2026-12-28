import { getLogoFont, renderSiteLogoHtml, type LogoPairRequest, type SiteLogo } from './logoStudio'
import { MOTION_CSS, MOTION_SCRIPT } from './motionRuntime'

export type SectionId = 'hero' | 'journeys' | 'about' | 'pricing' | 'testimonials' | 'faq'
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
}

export type ScrollAnimationType = 'none' | 'fade-up' | 'fade-in' | 'zoom-in' | 'slide-left' | 'parallax'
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
  color?: string
  backgroundColor?: string
  fontSize?: string
  fontWeight?: string
  letterSpacing?: string
  lineHeight?: string
  opacity?: string
  filter?: string
  aspectRatio?: string
  objectFit?: 'cover' | 'contain'
  padding?: string
  borderRadius?: string
  textAlign?: 'left' | 'center' | 'right'
  gridColumns?: '1' | '2' | '3'
  animation?: ElementAnimation
}

export type MediaOverride = {
  src: string
  kind: 'image' | 'video'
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
  logo?: SiteLogo | null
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

export type Version = { site: Site; label: string; time?: string; published?: boolean }
export type VisualABTest = {
  targetId: string
  targetLabel: string
  batch: number
  selected?: 'A' | 'B'
}

export type Message = {
  prompt: string
  reply: string
  target?: string
  siteSnapshot?: Site
  versionIndex?: number
  todo?: {
    steps: string[]
    thoughts: string[]
    durationMs: number
  }
  clarifyingQuestions?: Array<{
    question: string
    options: string[]
    answered?: string
    depNodeId?: string
    detail?: string
  }>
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
  abChoices?: {
    selected: 'A' | 'B'
    a: { title: string; summary: string; swatch?: string; site: Site }
    b: { title: string; summary: string; swatch?: string; site: Site }
  }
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
}

export function normalizeSite(site: Site): Site {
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
  const activePageId = pages.some(p => p.id === site.activePageId) ? site.activePageId! : pages[0].id
  return {
    ...site,
    pricing: Array.isArray(site.pricing) && site.pricing.length > 0 ? site.pricing : defaultPricing,
    testimonials: Array.isArray(site.testimonials) && site.testimonials.length > 0 ? site.testimonials : defaultTestimonials,
    faq: Array.isArray(site.faq) && site.faq.length > 0 ? site.faq : defaultFaq,
    pages,
    activePageId,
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

function styleAttr(style?: ElementStyle, extra = ''): string {
  const parts: string[] = []
  if (extra) parts.push(extra)
  const resolvedColor = style?.color ?? (style?.backgroundColor ? getReadableTextColor(style.backgroundColor) : undefined)
  if (resolvedColor) parts.push(`color:${resolvedColor}`)
  if (style?.backgroundColor) parts.push(`background:${style.backgroundColor}`)
  if (style?.fontSize) parts.push(`font-size:${style.fontSize}`)
  if (style?.fontWeight) parts.push(`font-weight:${style.fontWeight}`)
  if (style?.letterSpacing) parts.push(`letter-spacing:${style.letterSpacing}`)
  if (style?.lineHeight) parts.push(`line-height:${style.lineHeight}`)
  if (style?.opacity) parts.push(`opacity:${style.opacity}`)
  if (style?.filter) parts.push(`filter:${style.filter}`)
  if (style?.aspectRatio) parts.push(`aspect-ratio:${style.aspectRatio}`)
  if (style?.objectFit) parts.push(`object-fit:${style.objectFit}`)
  if (style?.padding) parts.push(`padding:${style.padding}`)
  if (style?.borderRadius) parts.push(`border-radius:${style.borderRadius}`)
  if (style?.textAlign) parts.push(`text-align:${style.textAlign}`)
  if (style?.gridColumns) {
    parts.push(`grid-template-columns:repeat(${style.gridColumns},minmax(0,1fr))`)
  }
  const styleText = parts.length ? ` style="${escapeHtml(parts.join(';'))}"` : ''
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
  return styleText + (animParts.length ? ' ' + animParts.join(' ') : '')
}

function editScript(selectedIdsInput: string[]) {
  const safeSelected = JSON.stringify(selectedIdsInput)
  return `
<style>
  body.os-edit [data-el]{cursor:pointer;transition:outline-color .12s ease,opacity .12s ease}
  body.os-edit [data-el]:hover{outline:1.5px dashed rgba(255,255,255,.55);outline-offset:2px}
  body.os-edit [data-el="body"]:hover,
  body.os-edit [data-el="main"]:hover,
  body.os-edit [data-el="header"]:hover,
  body.os-edit [data-el="footer"]:hover,
  body.os-edit [data-section-id]:hover{outline-offset:-2px}
  body.os-edit [data-el].os-selected{outline:2px solid #ffffff !important;outline-offset:2px}
  body.os-edit [data-el="body"].os-selected,
  body.os-edit [data-el="main"].os-selected,
  body.os-edit [data-el="header"].os-selected,
  body.os-edit [data-el="footer"].os-selected,
  body.os-edit [data-section-id].os-selected{outline-offset:-2px}
  body.os-edit [data-el].os-ancestor-preview{outline:1.5px dashed #e6f66a !important;outline-offset:-2px}
  body.os-edit [data-section-id],
  body.os-edit [data-card-index],
  body.os-edit [data-hero-row]{cursor:grab}
  body.os-edit [data-dragging="true"]{opacity:.42 !important;cursor:grabbing !important}
  body.os-edit [data-drop="before"]{box-shadow:0 -3px 0 0 #ffffff !important}
  body.os-edit [data-drop="after"]{box-shadow:0 3px 0 0 #ffffff !important}
  body.os-edit [data-card-index][data-drop="before"]{box-shadow:-3px 0 0 0 #ffffff !important}
  body.os-edit [data-card-index][data-drop="after"]{box-shadow:3px 0 0 0 #ffffff !important}
  body.os-edit .os-tag{position:fixed;z-index:9998;pointer-events:none;background:#0f0f10;color:#fff;border:1px solid rgba(255,255,255,.22);border-radius:6px;padding:2px 6px;font:600 10px/1.3 Inter,system-ui,sans-serif;letter-spacing:.03em;text-transform:uppercase;box-shadow:0 6px 20px rgba(0,0,0,.55);display:none;white-space:nowrap}
  body.os-edit .os-crumb{position:fixed;z-index:10000;display:none;align-items:center;gap:2px;max-width:calc(100vw - 20px);overflow-x:auto;scrollbar-width:none;padding:3px;border-radius:999px;background:rgba(15,15,17,.94);color:#f5f5f5;border:1px solid rgba(255,255,255,.16);box-shadow:0 10px 28px rgba(0,0,0,.55),0 0 0 0 rgba(230,246,106,0);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);font:500 11px/1 Inter,system-ui,-apple-system,sans-serif;user-select:none;transform-origin:left center;transition:transform .22s cubic-bezier(.22,1,.36,1),box-shadow .24s ease,border-color .22s ease,background-color .22s ease;will-change:transform,box-shadow}
  body.os-edit .os-crumb:hover,body.os-edit .os-crumb:focus-within{transform:translateY(-1px) scale(1.035);background:rgba(20,20,23,.97);border-color:rgba(230,246,106,.48);box-shadow:0 14px 34px rgba(0,0,0,.64),0 0 0 1px rgba(230,246,106,.18),0 0 22px rgba(230,246,106,.24)}
  body.os-edit .os-crumb::-webkit-scrollbar{display:none}
  body.os-edit .os-crumb button{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:4px;height:21px;padding:0 7px;border-radius:999px;white-space:nowrap;color:rgba(255,255,255,.64);font:500 10.5px/1 Inter,system-ui,-apple-system,sans-serif;letter-spacing:.01em;transition:background-color .14s ease,color .14s ease,transform .14s ease,box-shadow .18s ease}
  body.os-edit .os-crumb button:hover{background:rgba(255,255,255,.11);color:#fff;transform:scale(1.04)}
  body.os-edit .os-crumb button:active{transform:scale(.95)}
  body.os-edit .os-crumb button.is-active{background:rgba(255,255,255,.16);color:#fff;font-weight:600}
  body.os-edit .os-crumb-dot{width:5px;height:5px;border-radius:999px;background:#e6f66a;flex-shrink:0}
  body.os-edit .os-crumb-sep{color:rgba(255,255,255,.28);font-size:11px;line-height:1;padding:0 1px;flex-shrink:0}
  body.os-edit .os-crumb-div{width:1px;height:13px;background:rgba(255,255,255,.16);margin:0 3px;flex-shrink:0}
  body.os-edit .os-crumb button.os-crumb-parent{height:21px;padding:0 8px 0 6px;gap:3px;background:rgba(230,246,106,.1);color:#e6f66a;border:1px solid rgba(230,246,106,.24);font-weight:600;font-size:10px;letter-spacing:.015em}
  body.os-edit .os-crumb button.os-crumb-parent:hover{background:rgba(230,246,106,.2);border-color:rgba(230,246,106,.55);color:#f4ffa0;box-shadow:0 0 12px rgba(230,246,106,.28)}
  body.os-edit .os-crumb button.os-crumb-parent svg{display:block;flex-shrink:0}
  body.os-edit .os-crumb button.os-crumb-act{width:21px;padding:0;justify-content:center;color:rgba(255,255,255,.76);font-weight:600;font-size:12px}
  body.os-edit .os-crumb button.os-crumb-act:hover{background:rgba(255,255,255,.16);color:#fff}
  @media(prefers-reduced-motion:reduce){body.os-edit .os-crumb,body.os-edit .os-crumb button{transition:none !important}body.os-edit .os-crumb:hover,body.os-edit .os-crumb:focus-within,body.os-edit .os-crumb button:hover,body.os-edit .os-crumb button:active{transform:none !important}}
  body.os-edit [contenteditable="true"]{outline:2px solid #e6f66a !important;outline-offset:3px;cursor:text !important}
  body.os-edit .hero-media-wrap{pointer-events:auto}
</style>
<div id="os-hover-tag" class="os-tag"></div>
<div id="os-crumb-pill" class="os-crumb" role="navigation" aria-label="Selected element hierarchy"></div>
<script>
(function(){
  document.body.classList.add('os-edit');
  const tagEl = document.getElementById('os-hover-tag');
  const crumbEl = document.getElementById('os-crumb-pill');
  const containerIds = new Set(['body','main','header','header-nav','footer','journeys-grid','hero-copy','journeys-head']);
  const shortNames = {
    body:'body', main:'main', header:'header', 'header-nav':'nav', brand:'brand', 'header-cta':'btn',
    'section-hero':'hero', 'hero-img':'img', 'hero-copy':'copy', 'hero-kicker':'kicker', 'hero-title':'h1', 'hero-subtitle':'sub', 'hero-cta':'btn',
    'section-journeys':'journeys', 'journeys-head':'head', 'journeys-label':'label', 'journeys-title':'h2', 'journeys-all':'link', 'journeys-grid':'grid',
    'section-about':'about', 'about-label':'label', 'about-title':'h2', 'about-body':'p',
    footer:'footer', 'footer-brand':'brand', 'footer-tagline':'text', 'footer-top':'link',
  };
  let selectedIds = ${safeSelected};
  let dragKind = null;
  let dragValue = null;
  let justDragged = false;
  let previewAncestorEl = null;
  let rafPos = 0;

  function clearAncestorPreview(){
    if (previewAncestorEl) {
      previewAncestorEl.classList.remove('os-ancestor-preview');
      previewAncestorEl = null;
    }
  }

  function isContainerEl(el, id){
    const tag = el.tagName.toLowerCase();
    return tag !== 'img' && tag !== 'video' && (
      containerIds.has(id) ||
      el.hasAttribute('data-section-id') ||
      el.hasAttribute('data-card-index')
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

  function positionCrumb(){
    if (!crumbEl || crumbEl.style.display === 'none') return;
    const activeId = selectedIds[selectedIds.length - 1];
    if (!activeId) return hideCrumb();
    const el = document.querySelector('[data-el="' + CSS.escape(activeId) + '"]');
    if (!el) return hideCrumb();
    const rect = el.getBoundingClientRect();
    const pillW = crumbEl.offsetWidth || 160;
    const pillH = crumbEl.offsetHeight || 28;
    const isOuter = activeId === 'body' || activeId === 'main' || rect.top < pillH + 10;
    const rawTop = isOuter ? Math.max(8, Math.min(window.innerHeight - pillH - 10, rect.top + 8)) : rect.top - pillH - 7;
    const top = Math.max(8, Math.min(window.innerHeight - pillH - 10, rawTop));
    const maxLeft = Math.max(8, window.innerWidth - Math.ceil(pillW * 1.04) - 10);
    const left = Math.max(8, Math.min(maxLeft, rect.left + (isOuter ? 8 : 0)));
    crumbEl.style.top = top + 'px';
    crumbEl.style.left = left + 'px';
  }

  function hideCrumb(){
    clearAncestorPreview();
    if (crumbEl) {
      crumbEl.style.display = 'none';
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
    document.querySelectorAll('.os-selected').forEach(el => el.classList.remove('os-selected'));
    selectedIds.forEach(id => {
      const target = document.querySelector('[data-el="' + CSS.escape(id) + '"]');
      if (target) target.classList.add('os-selected');
    });
    renderCrumb();
  }

  function showTag(el, prefix){
    if (!el || !tagEl) return;
    const id = el.getAttribute('data-el') || '';
    if (id && id === selectedIds[selectedIds.length - 1]) return hideTag();
    const rect = el.getBoundingClientRect();
    const tag = el.tagName.toLowerCase();
    const dragHint = el.hasAttribute('data-section-id') || el.hasAttribute('data-card-index') || el.hasAttribute('data-hero-row') ? ' · drag' : '';
    tagEl.textContent = (prefix || tag) + (id ? ' #' + id : '') + dragHint;
    tagEl.style.display = 'block';
    const top = Math.max(4, rect.top > 24 ? rect.top - 22 : rect.top + 4);
    const maxLeft = Math.max(4, window.innerWidth - tagEl.offsetWidth - 8);
    const left = Math.max(4, Math.min(maxLeft, rect.left));
    tagEl.style.top = top + 'px';
    tagEl.style.left = left + 'px';
  }

  function hideTag(){
    if (tagEl) tagEl.style.display = 'none';
  }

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

  const schedulePos = () => {
    if (rafPos) return;
    rafPos = requestAnimationFrame(() => {
      rafPos = 0;
      positionCrumb();
    });
  };
  window.addEventListener('scroll', schedulePos, { passive: true, capture: true });
  window.addEventListener('resize', schedulePos, { passive: true });

  // Enable dragging on sections, cards/columns, and hero rows
  document.querySelectorAll('[data-section-id],[data-card-index],[data-hero-row]').forEach(el => {
    el.setAttribute('draggable', 'true');
  });

  document.addEventListener('mouseover', e => {
    if (crumbEl && crumbEl.contains(e.target)) return hideTag();
    const el = e.target && e.target.closest ? e.target.closest('[data-el]') : null;
    if (!el || dragKind) return hideTag();
    showTag(el);
  });

  document.addEventListener('mouseout', e => {
    if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('[data-el]')) {
      hideTag();
    }
  });

  document.addEventListener('click', e => {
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
    if (e.shiftKey && id) {
      const next = selectedIds.includes(id)
        ? selectedIds.filter(item => item !== id)
        : selectedIds.concat(id);
      markSelected(next);
      parent.postMessage(describe(el, true, false), '*');
    } else {
      markSelected(id);
      parent.postMessage(describe(el, false, false), '*');
    }
    hideTag();
  }, true);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.activeElement?.getAttribute('contenteditable') !== 'true') {
      markSelected('');
      parent.postMessage({ type: 'os-deselect' }, '*');
    }
  });

  document.addEventListener('dblclick', e => {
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
    if (!dragKind) return;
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
    if (!dragKind) return;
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

  window.addEventListener('message', e => {
    const msg = e.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'os-set-selected') {
      markSelected(Array.isArray(msg.ids) ? msg.ids : msg.id);
    } else if (msg.type === 'os-preview-style' && msg.id && msg.patch) {
      const target = document.querySelector('[data-el="' + CSS.escape(msg.id) + '"]');
      if (target) {
        if (msg.patch.backgroundColor !== undefined) target.style.background = msg.patch.backgroundColor;
        if (msg.patch.color !== undefined) {
          target.style.color = msg.patch.color;
          if (msg.id === 'header') {
            target.querySelectorAll('nav a, .header-cta').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
              if (node.classList.contains('header-cta') && !node.style.borderColor) node.style.borderColor = msg.patch.color;
            });
          } else if (msg.id === 'section-journeys') {
            target.querySelectorAll('.section-label, h2, .all').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if (msg.id === 'section-about') {
            target.querySelectorAll('.section-label, h2, p').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if (msg.id === 'section-hero') {
            target.querySelectorAll('.kicker, h1, .intro').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if (msg.id === 'body' || msg.id === 'main') {
            target.querySelectorAll('#journeys .section-label, #journeys h2, #journeys .all, #about .section-label, #about h2, #about p').forEach(node => {
              const sec = node.closest('[data-section-id]');
              if (!sec || !sec.style.color) {
                if (!node.style.color) node.style.color = msg.patch.color;
              }
            });
          }
        }
        if (msg.patch.fontSize !== undefined) target.style.fontSize = msg.patch.fontSize;
        if (msg.patch.fontWeight !== undefined) target.style.fontWeight = msg.patch.fontWeight;
        if (msg.patch.letterSpacing !== undefined) target.style.letterSpacing = msg.patch.letterSpacing;
        if (msg.patch.lineHeight !== undefined) target.style.lineHeight = msg.patch.lineHeight;
        if (msg.patch.opacity !== undefined) target.style.opacity = msg.patch.opacity;
        if (msg.patch.filter !== undefined) target.style.filter = msg.patch.filter;
        if (msg.patch.aspectRatio !== undefined) target.style.aspectRatio = msg.patch.aspectRatio;
        if (msg.patch.objectFit !== undefined) target.style.objectFit = msg.patch.objectFit;
        if (msg.patch.padding !== undefined) target.style.padding = msg.patch.padding;
        if (msg.patch.borderRadius !== undefined) target.style.borderRadius = msg.patch.borderRadius;
        if (msg.patch.textAlign !== undefined) target.style.textAlign = msg.patch.textAlign;
        if (msg.patch.gridColumns !== undefined) target.style.gridTemplateColumns = 'repeat(' + msg.patch.gridColumns + ',minmax(0,1fr))';
        schedulePos();
      }
    } else if (msg.type === 'os-preview-text' && msg.id && typeof msg.text === 'string') {
      const target = document.querySelector('[data-el="' + CSS.escape(msg.id) + '"]');
      if (target) target.textContent = msg.text;
    }
  });

  if (selectedIds.length) markSelected(selectedIds);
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
  if (base.title !== next.title) changed.add('hero-title')
  if (base.subtitle !== next.subtitle) changed.add('hero-subtitle')
  if (base.compact !== next.compact || !same(base.heroOrder, next.heroOrder)) changed.add('section-hero')
  if (!same(base.logo, next.logo)) {
    changed.add('brand')
    changed.add('footer-brand')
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

  return Array.from(changed).filter(id => /^[a-z0-9_-]+$/i.test(id))
}

export function documentFor(
  rawSite: Site,
  images: string[],
  options?: {
    editMode?: boolean
    selectedId?: string | null
    selectedIds?: string[]
    exportMultiPage?: boolean
    abSpotlightIds?: string[]
  },
) {
  const site = normalizeSite(rawSite)
  const pages = site.pages ?? defaultPages
  const activePage = getActivePage(site)
  const txt = (id: string, fallback: string) => site.textOverrides[id] ?? fallback
  const media = (id: string, fallbackSrc: string, alt: string, className = '') => {
    const ov = site.mediaOverrides[id]
    const src = ov?.src || fallbackSrc
    const cls = className ? ` class="${className}"` : ''
    if (ov?.kind === 'video') {
      return `<video data-el="${id}" src="${escapeHtml(src)}"${cls}${styleAttr(site.styles[id])} autoplay muted loop playsinline aria-label="${escapeHtml(alt)}"></video>`
    }
    return `<img data-el="${id}" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"${cls}${styleAttr(site.styles[id])}>`
  }

  const ctaTextColor = getReadableTextColor(site.accent)

  const heroRowHtml: Record<HeroBlockId, () => string> = {
    kicker: () => `<p data-el="hero-kicker" data-hero-row="kicker" class="kicker"${styleAttr(site.styles['hero-kicker'])}>${escapeHtml(txt('hero-kicker', 'The outdoors is calling'))}</p>`,
    title: () => `<h1 data-el="hero-title" data-hero-row="title"${styleAttr(site.styles['hero-title'])}>${escapeHtml(txt('hero-title', site.title))}</h1>`,
    subtitle: () => `<p data-el="hero-subtitle" data-hero-row="subtitle" class="intro"${styleAttr(site.styles['hero-subtitle'])}>${escapeHtml(txt('hero-subtitle', site.subtitle))}</p>`,
    cta: () => `<a data-el="hero-cta" data-hero-row="cta" class="cta" href="#journeys"${styleAttr(site.styles['hero-cta'])}>${escapeHtml(txt('hero-cta', 'Explore journeys'))} <span class="arrow" aria-hidden="true">↗</span></a>`,
  }

  const renderPageSections = (ordered: SectionId[]) => {
    let sectionIndex = 0
    const blocks: Record<SectionId, () => string> = {
      hero: () => `<div data-el="section-hero" data-section-id="hero" class="hero" id="top"${styleAttr(site.styles['section-hero'])}>${media('hero-img', images[0], 'Mountain peaks reflected in a dark alpine lake', 'hero-media')}<div data-el="hero-copy" class="hero-copy"${styleAttr(site.styles['hero-copy'])}>${site.heroOrder.map(id => heroRowHtml[id]()).join('')}</div></div>`,
      journeys: () => {
        sectionIndex += 1
        const num = String(sectionIndex).padStart(2, '0')
        const gridStyle = site.styles['journeys-grid']
        const cardsHtml = site.journeys
          .map((trip, i) => {
            const cardId = `card-${trip.id}`
            const imgSrc = images[trip.imageIndex] ?? images[1]
            return `<details data-el="${cardId}" data-card-index="${i}"${styleAttr(site.styles[cardId])}${options?.editMode ? ' open' : ''}><summary>${media(`${cardId}-img`, imgSrc, trip.alt)}<span class="card-copy"><small data-el="${cardId}-place"${styleAttr(site.styles[`${cardId}-place`])}>${escapeHtml(txt(`${cardId}-place`, trip.place))}</small><strong data-el="${cardId}-name"${styleAttr(site.styles[`${cardId}-name`])}>${escapeHtml(txt(`${cardId}-name`, trip.name))}</strong><span data-el="${cardId}-details"${styleAttr(site.styles[`${cardId}-details`])}>${escapeHtml(txt(`${cardId}-details`, trip.details))}</span> <span aria-hidden="true">+</span></span></summary><p data-el="${cardId}-body" class="details"${styleAttr(site.styles[`${cardId}-body`])}>${escapeHtml(txt(`${cardId}-body`, trip.body))}</p></details>`
          })
          .join('')
        return `<section data-el="section-journeys" data-section-id="journeys" id="journeys"${styleAttr(site.styles['section-journeys'])}><div data-el="journeys-head" class="section-head"${styleAttr(site.styles['journeys-head'])}><div><div data-el="journeys-label" class="section-label"${styleAttr(site.styles['journeys-label'])}>${escapeHtml(txt('journeys-label', `${num} / THE JOURNEYS`))}</div><h2 data-el="journeys-title"${styleAttr(site.styles['journeys-title'])}>${escapeHtml(txt('journeys-title', 'Out of the ordinary.'))}</h2></div><a data-el="journeys-all" class="all" href="#trip-list"${styleAttr(site.styles['journeys-all'])}>${escapeHtml(txt('journeys-all', 'All trips'))} <span aria-hidden="true">↗</span></a></div><div data-el="journeys-grid" class="cards" id="trip-list"${styleAttr(gridStyle)}>${cardsHtml}</div></section>`
      },
      about: () => {
        sectionIndex += 1
        const num = String(sectionIndex).padStart(2, '0')
        return `<section data-el="section-about" data-section-id="about" id="about"${styleAttr(site.styles['section-about'])}><div data-el="about-label" class="section-label"${styleAttr(site.styles['about-label'])}>${escapeHtml(txt('about-label', `${num} / OUR STORY`))}</div><h2 data-el="about-title"${styleAttr(site.styles['about-title'])}>${escapeHtml(txt('about-title', 'Made for the long way home.'))}</h2><p data-el="about-body"${styleAttr(site.styles['about-body'])}>${escapeHtml(txt('about-body', 'Northline brings curious people together for small-group journeys led by local guides. Expect good company, wild landscapes, and time to take it all in.'))}</p></section>`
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
              <div class="plan-top"><strong data-el="${planId}-name">${escapeHtml(txt(`${planId}-name`, plan.name))}</strong>${plan.highlighted ? `<span class="plan-badge">Popular</span>` : ''}</div>
              <div class="plan-price"><span data-el="${planId}-price">${escapeHtml(txt(`${planId}-price`, plan.price))}</span><small>${escapeHtml(plan.cadence)}</small></div>
              <p data-el="${planId}-desc" class="plan-desc">${escapeHtml(txt(`${planId}-desc`, plan.description))}</p>
              <ul class="plan-list">${feats}</ul>
              <a data-el="${planId}-cta" class="plan-cta" href="#contact">${escapeHtml(txt(`${planId}-cta`, plan.cta))} <span aria-hidden="true">↗</span></a>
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
            return `<blockquote data-el="${tid}" class="quote-card"${styleAttr(site.styles[tid])}><p data-el="${tid}-quote">“${escapeHtml(txt(`${tid}-quote`, item.quote))}”</p><footer><strong data-el="${tid}-author">${escapeHtml(txt(`${tid}-author`, item.author))}</strong><span data-el="${tid}-role">${escapeHtml(txt(`${tid}-role`, item.role))}</span></footer></blockquote>`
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
            return `<details data-el="${fid}" class="faq-item"${idx === 0 || options?.editMode ? ' open' : ''}${styleAttr(site.styles[fid])}><summary><span data-el="${fid}-q">${escapeHtml(txt(`${fid}-q`, item.question))}</span><span aria-hidden="true">+</span></summary><p data-el="${fid}-a" class="details">${escapeHtml(txt(`${fid}-a`, item.answer))}</p></details>`
          })
          .join('')
        return `<section data-el="section-faq" data-section-id="faq" id="faq"${styleAttr(site.styles['section-faq'])}><div data-el="faq-label" class="section-label"${styleAttr(site.styles['faq-label'])}>${escapeHtml(txt('faq-label', `${num} / FAQ`))}</div><h2 data-el="faq-title"${styleAttr(site.styles['faq-title'])}>${escapeHtml(txt('faq-title', 'Good to know before you go.'))}</h2><div data-el="faq-list" class="faq-list"${styleAttr(site.styles['faq-list'])}>${html}</div></section>`
      },
    }
    return ordered.map(id => blocks[id]()).join('\n  ')
  }

  const colorFor = (style?: ElementStyle) =>
    style?.color ?? (style?.backgroundColor ? getReadableTextColor(style.backgroundColor) : undefined)
  const bodyColor = colorFor(site.styles.body)
  const mainColor = colorFor(site.styles.main)
  const headerColor = colorFor(site.styles.header)
  const journeysColor = colorFor(site.styles['section-journeys']) ?? mainColor ?? bodyColor
  const aboutColor = colorFor(site.styles['section-about']) ?? mainColor ?? bodyColor
  const pricingColor = colorFor(site.styles['section-pricing']) ?? mainColor ?? bodyColor
  const testimonialsColor = colorFor(site.styles['section-testimonials']) ?? mainColor ?? bodyColor
  const faqColor = colorFor(site.styles['section-faq']) ?? mainColor ?? bodyColor
  const heroColor = colorFor(site.styles['section-hero'])

  const cascadeRules = [
    headerColor ? `header nav a,header .header-cta{color:${headerColor}}header .header-cta{border-color:${headerColor}}` : '',
    journeysColor ? `#journeys .section-label,#journeys h2,#journeys .all{color:${journeysColor}}` : '',
    aboutColor ? `#about .section-label,#about h2,#about p{color:${aboutColor}}` : '',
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
  const headerBrandInner = site.logo
    ? renderSiteLogoHtml(site.logo, 'header')
    : `<svg width="25" height="21" viewBox="0 0 30 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m1 21 10-16 6 9 4-6 8 13H1Zm6-9 4 2 3-3"/></svg>${escapeHtml(txt('brand', 'NORTHLINE'))}`
  const footerBrandInner = site.logo
    ? renderSiteLogoHtml(site.logo, 'footer')
    : escapeHtml(txt('footer-brand', 'NORTHLINE'))

  const navLinksHtml = pages
    .map(p => {
      const isActive = p.id === activePage.id
      const href = `#page-${escapeHtml(p.slug)}`
      return `<a data-el="nav-page-${escapeHtml(p.id)}" data-page-link="${escapeHtml(p.id)}" href="${href}" class="${isActive ? 'active-nav' : ''}"${styleAttr(site.styles[`nav-page-${p.id}`])}>${escapeHtml(txt(`nav-page-${p.id}`, p.name))}</a>`
    })
    .join('')

  const mainContentHtml = options?.exportMultiPage
    ? pages
        .map(p => `<div data-export-page="${escapeHtml(p.id)}" data-export-slug="${escapeHtml(p.slug)}" style="display:${p.id === activePage.id ? 'block' : 'none'}">${renderPageSections(p.sections)}</div>`)
        .join('\n  ')
    : renderPageSections(activePage.sections)

  const navScript = options?.exportMultiPage
    ? `<script>(function(){const pages=Array.from(document.querySelectorAll('[data-export-page]'));const links=Array.from(document.querySelectorAll('[data-page-link]'));function show(id){pages.forEach(p=>p.style.display=p.dataset.exportPage===id?'block':'none');links.forEach(a=>a.classList.toggle('active-nav',a.dataset.pageLink===id));window.scrollTo(0,0);}links.forEach(a=>a.addEventListener('click',e=>{e.preventDefault();show(a.dataset.pageLink);history.replaceState(null,'',a.getAttribute('href'));}));const init=location.hash.replace(/^#page-/,'');const hit=pages.find(p=>p.dataset.exportSlug===init);if(hit)show(hit.dataset.exportPage);})();</script>`
    : `<script>(function(){document.addEventListener('click',function(e){const a=e.target&&e.target.closest?e.target.closest('[data-page-link]'):null;if(a&&!document.body.dataset.osEditing){e.preventDefault();parent.postMessage({type:'os-navigate-page',pageId:a.getAttribute('data-page-link')},'*');}});})();</script>`

  const safeSpotlightIds = (options?.abSpotlightIds ?? []).filter(id => /^[a-z0-9_-]+$/i.test(id))
  const hasSpotlight = safeSpotlightIds.length > 0 && !options?.exportMultiPage
  const spotlightCss = hasSpotlight
    ? `
      @keyframes osAbDim{from{opacity:0}to{opacity:1}}
      @keyframes osAbSpot{from{opacity:.72;transform:translateY(6px) scale(.992)}to{opacity:1;transform:translateY(0) scale(1)}}
      body.os-ab-focus{position:relative;overflow-x:hidden}
      body.os-ab-focus::after{content:"";position:fixed;inset:0;z-index:60;background:rgba(0,0,0,0.62);backdrop-filter:blur(1.5px);pointer-events:none;animation:osAbDim 260ms cubic-bezier(.22,1,.36,1) both}
      ${safeSpotlightIds
        .map(id => `body.os-ab-focus [data-el="${id}"]`)
        .join(', ')}{position:relative!important;z-index:70!important;box-shadow:0 0 0 1px rgba(255,255,255,0.5),0 24px 64px rgba(0,0,0,0.72)!important;border-radius:10px;animation:osAbSpot 360ms cubic-bezier(.22,1,.36,1) both}
    `
    : ''
  const spotlightScript = hasSpotlight
    ? `<script>(function(){var ids=${JSON.stringify(safeSpotlightIds)};setTimeout(function(){for(var i=0;i<ids.length;i++){var el=document.querySelector('[data-el="'+ids[i]+'"]');if(el){el.scrollIntoView({behavior:'smooth',block:'center'});break;}}},60);})();</script>`
    : ''
  const baseTransitionCss = options?.exportMultiPage
    ? ''
    : `@keyframes osSectionIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
       main > section, main > .hero{animation:osSectionIn 300ms cubic-bezier(.22,1,.36,1) both}
       header,main,section,footer,[data-el]{transition:background-color 280ms ease,color 280ms ease,border-color 280ms ease,opacity 260ms ease,box-shadow 280ms ease}
       @media(prefers-reduced-motion:reduce){main > section,main > .hero,body.os-ab-focus::after{animation:none!important}}`

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(txt('brand', 'Northline'))} — ${escapeHtml(activePage.name)}</title><style>
  @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');
  ${logoFontImport}
  *{box-sizing:border-box}body{margin:0;color:#20241e;background:#f3f3eb;font:14px Manrope,Arial,sans-serif}a{color:inherit;text-decoration:none}a:focus-visible,summary:focus-visible{outline:2px solid currentColor;outline-offset:3px}h1,h2,h3,p,blockquote{margin:0}svg{vertical-align:middle;flex-shrink:0}
  header{height:64px;background:#151a16;color:#f8f8f1;padding:0 5%;display:flex;align-items:center;justify-content:space-between;gap:12px}header a,nav a{min-height:44px;display:inline-flex;align-items:center;justify-content:center}.brand{font-size:17px;font-weight:800;letter-spacing:.13em;gap:9px}nav{display:flex;gap:clamp(12px,3vw,28px);font-weight:600;color:#c9cec3}nav a:hover,.all:hover{text-decoration:underline;color:#fff}nav a.active-nav{color:#fff;text-decoration:underline;text-underline-offset:6px;text-decoration-thickness:2px}.header-cta{border:1px solid #737c70;border-radius:6px;padding:0 13px;font-weight:700;white-space:nowrap}
  .hero{min-height:${site.compact ? 365 : 438}px;position:relative;isolation:isolate;display:flex;align-items:end;color:white;padding:54px 5% 49px;background:#202e29}.hero-media,.hero:after{z-index:-1;position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 57%}.hero:after{content:"";pointer-events:none;background:linear-gradient(90deg,rgba(9,19,16,.83),rgba(9,19,16,.43) 56%,rgba(9,19,16,.15)),linear-gradient(0deg,rgba(8,17,15,.48),transparent 66%)}.hero-copy{position:relative;z-index:1;display:flex;flex-direction:column;align-items:flex-start}
  .kicker{text-transform:uppercase;font-size:12px;font-weight:800;letter-spacing:.19em;color:${site.accent};display:flex;align-items:center;gap:9px}.kicker:before{content:"";width:18px;height:1px;background:currentColor}h1{font-size:clamp(42px,7.6vw,90px);line-height:.99;letter-spacing:-.075em;font-weight:800;max-width:15ch;margin:17px 0 15px;white-space:pre-line;overflow-wrap:anywhere}.intro{max-width:385px;color:#f0f3eb;line-height:1.55;font-size:15px}.cta{min-height:44px;display:inline-flex;align-items:center;gap:19px;margin-top:23px;padding:0 14px;background:${site.accent};color:${ctaTextColor};border-radius:6px;font-weight:800}.arrow{font-size:18px;line-height:1}
  section{padding:36px 5% 42px}.section-label{color:#435239;font-size:12px;font-weight:800;letter-spacing:.18em}.section-head{display:flex;align-items:end;justify-content:space-between;gap:12px;margin-bottom:20px}h2{font-size:clamp(27px,4vw,42px);letter-spacing:-.065em;line-height:1.1;margin-top:6px}.sub{color:#4d554a;margin-top:8px;max-width:52ch;line-height:1.55}.all{display:inline-flex;align-items:center;gap:8px;min-height:44px;font-weight:800;text-align:right}.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}details{min-width:0;border-radius:8px;overflow:hidden;background:#e5e9da}details img,details video{width:100%;aspect-ratio:1.65;object-fit:cover;display:block;background:#364b40;color:#fff}summary{cursor:pointer;list-style:none}summary::-webkit-details-marker{display:none}.card-copy{padding:13px;display:block}.card-copy strong{display:block;font-size:17px;margin:3px 0}.card-copy small{font-size:12px}.details{padding:0 13px 14px;line-height:1.55}section p{line-height:1.6;margin-top:10px;max-width:50ch}
  .plans{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.plan-card{display:flex;flex-direction:column;gap:12px;border-radius:10px;padding:20px;background:#e5e9da;color:#1b201a}.plan-card.plan-featured{background:#151a16;color:#f5f7f0}.plan-top{display:flex;align-items:center;justify-content:space-between;gap:8px}.plan-top strong{font-size:16px;font-weight:800}.plan-badge{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;background:${site.accent};color:${ctaTextColor};padding:3px 8px;border-radius:999px}.plan-price{display:flex;align-items:baseline;gap:8px}.plan-price span{font-size:32px;font-weight:800;letter-spacing:-.05em}.plan-price small{font-size:12px;opacity:.7}.plan-desc{font-size:13px;line-height:1.5;opacity:.85;margin-top:0}.plan-list{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:7px;font-size:13px}.plan-list li{display:flex;align-items:center;gap:8px}.plan-list .dot{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.55}.plan-cta{margin-top:auto;min-height:42px;display:inline-flex;align-items:center;justify-content:center;gap:10px;border-radius:6px;font-weight:800;background:#151a16;color:#f5f7f0;padding:0 14px}.plan-featured .plan-cta{background:${site.accent};color:${ctaTextColor}}
  .quotes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:18px}.quote-card{display:flex;flex-direction:column;justify-content:space-between;gap:16px;border-radius:10px;padding:20px;background:#e5e9da}.quote-card p{font-size:14px;line-height:1.6;margin-top:0;color:#20241e}.quote-card footer{background:transparent;color:#3d463b;padding:0;display:flex;flex-direction:column;align-items:flex-start;gap:2px;font-size:12px}.quote-card footer strong{color:#151a16;font-size:13px}
  .faq-list{display:flex;flex-direction:column;gap:10px;margin-top:18px;max-width:780px}.faq-item summary{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 16px;font-weight:700;font-size:15px}.faq-item .details{padding:0 16px 16px;margin-top:0;color:#3d463b;max-width:none}
  footer{padding:24px 5%;background:#151a16;color:#f8f8f1;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}footer a{display:inline-flex;align-items:center;min-height:44px;text-decoration:underline}
  ${cascadeRules}
  ${baseTransitionCss}
  ${spotlightCss}
  ${includeMotion ? MOTION_CSS : ''}
  @media(max-width:820px){.plans,.quotes{grid-template-columns:1fr 1fr}}
  @media(max-width:620px){nav{display:none}.hero{min-height:410px;padding-bottom:35px}.cards,.plans,.quotes{grid-template-columns:1fr}.section-head{align-items:start}.all{font-size:14px}}
  </style></head><body data-el="body"${options?.editMode ? ' data-os-editing="true"' : ''}${hasSpotlight ? ' class="os-ab-focus"' : ''}${styleAttr(site.styles.body)}>
  <header data-el="header"${styleAttr(site.styles.header)}><a data-el="brand" class="brand" data-page-link="${escapeHtml(pages[0].id)}" href="#page-${escapeHtml(pages[0].slug)}"${styleAttr(site.styles.brand)}>${headerBrandInner}</a><nav data-el="header-nav" aria-label="Website"${styleAttr(site.styles['header-nav'])}>${navLinksHtml}</nav><a data-el="header-cta" class="header-cta" href="#contact"${styleAttr(site.styles['header-cta'])}>${escapeHtml(txt('header-cta', 'Find a trip'))} <span aria-hidden="true">&nbsp;↗</span></a></header>
  <main data-el="main"${styleAttr(site.styles.main)}>${mainContentHtml}</main><footer data-el="footer" id="contact"${styleAttr(site.styles.footer)}><strong data-el="footer-brand"${styleAttr(site.styles['footer-brand'])}>${footerBrandInner}</strong><span data-el="footer-tagline"${styleAttr(site.styles['footer-tagline'])}>${escapeHtml(txt('footer-tagline', 'Small groups. Wild places.'))}</span><a data-el="footer-top" href="#top"${styleAttr(site.styles['footer-top'])}>${escapeHtml(txt('footer-top', 'Back to top ↑'))}</a></footer>${navScript}${spotlightScript}${includeMotion ? MOTION_SCRIPT : ''}${options?.editMode ? editScript(options.selectedIds ?? (options.selectedId ? [options.selectedId] : [])) : ''}</body></html>`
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
