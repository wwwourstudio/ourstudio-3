import type {ElementStyle,Site,SitePage} from '../builderData'
import type {SiteModule} from './types'
import {normalizeModule,countModuleDependencies} from './model'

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
