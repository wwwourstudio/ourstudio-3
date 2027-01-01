import {documentColorCascade} from './document-color-cascade'
import {createPageSectionRenderer} from './document-sections'
import {documentNavigationScripts} from './document-navigation-scripts'
import {renderComponentPlacement,validComponentPlacement} from '../dojoComponentGraph'
import {pageTextOverride} from '../pageTextOverrides'
import {renderLocalPreviewMark} from '../initialPreviewDetails'
import {derivePreviewArt,validPreviewArt} from '../initialPreviewArt'
import {previewStarterCopy} from '../previewStarterCopy'
import {automaticPreviewHero} from '../previewHeroRoles'
import {resolveBrandTokens,validBrandWeight} from '../branding'
import {getElementFontImportRule} from '../googleFonts'
import {getLogoFont,renderSiteLogoHtml} from '../logoStudio'
import {renderModulePageHtml} from '../site-modules/renderer'
import type {Site,ElementStyle,SitePage} from './site-types'
import {normalizeSite,getActivePage,usesOwnerContent} from './site-model'
import {defaultPages} from './site-defaults'
import {escapeHtml,renderStyleAttr,getReadableTextColor} from './render-style'

export type DocumentRenderOptions = {
    editMode?: boolean
    selectedId?: string | null
    selectedIds?: string[]
    exportMultiPage?: boolean
    /** Static DOM/CSS only, for the isolated nonce-authenticated geometry verifier. */
    scriptlessGeometry?: true
    abSpotlightIds?: string[]
    initialScrollY?: number
    localMotionPreview?: boolean
    localPeelPreview?: boolean
}

export function prepareDocumentContext(rawSite:Site, images:string[], options?:DocumentRenderOptions) {
  const site = normalizeSite(rawSite)
  const autoHero=automaticPreviewHero(site)
  const heroMotif=site.sourceKind==='axiom.local-preview.v2'&&!site.mediaOverrides['hero-img']?(validPreviewArt(site.previewArt)?site.previewArt.motif:'plain'):null
  const contextual = autoHero || !options?.exportMultiPage || Object.values(site.styles).some(style => ['auto','light','dark'].includes(style?.contrastMode ?? ''))
  const styleAttr = (style?: ElementStyle, extra = '') => renderStyleAttr(style, extra, contextual)
  const pages = site.pages ?? defaultPages
  const activePage = getActivePage(site)
  const localPreview = site.sourceKind==='axiom.local-preview.v2'
  const generatedPreviewMark=localPreview&&(!site.previewComposition||site.previewGraph?.some(node=>node.id==='preview-mark'))
  const typography=resolveBrandTokens(site,'#000000')
  const artTypography={family:site.branding?.displayFont||site.branding?.displayFontName?'var(--brand-display-font)':undefined,weight:validBrandWeight(site.branding?.displayWeight)||site.branding?.displayFont||site.branding?.displayFontName?typography.displayWeight:undefined,scale:site.branding?.displayScale}
  const renderedBody=site.sourceKind==='axiom.local-preview.v2'&&(site.branding?.displayFont||site.branding?.bodyFontName)&&site.styles.body?.fontFamily==='Arial, sans-serif'?{...site.styles.body,fontFamily:undefined}:site.styles.body
  const visualArt=site.previewArt??(site.buildPhase==='awaiting-homepage-ab'&&site.buildPlan?derivePreviewArt(site.buildPlan.originalPrompt):undefined)
  const localMotion=localPreview&&options?.localMotionPreview===true&&!options.exportMultiPage
  const localPeel=localPreview&&options?.localPeelPreview===true&&!options.exportMultiPage
  // Unknown business facts stay empty in SiteState and remain exact chat questions.
  // Only neutral, intent-derived navigation copy is shown while they are unanswered.
  const previewHeading=(site.textOverrides['journeys-title']|| (visualArt?.graphic==='health'?'Healthcare':site.dojoIntent?.kind==='app'?'Workspace':site.dojoIntent?.requested.includes('services')?'Services':'Welcome'))
  const previewPlaceholders:Record<string,string>={brand:'Website','hero-title':previewHeading,'footer-brand':'Website'}
  const textFor = (id: string, fallback: string,pageId?:string) => {
    const value=pageTextOverride(site.textOverrides,pageId,id)??site.textOverrides[id] ?? (usesOwnerContent(site) ? id.startsWith('nav-page-')?fallback:id==='hero-title'?site.title:id==='hero-subtitle'?site.subtitle:'' : fallback)
    if(localPreview&&id==='journeys-label'&&value==='Add approved content')return 'Overview'
    return localPreview && !value ? previewStarterCopy(site,id)??previewPlaceholders[id]??'' : value
  }
  const txt=(id:string,fallback:string)=>textFor(id,fallback)
  const media = (id: string, fallbackSrc: string, alt: string, className = '') => {
    const ov = site.mediaOverrides[id]
    if (usesOwnerContent(site) && !ov?.src) return ''
    const src = ov?.src || fallbackSrc
    const cls = className ? ` class="${className}"` : ''
    if (ov?.kind === 'video') {
      const scrub=site.styles[id]?.animation?.scroll==='scroll-video'||(id==='hero-img'&&site.styles['section-hero']?.animation?.scroll==='scroll-video')
      const poster=ov.poster&&/^(?:data:image\/(?:png|jpeg|webp);base64,|https?:\/\/|\/)/i.test(ov.poster)?` poster="${escapeHtml(ov.poster)}"`:''
      return `<video data-el="${id}" src="${escapeHtml(src)}"${cls}${styleAttr(site.styles[id])}${poster} ${scrub?'muted playsinline preload="metadata"':'autoplay muted loop playsinline'} aria-label="${escapeHtml(alt)}"></video>`
    }
    return `<img data-el="${id}" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"${cls}${styleAttr(site.styles[id])}>`
  }

  const ctaTextColor = getReadableTextColor(site.accent)

  const linkAttrs = (elId: string, fallbackHref: string, fallbackPageId?: string): string => {
    const raw = (site.linkOverrides?.[elId] ?? '').trim()
    if (raw) {
      if (raw.startsWith('page:')) {
        const pid = raw.slice(5)
        const target = pages.find(p => p.id === pid)
        if (target) return `href="#page-${escapeHtml(target.slug)}" data-page-link="${escapeHtml(target.id)}"`
      }
      if (raw.startsWith('#page-')) {
        const slug = raw.slice(6)
        const target = pages.find(p => p.slug === slug)
        if (target) return `href="#page-${escapeHtml(target.slug)}" data-page-link="${escapeHtml(target.id)}"`
      }
      if (raw.startsWith('#')) {
        return `href="${escapeHtml(raw)}" data-anchor-link="${escapeHtml(raw.slice(1))}"`
      }
      if (/^(mailto:|tel:)/i.test(raw)) {
        return `href="${escapeHtml(raw)}" data-ext-link="1"`
      }
      const normalizedUrl = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
      return `href="${escapeHtml(normalizedUrl)}" target="_blank" rel="noopener noreferrer" data-ext-link="1"`
    }
    if (fallbackPageId) {
      const target = pages.find(p => p.id === fallbackPageId)
      if (target) return `href="#page-${escapeHtml(target.slug)}" data-page-link="${escapeHtml(target.id)}"`
    }
    if (fallbackHref.startsWith('#')) {
      return `href="${escapeHtml(fallbackHref)}" data-anchor-link="${escapeHtml(fallbackHref.slice(1))}"`
    }
    return `href="${escapeHtml(fallbackHref)}"`
  }

  const renderPageSections=createPageSectionRenderer({site,pages,images,options,localPreview,visualArt,autoHero,heroMotif,styleAttr,textFor,txt,media,linkAttrs})

  const cascadeRules=documentColorCascade(site)

  const hasAnimations = Object.values(site.styles).some(s => {
    const a = s?.animation
    return Boolean(a && ((a.scroll && a.scroll !== 'none') || (a.hover && a.hover !== 'none') || (a.shader && a.shader !== 'none')))
  })
  const includeMotion = Boolean(options?.editMode || hasAnimations)

  const logoFontImport =
    site.logo && site.logo.kind === 'custom' && site.logo.font !== 'manrope'
      ? `@import url('https://fonts.googleapis.com/css2?family=${getLogoFont(site.logo.font).googleParam}&display=swap');`
      : ''
  const elementFontImports = Array.from(
    new Set(
      Object.values(site.styles)
        .map(st => getElementFontImportRule(st?.fontFamily, st?.fontSource))
        .filter(Boolean),
    ),
  ).join('\n  ')
  const headerBrandInner = site.logo
    ? renderSiteLogoHtml(site.logo, 'header')
    : usesOwnerContent(site) || site.branding?.wordmarkOnly ? localPreview?(generatedPreviewMark?renderLocalPreviewMark(site):'')+escapeHtml(txt('brand','')):escapeHtml(site.textOverrides.brand??'') : `<svg width="25" height="21" viewBox="0 0 30 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m1 21 10-16 6 9 4-6 8 13H1Zm6-9 4 2 3-3"/></svg>${escapeHtml(txt('brand', 'NORTHLINE'))}`
  const footerBrandInner = site.logo
    ? renderSiteLogoHtml(site.logo, 'footer')
    : localPreview?(generatedPreviewMark?renderLocalPreviewMark(site):'')+escapeHtml(txt('footer-brand','')):escapeHtml(txt('footer-brand', 'NORTHLINE'))

  const navLinksHtml = pages
    .map(p => {
      const isActive = p.id === activePage.id
      return `<a data-el="nav-page-${escapeHtml(p.id)}" ${linkAttrs(`nav-page-${p.id}`, `#page-${p.slug}`, p.id)} class="${isActive ? 'active-nav' : ''}"${isActive ? ' aria-current="page"' : ''}${styleAttr(site.styles[`nav-page-${p.id}`])}>${escapeHtml(txt(`nav-page-${p.id}`, p.name))}</a>`
    })
    .join('')

  const siteModules = site.modules ?? []
  const moduleById = new Map(siteModules.map(m => [m.id, m]))
  const renderSinglePage = (p: SitePage) => {
    if (p.moduleId && moduleById.has(p.moduleId)) {
      return renderModulePageHtml(moduleById.get(p.moduleId)!, site, images, styleAttr)
    }
    const rendered=renderPageSections(p.sections,p.id)+(site.generatedComponents??[]).filter(c=>validComponentPlacement(c)&&c.pageId===p.id).map(c=>renderComponentPlacement(c,(id,v)=>site.textOverrides[id]??v,id=>styleAttr(site.styles[id]))).join('')
    return options?.exportMultiPage&&Boolean(site.previewComposition)&&p.id!=='home'
      ?rendered.replace(/\sid="(top|journeys|trip-list|about|contact-details|pricing|testimonials|faq)"/g,(_full,id:string)=>` id="${id}--${escapeHtml(p.slug)}" data-export-anchor="${id}"`)
      :rendered
  }

  const mainContentHtml = options?.exportMultiPage
    ? pages
        .map(p => `<div data-export-page="${escapeHtml(p.id)}" data-export-slug="${escapeHtml(p.slug)}" style="display:${p.id === activePage.id ? 'block' : 'none'}">${renderSinglePage(p)}</div>`)
        .join('\n  ')
    : renderSinglePage(activePage)
  const hasModules = siteModules.length > 0

  const {navScript,mobileNavScript}=documentNavigationScripts(options)

  const safeSpotlightIds = (options?.abSpotlightIds ?? []).filter(id => /^[a-z0-9_-]+$/i.test(id))
  const isWholePageSpot = safeSpotlightIds.includes('body') || safeSpotlightIds.includes('main')
  const hasSpotlight = safeSpotlightIds.length > 0 && !isWholePageSpot && !options?.exportMultiPage
  const spotlightCss = ''
  const restoreScrollY =
    typeof options?.initialScrollY === 'number' && options.initialScrollY > 0 && !options?.exportMultiPage
      ? Math.round(options.initialScrollY)
      : 0
  const scrollRestoreScript = restoreScrollY
    ? `<script>(function(){var y=${restoreScrollY};try{window.scrollTo(0,y);}catch(_){}})();</script>`
    : ''
  const spotlightScript = ''
  const baseTransitionCss = options?.exportMultiPage
    ? ''
    : `@media(prefers-reduced-motion:reduce){body.os-ab-focus::after{animation:none!important}}`

  return {site, pages, activePage, options, txt, logoFontImport, elementFontImports, localPreview, ctaTextColor, cascadeRules, hasModules, contextual, baseTransitionCss, spotlightCss, includeMotion, visualArt, artTypography, localMotion, localPeel, hasSpotlight, styleAttr, renderedBody, linkAttrs, headerBrandInner, navLinksHtml, mainContentHtml, footerBrandInner, mobileNavScript, navScript, scrollRestoreScript, spotlightScript}
}
