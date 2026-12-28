import { getActivePage, sectionLabels, type SelectedElement, type Site } from './builderData'

export type FollowUpOption = {
  label: string
  prompt: string
  action?: 'open-logo' | 'upload-logo'
}

export const INITIAL_FOLLOW_UPS: FollowUpOption[] = [
  { label: 'Add a Pricing section', prompt: 'Add a Pricing section with 3 clear plans matching the current style.' },
  { label: 'Add Testimonials', prompt: 'Add a Testimonials section with 3 realistic guest reviews.' },
  { label: 'Add an FAQ section', prompt: 'Add an FAQ section answering the top booking questions.' },
]

export const UPGRADE_SUGGESTIONS: FollowUpOption[] = [
  { label: 'Add Store module', prompt: 'Add a Store module with catalog, product detail, cart, and checkout.' },
  { label: 'Add Blog module', prompt: 'Add a Blog module with articles, reader view, categories, and subscribe.' },
  { label: 'Add Booking module', prompt: 'Add a Booking module with service selection, time slots, and confirmation.' },
  { label: 'Add Services module', prompt: 'Add a Services module with practice areas, team profiles, and intake form.' },
  { label: 'Add App Workspace', prompt: 'Add an App Workspace module with live metrics, status filters, and task list.' },
  { label: 'Add Newsletter', prompt: 'Add a Newsletter module for capturing email subscribers.' },
  { label: 'Add Pricing', prompt: 'Add a Pricing module comparing 3 clear tiers.' },
  { label: 'Add FAQ', prompt: 'Add an FAQ module covering common customer questions.' },
]

export function getPageSuggestions(site: Site): FollowUpOption[] {
  const page = getActivePage(site)
  const sections = page.sections ?? []
  const has = (id: string) => sections.includes(id as typeof sections[number])
  const items: FollowUpOption[] = []
  const seen = new Set<string>()
  const push = (opt: FollowUpOption) => {
    if (seen.has(opt.label)) return
    seen.add(opt.label)
    items.push(opt)
  }

  const pageName = page.name || 'this page'
  const lowerName = pageName.toLowerCase()
  const isPricingPage = has('pricing') || /pric|plan|rate/.test(lowerName)
  const isStoryPage = (has('about') && !has('hero')) || /story|about|team/.test(lowerName)
  const isFaqPage = has('faq') && !has('hero') && !has('pricing')

  if (sections.length === 0) {
    push({ label: 'Add Hero banner', prompt: `Add a Hero banner section to the ${pageName} page.` })
    push({ label: 'Add Our story', prompt: `Add an Our story section to the ${pageName} page.` })
    push({ label: 'Add Pricing', prompt: `Add a Pricing section with 3 clear plans to the ${pageName} page.` })
    push({ label: 'Add FAQ', prompt: `Add an FAQ section answering key questions on the ${pageName} page.` })
    return items.slice(0, 4)
  }

  if (isPricingPage) {
    const plans = site.pricing ?? []
    if (plans.length > 0 && !plans.some(p => p.highlighted)) {
      push({ label: 'Highlight best plan', prompt: 'Highlight the middle pricing tier as Popular with sharper contrast.' })
    }
    if (plans.length < 3) {
      push({ label: 'Add a 3rd tier', prompt: 'Add a 3rd pricing tier for custom group bookings.' })
    }
    if (plans.length > 3) {
      push({ label: 'Remove extra tier', prompt: 'Simplify the Pricing section down to 3 clean tiers.' })
    }
    if (!has('faq')) {
      push({ label: 'Add pricing FAQ', prompt: `Add an FAQ section below Pricing on the ${pageName} page.` })
    }
    if (!has('testimonials')) {
      push({ label: 'Add social proof', prompt: `Add a Testimonials section below Pricing on the ${pageName} page.` })
    }
    push({ label: 'Sharpen plan copy', prompt: 'Tighten pricing descriptions and button labels so each tier feels distinct.' })
    if (has('faq')) {
      push({ label: 'Remove FAQ', prompt: `Remove the FAQ section from the ${pageName} page to keep it focused.` })
    }
    if (!has('hero')) {
      push({ label: 'Add page intro', prompt: `Add a compact Hero header introducing the ${pageName} page.` })
    }
  } else if (isStoryPage) {
    const aboutText = (site.textOverrides['about-body'] ?? '').trim()
    const quotes = site.testimonials ?? []
    if (aboutText.length > 0 && aboutText.length < 110) {
      push({ label: 'Expand story copy', prompt: 'Expand the Our story narrative with warmer, more vivid brand details.' })
    } else {
      push({ label: 'Refine story tone', prompt: 'Rewrite the Our story copy to feel more human, crisp, and memorable.' })
    }
    if (!has('testimonials')) {
      push({ label: 'Add Testimonials', prompt: `Add a Testimonials section to the ${pageName} page.` })
    }
    if (!has('faq')) {
      push({ label: 'Add FAQ section', prompt: `Add an FAQ section to the ${pageName} page.` })
    }
    if (!has('pricing')) {
      push({ label: 'Add Pricing CTA', prompt: `Add a Pricing section to the ${pageName} page so visitors can book.` })
    }
    if (quotes.length > 3) {
      push({ label: 'Trim a review', prompt: 'Remove the weakest testimonial to keep 3 strong reviews.' })
    } else if (has('testimonials')) {
      push({ label: 'Remove Testimonials', prompt: `Remove the Testimonials section from the ${pageName} page.` })
    }
  } else if (isFaqPage) {
    const faqs = site.faq ?? []
    if (faqs.length < 4) {
      push({ label: 'Add more FAQs', prompt: 'Add 2 more helpful FAQ questions about booking and cancellations.' })
    }
    if (faqs.length > 4) {
      push({ label: 'Trim FAQ list', prompt: 'Remove redundant FAQ items and keep the top 4 clearest answers.' })
    }
    push({ label: 'Shorten answers', prompt: 'Make every FAQ answer shorter and easier to scan.' })
    if (!has('testimonials')) {
      push({ label: 'Add trust quotes', prompt: `Add a Testimonials section below the FAQ on the ${pageName} page.` })
    }
    if (!has('pricing')) {
      push({ label: 'Add Pricing', prompt: `Add a Pricing section below the FAQ on the ${pageName} page.` })
    }
  } else {
    // Home or general page with hero / journeys
    if (has('hero') && (site.title || '').length > 46) {
      push({ label: 'Shorten headline', prompt: 'Tighten the hero headline so it hits harder in fewer words.' })
    } else if (has('hero') && !site.compact) {
      push({ label: 'Compact hero', prompt: 'Make the hero more compact so more content fits above the fold.' })
    }
    if (has('hero') && (site.subtitle || '').length > 105) {
      push({ label: 'Tighten subtitle', prompt: 'Make the hero subtitle shorter and punchier.' })
    }
    if (!has('pricing')) {
      push({ label: 'Add Pricing', prompt: `Add a Pricing section with 3 clear plans to the ${pageName} page.` })
    }
    if (!has('testimonials')) {
      push({ label: 'Add Testimonials', prompt: `Add a Testimonials section with 3 realistic quotes to the ${pageName} page.` })
    }
    if (!has('about')) {
      push({ label: 'Add Our story', prompt: `Add an Our story section to the ${pageName} page.` })
    }
    if (!has('faq')) {
      push({ label: 'Add FAQ', prompt: `Add an FAQ section answering key questions on the ${pageName} page.` })
    }
    if (has('journeys') && (site.journeys?.length ?? 0) > 3) {
      push({ label: 'Trim extra card', prompt: 'Remove one journey card so the grid stays balanced at 3 cards.' })
    }
    if (sections.length >= 4) {
      const lastId = sections[sections.length - 1]
      const lastLabel = sectionLabels[lastId] ?? lastId
      push({ label: `Remove ${lastLabel}`, prompt: `Remove the ${lastLabel} section from the ${pageName} page to simplify the layout.` })
    }
  }

  if (items.length < 4) {
    push({ label: 'Refresh palette', prompt: 'Refine the accent color and text contrast on this page for a crisper look.' })
  }
  return items.slice(0, 5)
}

export function getContextualNextSteps(sections: string[], pageCount: number): FollowUpOption[] {
  const has = (id: string) => sections.includes(id)
  const items: FollowUpOption[] = []
  if (!has('about')) {
    items.push({ label: 'Add Our story', prompt: 'Add an Our story section explaining the brand mission.' })
  }
  if (!has('pricing')) {
    items.push({ label: 'Add Pricing', prompt: 'Add a Pricing section with 3 clear tiers matching this page.' })
  }
  if (!has('testimonials')) {
    items.push({ label: 'Add Testimonials', prompt: 'Add a Testimonials section with 3 authentic customer quotes.' })
  }
  if (!has('faq')) {
    items.push({ label: 'Add FAQ', prompt: 'Add an FAQ section answering common buyer questions.' })
  }
  if (pageCount < 2) {
    items.push({ label: 'Add a linked page', prompt: 'Add a new linked About page with matching header navigation.' })
  }
  if (items.length < 3) {
    items.push({ label: 'Sharpen hero copy', prompt: 'Tighten the hero headline and subtitle for stronger clarity and punch.' })
  }
  if (items.length < 3) {
    items.push({ label: 'Design a custom logo', prompt: 'Open Brand Kit', action: 'open-logo' })
  }
  if (items.length < 3) {
    items.push({ label: 'Refresh color palette', prompt: 'Refine the accent color and contrast for a crisper editorial look.' })
  }
  return items.slice(0, 3)
}

export function getFollowUpsForLogoTest(): FollowUpOption[] {
  return [
    { label: 'Try a different font or color?', prompt: 'Open Brand Kit', action: 'open-logo' },
    { label: 'Upload my own logo file instead?', prompt: 'Upload custom logo', action: 'open-logo' },
    { label: 'Match the site accent color to lime?', prompt: 'Make the accent color lime.' },
  ]
}

export function getFollowUpsForLogoChoice(accent: string): FollowUpOption[] {
  return [
    { label: 'Match the site accent to this logo?', prompt: `Make the accent color ${accent}.` },
    { label: 'Try 2 more logo variations?', prompt: 'Open Brand Kit', action: 'open-logo' },
    { label: 'Make the hero a bit more compact?', prompt: 'Make the hero more compact.' },
  ]
}

export function getFollowUpsForLogoUpload(): FollowUpOption[] {
  return [
    { label: 'Try creating A/B text logos too?', prompt: 'Open Brand Kit', action: 'open-logo' },
    { label: 'Add an Our story section below?', prompt: 'Add an About section.' },
    { label: 'Refine the hero headline copy?', prompt: 'Make the hero copy shorter.' },
  ]
}

export function getFollowUpsForTurn(prompt: string, selectedItems: SelectedElement[]): FollowUpOption[] {
  const lower = prompt.toLowerCase()

  if (selectedItems.length > 0) {
    const primary = selectedItems[0]
    if (primary.id === 'brand' || primary.id === 'footer-brand') {
      return [
        { label: 'Generate A/B logo options?', prompt: 'Open Brand Kit', action: 'open-logo' },
        { label: 'Make the logo slightly larger?', prompt: 'Make it bigger' },
        { label: 'Match the page accent to lime?', prompt: 'Make the accent color lime.' },
      ]
    }
    if (primary.kind === 'media') {
      return [
        { label: 'Round the corners on this media?', prompt: 'Make it rounded' },
        { label: 'Try a custom logo next?', prompt: 'Open Brand Kit', action: 'open-logo' },
        { label: 'Add an Our story section?', prompt: 'Add an About section.' },
      ]
    }
    if (primary.id === 'journeys-grid') {
      return [
        { label: 'Switch to 2 columns?', prompt: 'Switch to 2 columns' },
        { label: 'Try stacked rows instead?', prompt: 'Switch to stacked rows' },
        { label: 'Design a matching brand logo?', prompt: 'Open Brand Kit', action: 'open-logo' },
      ]
    }
    return [
      { label: 'Tighten the hero copy too?', prompt: 'Make the hero copy shorter.' },
      { label: 'Test a new accent color?', prompt: 'Make the accent color lavender.' },
      { label: 'Create a custom logo with A/B picks?', prompt: 'Open Brand Kit', action: 'open-logo' },
    ]
  }

  if (/\b(color|accent|lavender|blue|pink|peach|lime|gold)\b/.test(lower)) {
    return [
      { label: 'Design a custom logo in this style?', prompt: 'Open Brand Kit', action: 'open-logo' },
      { label: 'Make the hero copy shorter?', prompt: 'Make the hero copy shorter.' },
      { label: 'Add an Our story section?', prompt: 'Add an About section.' },
    ]
  }

  if (/\b(about|story|section)\b/.test(lower)) {
    return [
      { label: 'Make the hero more compact?', prompt: 'Make the hero more compact.' },
      { label: 'Try a fresh accent color?', prompt: 'Make the accent color blue.' },
      { label: 'Create A/B logo options for the header?', prompt: 'Open Brand Kit', action: 'open-logo' },
    ]
  }

  if (/\b(headline|subtitle|copy|short|concise)\b/.test(lower)) {
    return [
      { label: 'Try a bolder accent color?', prompt: 'Make the accent color lime.' },
      { label: 'Make a taller cinematic hero?', prompt: 'Make a taller hero.' },
      { label: 'Design 2 A/B logos to match?', prompt: 'Open Brand Kit', action: 'open-logo' },
    ]
  }

  return [
    { label: 'Create A/B logo options?', prompt: 'Open Brand Kit', action: 'open-logo' },
    { label: 'Switch accent color to lavender?', prompt: 'Make the accent color lavender.' },
    { label: 'Add an Our story section?', prompt: 'Add an About section.' },
  ]
}
