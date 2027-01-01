import type {ModuleType,ModuleData,SiteModule} from './types'
import {slugifyModule,MODULE_TYPE_LABELS,defaultCapabilitiesFor,normalizeModule} from './model'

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
