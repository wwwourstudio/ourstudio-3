import type { SelectedElement } from './builderData'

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
  { label: 'Add a store', prompt: 'Add a Store page with featured products, prices, and clean purchase CTAs matching the site theme.' },
  { label: 'Add booking flow', prompt: 'Add a Booking page with trip options, dates summary, and a clear reserve CTA.' },
  { label: 'Add newsletter signup', prompt: 'Add a clean newsletter signup section above the footer to capture email subscribers.' },
  { label: 'Add customer reviews', prompt: 'Add a Testimonials section highlighting authentic 5-star customer stories.' },
  { label: 'Add pricing tiers', prompt: 'Add a Pricing section comparing 3 tiers with one highlighted popular option.' },
  { label: 'Add interactive FAQ', prompt: 'Add an FAQ section covering common questions with concise answers.' },
]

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
    items.push({ label: 'Design a custom logo', prompt: 'Open logo studio', action: 'open-logo' })
  }
  if (items.length < 3) {
    items.push({ label: 'Refresh color palette', prompt: 'Refine the accent color and contrast for a crisper editorial look.' })
  }
  return items.slice(0, 3)
}

export function getFollowUpsForLogoTest(): FollowUpOption[] {
  return [
    { label: 'Try a different font or color?', prompt: 'Open logo studio', action: 'open-logo' },
    { label: 'Upload my own logo file instead?', prompt: 'Upload custom logo', action: 'open-logo' },
    { label: 'Match the site accent color to lime?', prompt: 'Make the accent color lime.' },
  ]
}

export function getFollowUpsForLogoChoice(accent: string): FollowUpOption[] {
  return [
    { label: 'Match the site accent to this logo?', prompt: `Make the accent color ${accent}.` },
    { label: 'Try 2 more logo variations?', prompt: 'Open logo studio', action: 'open-logo' },
    { label: 'Make the hero a bit more compact?', prompt: 'Make the hero more compact.' },
  ]
}

export function getFollowUpsForLogoUpload(): FollowUpOption[] {
  return [
    { label: 'Try creating A/B text logos too?', prompt: 'Open logo studio', action: 'open-logo' },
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
        { label: 'Generate A/B logo options?', prompt: 'Open logo studio', action: 'open-logo' },
        { label: 'Make the logo slightly larger?', prompt: 'Make it bigger' },
        { label: 'Match the page accent to lime?', prompt: 'Make the accent color lime.' },
      ]
    }
    if (primary.kind === 'media') {
      return [
        { label: 'Round the corners on this media?', prompt: 'Make it rounded' },
        { label: 'Try a custom logo next?', prompt: 'Open logo studio', action: 'open-logo' },
        { label: 'Add an Our story section?', prompt: 'Add an About section.' },
      ]
    }
    if (primary.id === 'journeys-grid') {
      return [
        { label: 'Switch to 2 columns?', prompt: 'Switch to 2 columns' },
        { label: 'Try stacked rows instead?', prompt: 'Switch to stacked rows' },
        { label: 'Design a matching brand logo?', prompt: 'Open logo studio', action: 'open-logo' },
      ]
    }
    return [
      { label: 'Tighten the hero copy too?', prompt: 'Make the hero copy shorter.' },
      { label: 'Test a new accent color?', prompt: 'Make the accent color lavender.' },
      { label: 'Create a custom logo with A/B picks?', prompt: 'Open logo studio', action: 'open-logo' },
    ]
  }

  if (/\b(color|accent|lavender|blue|pink|peach|lime|gold)\b/.test(lower)) {
    return [
      { label: 'Design a custom logo in this style?', prompt: 'Open logo studio', action: 'open-logo' },
      { label: 'Make the hero copy shorter?', prompt: 'Make the hero copy shorter.' },
      { label: 'Add an Our story section?', prompt: 'Add an About section.' },
    ]
  }

  if (/\b(about|story|section)\b/.test(lower)) {
    return [
      { label: 'Make the hero more compact?', prompt: 'Make the hero more compact.' },
      { label: 'Try a fresh accent color?', prompt: 'Make the accent color blue.' },
      { label: 'Create A/B logo options for the header?', prompt: 'Open logo studio', action: 'open-logo' },
    ]
  }

  if (/\b(headline|subtitle|copy|short|concise)\b/.test(lower)) {
    return [
      { label: 'Try a bolder accent color?', prompt: 'Make the accent color lime.' },
      { label: 'Make a taller cinematic hero?', prompt: 'Make a taller hero.' },
      { label: 'Design 2 A/B logos to match?', prompt: 'Open logo studio', action: 'open-logo' },
    ]
  }

  return [
    { label: 'Create A/B logo options?', prompt: 'Open logo studio', action: 'open-logo' },
    { label: 'Switch accent color to lavender?', prompt: 'Make the accent color lavender.' },
    { label: 'Add an Our story section?', prompt: 'Add an About section.' },
  ]
}
