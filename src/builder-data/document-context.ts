import {renderComponentPlacement,validComponentPlacement} from '../dojoComponentGraph'
import {renderNeoTechnique} from '../neoTechnique'
import {pageTextOverride} from '../pageTextOverrides'
import {renderLocalPreviewMark,renderDraftCollection,renderDraftAboutArtwork} from '../initialPreviewDetails'
import {OWNER_LOCAL_ONLY} from '../localOnlyMode'
import {renderPreviewArtwork,derivePreviewArt,validPreviewArt} from '../initialPreviewArt'
import {previewStarterCopy} from '../previewStarterCopy'
import {automaticPreviewHero,inheritedPreviewHeroText} from '../previewHeroRoles'
import {resolveBrandTokens,validBrandWeight} from '../branding'
import {getElementFontImportRule} from '../googleFonts'
import {getLogoFont,renderSiteLogoHtml} from '../logoStudio'
import {renderModulePageHtml} from '../site-modules/renderer'
import type {Site,ElementStyle,SitePage,SectionId,HeroBlockId} from './site-types'
import {normalizeSite,getActivePage,usesOwnerContent} from './site-model'
import {defaultPages,defaultPricing,defaultTestimonials,defaultFaq} from './site-defaults'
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

  const heroRowHtml: Record<HeroBlockId, () => string> = {
    kicker: () => `<p data-el="hero-kicker" data-hero-row="kicker" class="kicker"${styleAttr(inheritedPreviewHeroText(site,'hero-kicker'))}>${escapeHtml(txt('hero-kicker', 'The outdoors is calling'))}</p>`,
    title: () => `<h1 data-el="hero-title" data-hero-row="title"${styleAttr(site.styles['hero-title'])}>${escapeHtml(txt('hero-title', site.title))}</h1>`,
    subtitle: () => `<p data-el="hero-subtitle" data-hero-row="subtitle" class="intro"${styleAttr(inheritedPreviewHeroText(site,'hero-subtitle'))}>${escapeHtml(txt('hero-subtitle', site.subtitle))}</p>`,
    cta: () => `<a data-el="hero-cta" data-hero-row="cta" class="cta" ${linkAttrs('hero-cta', '#journeys')}${styleAttr(site.styles['hero-cta'])}>${escapeHtml(txt('hero-cta', 'Explore journeys'))} <span class="arrow" aria-hidden="true">↗</span></a>`,
  }

  const renderPageSections = (ordered: SectionId[],pageId:string) => {
    const txt=(id:string,fallback:string)=>{const value=textFor(id,fallback,pageId);return localPreview&&pageId==='services'&&id==='about-body'&&!pageTextOverride(site.textOverrides,pageId,id)?'Service details are pending. Add the approved offerings, scope and inquiry details before publication.':value}
    let sectionIndex = 0
    const blocks: Record<SectionId, () => string> = {
      hero: () => `<div data-el="section-hero" data-section-id="hero" class="hero" id="top"${styleAttr(site.styles['section-hero'])}${autoHero?' data-os-contrast-mode="auto"':''}${heroMotif?' data-os-generated-hero="'+heroMotif+'"':''}${site.previewLayout?.cinematic?' data-preview-cinematic="true"':''}>${media('hero-img', images[0], usesOwnerContent(site)?'Website cover image':'Mountain peaks reflected in a dark alpine lake', 'hero-media')}${usesOwnerContent(site)&&!site.mediaOverrides['hero-img']?.src?(site.previewLayout?.cinematic?renderPreviewArtwork(visualArt).replace('viewBox=','preserveAspectRatio="xMidYMid slice" viewBox='):renderPreviewArtwork(visualArt)) :''}${renderNeoTechnique(site,pageId)}<div data-el="hero-copy" class="hero-copy"${styleAttr(site.styles['hero-copy'])}>${site.heroOrder.map(id => heroRowHtml[id]()).join('')}</div></div>`,
      journeys: () => {
        sectionIndex += 1
        const num = String(sectionIndex).padStart(2, '0')
        const gridStyle = site.styles['journeys-grid']
        const draftGrid=localPreview&&!site.journeys.length
        const compactDraft=pageId==='home'&&pages.length>1
        const collectionPage=pages.find(p=>p.id!=='home'&&p.sections.includes('journeys'))
        const draftGridLink=compactDraft&&collectionPage?`<a class="all" data-el="journeys-all" ${linkAttrs('journeys-all','#trip-list',collectionPage.id)}>View full collection <span aria-hidden="true">↗</span></a>`:''

        const cardsHtml = site.journeys
          .map((trip, i) => {
            const cardId = `card-${trip.id}`
            const imgSrc = images[trip.imageIndex] ?? images[1]
            return `<details data-el="${cardId}" data-card-index="${i}"${styleAttr(site.styles[cardId])}${options?.editMode ? ' open' : ''}><summary>${media(`${cardId}-img`, imgSrc, trip.alt)}<span class="card-copy"><small data-el="${cardId}-place"${styleAttr(site.styles[`${cardId}-place`])}>${escapeHtml(txt(`${cardId}-place`, trip.place))}</small><strong data-el="${cardId}-name"${styleAttr(site.styles[`${cardId}-name`])}>${escapeHtml(txt(`${cardId}-name`, trip.name))}</strong><span data-el="${cardId}-details"${styleAttr(site.styles[`${cardId}-details`])}>${escapeHtml(txt(`${cardId}-details`, trip.details))}</span> <span aria-hidden="true">+</span></span></summary><p data-el="${cardId}-body" class="details"${styleAttr(site.styles[`${cardId}-body`])}>${escapeHtml(txt(`${cardId}-body`, trip.body))}</p></details>`
          })
          .join('')
        return `<section data-el="section-journeys" data-section-id="journeys" id="journeys"${styleAttr(site.styles['section-journeys'])}><div data-el="journeys-head" class="section-head"${styleAttr(site.styles['journeys-head'])}><div><div data-el="journeys-label" class="section-label"${styleAttr(site.styles['journeys-label'])}>${escapeHtml(txt('journeys-label', `${num} / THE JOURNEYS`))}</div><h2 data-el="journeys-title"${styleAttr(site.styles['journeys-title'])}>${escapeHtml(txt('journeys-title', 'Out of the ordinary.'))}</h2></div>${draftGrid?draftGridLink:`<a data-el="journeys-all" class="all" ${linkAttrs('journeys-all', '#trip-list')}${styleAttr(site.styles['journeys-all'])}>${escapeHtml(txt('journeys-all', 'All trips'))} <span aria-hidden="true">↗</span></a>`}</div><div data-el="journeys-grid" class="${draftGrid?'os-draft-collection-wrapper':'cards'}" id="trip-list"${styleAttr(gridStyle)}>${draftGrid?renderDraftCollection(site,compactDraft,pageId):cardsHtml}</div></section>`
      },
      about: () => {
        sectionIndex += 1
        const num = String(sectionIndex).padStart(2, '0')
        const aboutCopy=`<div data-el="about-label" class="section-label"${styleAttr(site.styles['about-label'])}>${escapeHtml(txt('about-label', `${num} / OUR STORY`))}</div><h2 data-el="about-title"${styleAttr(site.styles['about-title'])}>${escapeHtml(txt('about-title', 'Made for the long way home.'))}</h2><p data-el="about-body"${styleAttr(site.styles['about-body'])}>${escapeHtml(txt('about-body', 'Northline brings curious people together for small-group journeys led by local guides. Expect good company, wild landscapes, and time to take it all in.'))}</p>`
        const contactPage=pages.find(p=>p.id!=='home'&&p.sections.includes('contact'))
        const contactLink=contactPage?`<a class="all" ${linkAttrs('about-cta','#contact-details',contactPage.id)}>Contact <span aria-hidden="true">↗</span></a>`:ordered.includes('contact')?`<a class="all" ${linkAttrs('about-cta','#contact-details')}>Contact <span aria-hidden="true">↗</span></a>`:''
        return `<section data-el="section-about" data-section-id="about" id="about"${styleAttr(site.styles['section-about'])}>${localPreview?`<div class="os-draft-about-layout"><div>${aboutCopy}${contactLink}</div>${renderDraftAboutArtwork(site)}</div>`:aboutCopy}</section>`
      },
      contact: () => {
        const contactTitle=`<h2 data-el="contact-title"${styleAttr(site.styles['contact-title'])}>${escapeHtml(txt('contact-title','Contact'))}</h2>`
        const contactCopy=`<p data-el="contact-body"${styleAttr(site.styles['contact-body'],'overflow-wrap:anywhere;')}>${escapeHtml(txt('contact-body',''))}</p>`
        const galleryPage=pages.find(p=>p.id!=='home'&&p.sections.includes('journeys'))
        const backLink=`<a class="all" ${galleryPage?linkAttrs('contact-back','#journeys',galleryPage.id):linkAttrs('contact-back','#top',pages[0].id)}>${galleryPage?'Back to the collection':'Back to Home'} <span aria-hidden="true">↗</span></a>`
        return `<section data-el="section-contact" data-section-id="contact" id="contact-details"${styleAttr(site.styles['section-contact'])}>${localPreview?`<div class="os-draft-inquiry"><div><div class="section-label">Inquiries</div>${contactTitle}</div><div class="os-draft-inquiry-card">${contactCopy}${backLink}</div></div>`:`${contactTitle}${contactCopy}`}</section>`
      },
      pricing: () => {
        sectionIndex += 1
        const num = String(sectionIndex).padStart(2, '0')
        const plans = site.pricing ?? defaultPricing
        const plansHtml = plans
          .map(plan => {
            const planId = `plan-${plan.id}`
            const feats = plan.features.map(f => `<li><span class="dot" aria-hidden="true"></span>${escapeHtml(f)}</li>`).join('')
            return `<article data-el="${planId}" class="plan-card${plan.highlighted ? ' plan-featured' : ''}"${styleAttr(site.styles[planId])}>
              <div class="plan-top"><strong data-el="${planId}-name"${styleAttr(site.styles[`${planId}-name`])}>${escapeHtml(txt(`${planId}-name`, plan.name))}</strong>${plan.highlighted ? `<span class="plan-badge">Popular</span>` : ''}</div>
              <div class="plan-price"><span data-el="${planId}-price"${styleAttr(site.styles[`${planId}-price`])}>${escapeHtml(txt(`${planId}-price`, plan.price))}</span><small>${escapeHtml(plan.cadence)}</small></div>
              <p data-el="${planId}-desc" class="plan-desc"${styleAttr(site.styles[`${planId}-desc`])}>${escapeHtml(txt(`${planId}-desc`, plan.description))}</p>
              <ul class="plan-list">${feats}</ul>
              <a data-el="${planId}-cta" class="plan-cta" ${linkAttrs(`${planId}-cta`, '#contact')}${styleAttr(site.styles[`${planId}-cta`])}>${escapeHtml(txt(`${planId}-cta`, plan.cta))} <span aria-hidden="true">↗</span></a>
            </article>`
          })
          .join('')
        return `<section data-el="section-pricing" data-section-id="pricing" id="pricing"${styleAttr(site.styles['section-pricing'])}><div class="section-head"><div><div data-el="pricing-label" class="section-label"${styleAttr(site.styles['pricing-label'])}>${escapeHtml(txt('pricing-label', `${num} / PRICING`))}</div><h2 data-el="pricing-title"${styleAttr(site.styles['pricing-title'])}>${escapeHtml(txt('pricing-title', 'Clear rates, zero surprises.'))}</h2><p data-el="pricing-subtitle" class="sub"${styleAttr(site.styles['pricing-subtitle'])}>${escapeHtml(txt('pricing-subtitle', 'Every tier includes certified local guides, curated routes, and small-group pacing.'))}</p></div></div><div data-el="pricing-grid" class="plans"${styleAttr(site.styles['pricing-grid'])}>${plansHtml}</div></section>`
      },
      testimonials: () => {
        sectionIndex += 1
        const num = String(sectionIndex).padStart(2, '0')
        const items = site.testimonials ?? defaultTestimonials
        const html = items
          .map(item => {
            const tid = `testimonial-${item.id}`
            return `<blockquote data-el="${tid}" class="quote-card"${styleAttr(site.styles[tid])}><p data-el="${tid}-quote"${styleAttr(site.styles[`${tid}-quote`])}>“${escapeHtml(txt(`${tid}-quote`, item.quote))}”</p><footer><strong data-el="${tid}-author"${styleAttr(site.styles[`${tid}-author`])}>${escapeHtml(txt(`${tid}-author`, item.author))}</strong><span data-el="${tid}-role"${styleAttr(site.styles[`${tid}-role`])}>${escapeHtml(txt(`${tid}-role`, item.role))}</span></footer></blockquote>`
          })
          .join('')
        return `<section data-el="section-testimonials" data-section-id="testimonials" id="testimonials"${styleAttr(site.styles['section-testimonials'])}><div data-el="testimonials-label" class="section-label"${styleAttr(site.styles['testimonials-label'])}>${escapeHtml(txt('testimonials-label', `${num} / FIELD NOTES`))}</div><h2 data-el="testimonials-title"${styleAttr(site.styles['testimonials-title'])}>${escapeHtml(txt('testimonials-title', 'Stories from the trail.'))}</h2><div data-el="testimonials-grid" class="quotes"${styleAttr(site.styles['testimonials-grid'])}>${html}</div></section>`
      },
      faq: () => {
        sectionIndex += 1
        const num = String(sectionIndex).padStart(2, '0')
        const items = site.faq ?? defaultFaq
        const html = items
          .map((item, idx) => {
            const fid = `faq-item-${item.id}`
            return `<details data-el="${fid}" class="faq-item"${idx === 0 || options?.editMode ? ' open' : ''}${styleAttr(site.styles[fid])}><summary><span data-el="${fid}-q"${styleAttr(site.styles[`${fid}-q`])}>${escapeHtml(txt(`${fid}-q`, item.question))}</span><span aria-hidden="true">+</span></summary><p data-el="${fid}-a" class="details"${styleAttr(site.styles[`${fid}-a`])}>${escapeHtml(txt(`${fid}-a`, item.answer))}</p></details>`
          })
          .join('')
        return `<section data-el="section-faq" data-section-id="faq" id="faq"${styleAttr(site.styles['section-faq'])}><div data-el="faq-label" class="section-label"${styleAttr(site.styles['faq-label'])}>${escapeHtml(txt('faq-label', `${num} / FAQ`))}</div><h2 data-el="faq-title"${styleAttr(site.styles['faq-title'])}>${escapeHtml(txt('faq-title', 'Good to know before you go.'))}</h2><div data-el="faq-list" class="faq-list"${styleAttr(site.styles['faq-list'])}>${html}</div></section>`
      },
    }
    return ordered.map(id => blocks[id]()).join('\n  ')
  }

  const colorFor = (style?: ElementStyle) =>
    style?.contrastMode ? undefined : style?.color ?? (style?.backgroundColor ? getReadableTextColor(style.backgroundColor) : undefined)
  const bodyColor = colorFor(site.styles.body)
  const mainColor = colorFor(site.styles.main)
  const headerColor = colorFor(site.styles.header)
  const journeysColor = colorFor(site.styles['section-journeys']) ?? mainColor ?? bodyColor
  const contactColor = colorFor(site.styles['section-contact']) ?? mainColor ?? bodyColor
  const aboutColor = colorFor(site.styles['section-about']) ?? mainColor ?? bodyColor
  const pricingColor = colorFor(site.styles['section-pricing']) ?? mainColor ?? bodyColor
  const testimonialsColor = colorFor(site.styles['section-testimonials']) ?? mainColor ?? bodyColor
  const faqColor = colorFor(site.styles['section-faq']) ?? mainColor ?? bodyColor
  const heroColor = colorFor(site.styles['section-hero'])

  const cascadeRules = [
    headerColor ? `header nav a{color:${headerColor}}` : '',
    journeysColor ? `[data-section-id=journeys] .section-label,[data-section-id=journeys] h2,[data-section-id=journeys] .all{color:${journeysColor}}` : '',
    aboutColor ? `[data-section-id=about] .section-label,[data-section-id=about] h2,[data-section-id=about] p{color:${aboutColor}}` : '',
    contactColor ? `[data-section-id=contact] h2,[data-section-id=contact] p{color:${contactColor}}` : '',
    pricingColor ? `#pricing .section-label,#pricing h2,#pricing .sub{color:${pricingColor}}` : '',
    testimonialsColor ? `#testimonials .section-label,#testimonials h2{color:${testimonialsColor}}` : '',
    faqColor ? `#faq .section-label,#faq h2{color:${faqColor}}` : '',
    heroColor ? `.hero .kicker,.hero h1,.hero .intro{color:${heroColor}}` : '',
  ].filter(Boolean).join('')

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

  const navScript = options?.exportMultiPage
    ? `<script>(function(){const pages=Array.from(document.querySelectorAll('[data-export-page]'));const links=Array.from(document.querySelectorAll('[data-page-link]'));let active=pages.find(p=>p.style.display!=='none')||pages[0];function anchor(id){const scope=active||document;return Array.from(scope.querySelectorAll('[id],[data-export-anchor]')).find(el=>el.id===id||el.dataset.exportAnchor===id)||Array.from(document.querySelectorAll('header[id],footer[id]')).find(el=>el.id===id);}function scroll(id){if(id==='top'){window.scrollTo(0,0);return true;}const target=anchor(id);if(!target)return false;target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return true;}function show(id,section){active=pages.find(p=>p.dataset.exportPage===id)||active;pages.forEach(p=>p.style.display=p===active?'block':'none');links.forEach(a=>{const selected=a.dataset.pageLink===active?.dataset.exportPage;a.classList.toggle('active-nav',selected);if(a.closest('nav')){if(selected)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}});if(!section||!scroll(section))window.scrollTo(0,0);}function readHash(){const hash=location.hash.slice(1);if(hash.startsWith('page-')){const slug=hash.slice(5);const hit=pages.find(p=>p.dataset.exportSlug===slug);if(hit){show(hit.dataset.exportPage);return;}}if(hash)scroll(hash);}document.addEventListener('click',e=>{const pl=e.target&&e.target.closest?e.target.closest('[data-page-link]'):null;if(pl){e.preventDefault();show(pl.dataset.pageLink);const href=pl.getAttribute('href');if(href&&location.hash!==href)history.pushState(null,'',href);return;}const al=e.target&&e.target.closest?e.target.closest('[data-anchor-link],a[href^="#"]'):null;if(al){const href=al.getAttribute('href')||'';if(!href.startsWith('#')||href.startsWith('#page-'))return;const id=href.slice(1);if(scroll(id))e.preventDefault();}});window.addEventListener('hashchange',readHash);window.addEventListener('popstate',function(){if(!location.hash){show(pages[0]?.dataset.exportPage);return;}readHash();});readHash();})();</script>`
    : `<script>(function(){document.addEventListener('click',function(e){if(document.body.dataset.osEditing==='true')return;var raw=e.target;var node=raw&&raw.nodeType===1?raw:(raw&&raw.parentElement?raw.parentElement:null);if(!node||!node.closest)return;var pl=node.closest('[data-page-link]');if(pl){e.preventDefault();var pid=pl.getAttribute('data-page-link');if(pid)parent.postMessage({type:'os-navigate-page',pageId:pid},'*');return;}var a=node.closest('a[href]');if(!a)return;var href=a.getAttribute('href')||'';var lower=href.toLowerCase();if(${OWNER_LOCAL_ONLY}&&!href.startsWith('#')){e.preventDefault();return;}if(a.hasAttribute('data-ext-link')||lower.indexOf('http://')===0||lower.indexOf('https://')===0||lower.indexOf('mailto:')===0||lower.indexOf('tel:')===0){return;}if(href.startsWith('#page-')){e.preventDefault();parent.postMessage({type:'os-navigate-page-slug',slug:href.slice(6)},'*');return;}if(href.startsWith('#')){var id=href.slice(1);if(id==='top'){e.preventDefault();window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return;}var target=document.getElementById(id);if(target){e.preventDefault();target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return;}e.preventDefault();parent.postMessage({type:'os-navigate-section',sectionId:id},'*');}},true);document.addEventListener('contextmenu',function(e){if(document.body.dataset.osEditing==='true')return;var raw=e.target;var node=raw&&raw.nodeType===1?raw:(raw&&raw.parentElement?raw.parentElement:null);var el=node&&node.closest?node.closest('[data-el]'):null;if(!el)return;var id=el.getAttribute('data-el');if(!id)return;e.preventDefault();parent.postMessage({type:'os-context-menu-browse',id:id,tag:(el.tagName||'div').toLowerCase(),label:el.getAttribute('data-label')||id,kind:(el.tagName==='IMG'||el.tagName==='VIDEO')?'media':(/^(H1|H2|H3|H4|P|A|BUTTON|SPAN|SMALL|STRONG|BLOCKQUOTE|SUMMARY)$/.test(el.tagName)?'text':'container'),text:(el.innerText||'').trim().slice(0,220),src:(el.getAttribute&&el.getAttribute('src'))||'',mediaKind:el.tagName==='VIDEO'?'video':(el.tagName==='IMG'?'image':undefined),clientX:e.clientX,clientY:e.clientY},'*');});})();</script>`

  // One canonical nav: the mobile control reveals the same links used on desktop.
  const mobileNavScript = '<script>(function(){const button=document.getElementById("os-mobile-nav-toggle");const menu=document.getElementById("os-site-nav");if(!button||!menu)return;const small=matchMedia("(max-width:920px)");function setOpen(open){button.setAttribute("aria-expanded",String(open));menu.dataset.mobileOpen=String(open);}function close(focus){if(button.getAttribute("aria-expanded")!=="true")return;setOpen(false);if(focus)button.focus();}button.addEventListener("click",function(e){e.stopPropagation();setOpen(button.getAttribute("aria-expanded")!=="true");});button.addEventListener("pointerdown",e=>e.stopPropagation());menu.addEventListener("click",function(e){if(small.matches&&e.target.closest("a"))close(true);});document.addEventListener("keydown",function(e){if(e.key==="Escape"&&button.getAttribute("aria-expanded")==="true"){e.preventDefault();e.stopPropagation();close(true);}},true);document.addEventListener("pointerdown",function(e){if(!menu.contains(e.target)&&!button.contains(e.target))close(false);});small.addEventListener("change",function(){close(false);});})();</script>'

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
