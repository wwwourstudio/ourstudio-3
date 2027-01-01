import type {SectionRenderContext} from './document-sections'
import {escapeHtml} from './render-style'
import {defaultPricing,defaultTestimonials,defaultFaq} from './site-defaults'

export function secondaryPageSections({site,options,styleAttr,txt,linkAttrs,nextNumber}:SectionRenderContext):Record<'pricing'|'testimonials'|'faq',()=>string>{
  return {
      pricing: () => {
        const num = nextNumber()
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
        const num = nextNumber()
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
        const num = nextNumber()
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
}
