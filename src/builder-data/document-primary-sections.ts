import type {SectionRenderContext} from './document-sections'
import {escapeHtml} from './render-style'
import {usesOwnerContent} from './site-model'
import {renderNeoTechnique} from '../neoTechnique'
import {renderPreviewArtwork} from '../initialPreviewArt'
import {renderDraftCollection,renderDraftAboutArtwork} from '../initialPreviewDetails'

export function primaryPageSections({ordered,pageId,site,pages,images,options,localPreview,visualArt,autoHero,heroMotif,heroRowHtml,styleAttr,txt,media,linkAttrs,nextNumber}:SectionRenderContext):Record<'hero'|'journeys'|'about'|'contact',()=>string>{
  return {
      hero: () => `<div data-el="section-hero" data-section-id="hero" class="hero" id="top"${styleAttr(site.styles['section-hero'])}${autoHero?' data-os-contrast-mode="auto"':''}${heroMotif?' data-os-generated-hero="'+heroMotif+'"':''}${site.previewLayout?.cinematic?' data-preview-cinematic="true"':''}>${media('hero-img', images[0], usesOwnerContent(site)?'Website cover image':'Mountain peaks reflected in a dark alpine lake', 'hero-media')}${usesOwnerContent(site)&&!site.mediaOverrides['hero-img']?.src?(site.previewLayout?.cinematic?renderPreviewArtwork(visualArt).replace('viewBox=','preserveAspectRatio="xMidYMid slice" viewBox='):renderPreviewArtwork(visualArt)) :''}${renderNeoTechnique(site,pageId)}<div data-el="hero-copy" class="hero-copy"${styleAttr(site.styles['hero-copy'])}>${site.heroOrder.map(id => heroRowHtml[id]()).join('')}</div></div>`,
      journeys: () => {
        const num = nextNumber()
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
        const num = nextNumber()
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
  }
}
