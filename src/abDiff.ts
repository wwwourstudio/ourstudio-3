import type { Site } from './builderData'

export type VariantDiffSummary = {
  surfaceColor: string
  accentColor: string
  items: string[]
}

const SECTION_LABELS: Record<string, string> = {
  hero: 'Hero',
  journeys: 'Cards',
  about: 'About',
  pricing: 'Pricing',
  testimonials: 'Reviews',
  faq: 'FAQ',
}

function normHex(value?: string): string {
  return (value ?? '').trim().toLowerCase()
}

export function computeVariantDiff(variant: Site, other: Site, maxItems = 4): VariantDiffSummary {
  const diffs: string[] = []
  const surfaceColor =
    variant.styles['section-hero']?.backgroundColor ||
    variant.styles.header?.backgroundColor ||
    variant.styles.body?.backgroundColor ||
    '#202e29'
  const accentColor = variant.accent || '#e6f66a'

  if (normHex(variant.accent) && normHex(variant.accent) !== normHex(other.accent)) {
    diffs.push(`Accent ${variant.accent}`)
  }

  const varHeroBg = normHex(variant.styles['section-hero']?.backgroundColor)
  const othHeroBg = normHex(other.styles['section-hero']?.backgroundColor)
  if (varHeroBg && varHeroBg !== othHeroBg) {
    diffs.push(`Hero ${variant.styles['section-hero']?.backgroundColor}`)
  } else {
    const varBodyBg = normHex(variant.styles.body?.backgroundColor)
    const othBodyBg = normHex(other.styles.body?.backgroundColor)
    if (varBodyBg && varBodyBg !== othBodyBg) {
      diffs.push(`Surface ${variant.styles.body?.backgroundColor}`)
    }
  }

  if (Boolean(variant.compact) !== Boolean(other.compact)) {
    diffs.push(variant.compact ? 'Compact spacing' : 'Airy spacing')
  }

  const varSections = new Set(variant.sections)
  const othSections = new Set(other.sections)
  for (const s of variant.sections) {
    if (!othSections.has(s)) {
      diffs.push(`+${SECTION_LABELS[s] || s}`)
    }
  }
  for (const s of other.sections) {
    if (!varSections.has(s)) {
      diffs.push(`−${SECTION_LABELS[s] || s}`)
    }
  }

  const varPages = (variant.pages ?? []).map(p => p.name)
  const othPages = new Set((other.pages ?? []).map(p => p.name))
  for (const p of varPages) {
    if (!othPages.has(p)) diffs.push(`+${p} page`)
  }

  if (variant.title !== other.title) {
    diffs.push('Alt headline')
  } else if (variant.subtitle !== other.subtitle) {
    diffs.push('Alt subtitle')
  }

  if (variant.textOverrides['hero-cta'] !== other.textOverrides['hero-cta']) {
    diffs.push('Alt CTA')
  }

  let styleDeltaCount = 0
  const allStyleKeys = new Set([...Object.keys(variant.styles), ...Object.keys(other.styles)])
  for (const key of allStyleKeys) {
    if (key === 'section-hero' || key === 'body' || key === 'header' || key === 'footer') continue
    if (JSON.stringify(variant.styles[key] ?? {}) !== JSON.stringify(other.styles[key] ?? {})) {
      styleDeltaCount++
    }
  }
  if (styleDeltaCount > 0) {
    diffs.push(`${styleDeltaCount} style tweak${styleDeltaCount === 1 ? '' : 's'}`)
  }

  if (diffs.length === 0) {
    diffs.push('Baseline option')
  }

  return {
    surfaceColor,
    accentColor,
    items: diffs.slice(0, maxItems),
  }
}
