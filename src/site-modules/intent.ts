import type {Site} from '../builderData'
import type {SiteModule,ModuleType} from './types'
import {normalizeModule} from './model'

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
