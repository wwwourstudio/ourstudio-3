import {normalizeSite,type Site,type SitePage,type SectionId} from '../builderData'
import {pageTextOverride} from '../pageTextOverrides'

export function createDependencyContext(rawSite:Site){
  const site = normalizeSite(rawSite)
  const pages = site.pages ?? []
  const localPreview=site.sourceKind==='axiom.local-preview.v2'
  const populatedDraftGrid=localPreview&&Boolean(site.previewComposition)&&site.previewGraph?.some(n=>n.id==='preview-grid-layout')
  const ownerText=site.sourceKind==='axiom.local-text-site.v1'||localPreview||site.buildPhase==='awaiting-homepage-ab'||Boolean(site.buildPlan)
  const textFor = (id: string, fallback: string,pageId?:string) => pageTextOverride(site.textOverrides,pageId,id)??site.textOverrides[id] ?? (ownerText ? id==='hero-title'?site.title:id==='hero-subtitle'?site.subtitle:'' : fallback)

  const txt=(id:string,fallback:string)=>textFor(id,fallback)

  // Track duplicate slugs across pages
  const slugCounts = new Map<string, number>()
  for (const p of pages) {
    slugCounts.set(p.slug, (slugCounts.get(p.slug) ?? 0) + 1)
  }
  return {site,pages,localPreview,populatedDraftGrid,ownerText,textFor,txt,slugCounts}
}
export type DependencyContext=ReturnType<typeof createDependencyContext>
export function dependencySectionContext(ctx:DependencyContext,page:SitePage,sec:SectionId){
  const {textFor}=ctx
    const txt=(id:string,fallback:string)=>textFor(id,fallback,page.id)
    const scope = `${page.id}-${sec}`
  return {txt,scope}
}
