import type {FaqModuleData} from './types'
import {escapeHtml,type ModuleRenderContext} from './render-context'

export function renderContentModule({mod,site,prefix,txt,mediaSrc,styleAttrFn,sectionStyle,headHtml,heading,subtitle}:ModuleRenderContext):string{
  if (mod.data.kind === 'newsletter') {
    return `<section data-el="section-${prefix}" class="os-mod-section" data-module-id="${escapeHtml(mod.id)}" data-module-type="newsletter"${sectionStyle}>
      <form class="os-mod-subscribe is-standalone" data-mod-subscribe>
        <div class="section-label">${escapeHtml(mod.name.toUpperCase())}</div>
        <h2 data-el="${prefix}-heading"${styleAttrFn(site.styles[`${prefix}-heading`])}>${heading}</h2>
        <p data-el="${prefix}-subtitle" class="sub"${styleAttrFn(site.styles[`${prefix}-subtitle`])}>${subtitle}</p>
        <div class="os-mod-sub-row">
          <input type="email" required placeholder="${escapeHtml(mod.data.placeholder)}" aria-label="Email address">
          <button type="submit" class="os-mod-btn">${escapeHtml(mod.data.buttonLabel)}</button>
        </div>
        <small style="opacity:.7">${escapeHtml(mod.data.cadence)}</small>
        <span class="os-mod-feedback" data-sub-feedback role="status" aria-live="polite">Preview only — use test details. Subscription delivery is not connected.</span>
      </form>
    </section>`
  }

  if (mod.data.kind === 'pricing') {
    const plansHtml = mod.data.plans
      .map(plan => {
        const pid = `${prefix}-plan-${plan.id}`
        const feats = plan.features.map(f => `<li><span class="dot" aria-hidden="true"></span>${escapeHtml(f)}</li>`).join('')
        return `<article data-el="${pid}" class="plan-card${plan.highlighted ? ' plan-featured' : ''}"${styleAttrFn(site.styles[pid])}>
          <div class="plan-top"><strong data-el="${pid}-name">${escapeHtml(txt(`${pid}-name`, plan.name))}</strong>${plan.highlighted ? '<span class="plan-badge">Popular</span>' : ''}</div>
          <div class="plan-price"><span data-el="${pid}-price">${escapeHtml(txt(`${pid}-price`, plan.price))}</span><small>${escapeHtml(plan.cadence)}</small></div>
          <p class="plan-desc">${escapeHtml(plan.description)}</p>
          <ul class="plan-list">${feats}</ul>
          <a data-el="${pid}-cta" class="plan-cta" href="#contact">${escapeHtml(txt(`${pid}-cta`, plan.cta))} <span aria-hidden="true">↗</span></a>
        </article>`
      })
      .join('')
    return `<section data-el="section-${prefix}" class="os-mod-section" data-module-id="${escapeHtml(mod.id)}" data-module-type="pricing"${sectionStyle}>
      ${headHtml}
      <div data-el="${prefix}-grid" class="plans"${styleAttrFn(site.styles[`${prefix}-grid`])}>${plansHtml}</div>
    </section>`
  }

  // FAQ module
  const faqHtml = (mod.data as FaqModuleData).items
    .map((item, idx) => {
      const fid = `${prefix}-faq-${item.id}`
      return `<details data-el="${fid}" class="faq-item"${idx === 0 ? ' open' : ''}${styleAttrFn(site.styles[fid])}>
        <summary><span data-el="${fid}-q">${escapeHtml(txt(`${fid}-q`, item.question))}</span><span aria-hidden="true">+</span></summary>
        <p data-el="${fid}-a" class="details">${escapeHtml(txt(`${fid}-a`, item.answer))}</p>
      </details>`
    })
    .join('')
  return `<section data-el="section-${prefix}" class="os-mod-section" data-module-id="${escapeHtml(mod.id)}" data-module-type="faq"${sectionStyle}>
    ${headHtml}
    <div data-el="${prefix}-grid" class="faq-list"${styleAttrFn(site.styles[`${prefix}-grid`])}>${faqHtml}</div>
  </section>`
}
