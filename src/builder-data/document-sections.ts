import type {Site,ElementStyle,SitePage,SectionId,HeroBlockId} from './site-types'
import type {DocumentRenderOptions} from './document-context'
import {escapeHtml} from './render-style'
import {pageTextOverride} from '../pageTextOverrides'
import {inheritedPreviewHeroText} from '../previewHeroRoles'
import type {derivePreviewArt} from '../initialPreviewArt'
import {primaryPageSections} from './document-primary-sections'
import {secondaryPageSections} from './document-secondary-sections'

type BaseContext={site:Site;pages:SitePage[];images:string[];options?:DocumentRenderOptions;localPreview:boolean;visualArt:ReturnType<typeof derivePreviewArt>|undefined;autoHero:boolean;heroMotif:string|null;styleAttr:(style?:ElementStyle,extra?:string)=>string;textFor:(id:string,fallback:string,pageId?:string)=>string;txt:(id:string,fallback:string)=>string;media:(id:string,fallbackSrc:string,alt:string,className?:string)=>string;linkAttrs:(elId:string,fallbackHref:string,fallbackPageId?:string)=>string}
export type SectionRenderContext=BaseContext&{ordered:SectionId[];pageId:string;heroRowHtml:Record<HeroBlockId,()=>string>;nextNumber:()=>string}
export function createPageSectionRenderer(context:BaseContext){
  const {site,styleAttr,txt,linkAttrs,localPreview,textFor}=context
  const heroRowHtml: Record<HeroBlockId, () => string> = {
    kicker: () => `<p data-el="hero-kicker" data-hero-row="kicker" class="kicker"${styleAttr(inheritedPreviewHeroText(site,'hero-kicker'))}>${escapeHtml(txt('hero-kicker', 'The outdoors is calling'))}</p>`,
    title: () => `<h1 data-el="hero-title" data-hero-row="title"${styleAttr(site.styles['hero-title'])}>${escapeHtml(txt('hero-title', site.title))}</h1>`,
    subtitle: () => `<p data-el="hero-subtitle" data-hero-row="subtitle" class="intro"${styleAttr(inheritedPreviewHeroText(site,'hero-subtitle'))}>${escapeHtml(txt('hero-subtitle', site.subtitle))}</p>`,
    cta: () => `<a data-el="hero-cta" data-hero-row="cta" class="cta" ${linkAttrs('hero-cta', '#journeys')}${styleAttr(site.styles['hero-cta'])}>${escapeHtml(txt('hero-cta', 'Explore journeys'))} <span class="arrow" aria-hidden="true">↗</span></a>`,
  }

  const renderPageSections = (ordered: SectionId[],pageId:string) => {
    const txt=(id:string,fallback:string)=>{const value=textFor(id,fallback,pageId);return localPreview&&pageId==='services'&&id==='about-body'&&!pageTextOverride(site.textOverrides,pageId,id)?'Service details are pending. Add the approved offerings, scope and inquiry details before publication.':value}
    let sectionIndex = 0
    const nextNumber=()=>String(++sectionIndex).padStart(2,'0')
    const sectionContext:SectionRenderContext={...context,ordered,pageId,heroRowHtml,txt,nextNumber}
    const blocks={...primaryPageSections(sectionContext),...secondaryPageSections(sectionContext)}
    return ordered.map(id => blocks[id]()).join('\n  ')
  }
  return renderPageSections
}
