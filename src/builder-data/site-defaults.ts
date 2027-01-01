import type {TripItem,PricingPlan,TestimonialItem,FaqItem,SitePage,Site} from './site-types'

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
