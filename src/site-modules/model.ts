import type {ModuleType,ModuleOwnedKeys,SiteModule} from './types'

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
