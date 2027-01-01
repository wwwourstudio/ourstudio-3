import type {ElementStyle,Site} from '../builderData'
import type {SiteModule} from './types'
import {normalizeModule} from './model'

function escapeHtml(value: string) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}

export function renderModulePageHtml(
  rawModule: SiteModule,
  site: Site,
  images: string[],
  styleAttrFn: (style?: ElementStyle, extra?: string) => string,
): string {
  const mod = normalizeModule(rawModule)
  const prefix = `mod-${mod.id}`
  const txt = (id: string, fallback: string) => site.textOverrides[id] ?? fallback
  const mediaSrc = (id: string, idx: number) => site.mediaOverrides[id]?.src || images[idx % images.length] || images[0] || ''
  const sectionStyle = styleAttrFn(site.styles[`section-${prefix}`])
  const heading = escapeHtml(txt(`${prefix}-heading`, mod.data.heading))
  const subtitle = escapeHtml(txt(`${prefix}-subtitle`, mod.data.subtitle))

  const headHtml = `
    <div class="os-mod-head">
      <div class="section-label">${escapeHtml(mod.name.toUpperCase())}</div>
      <h2 data-el="${prefix}-heading"${styleAttrFn(site.styles[`${prefix}-heading`])}>${heading}</h2>
      <p data-el="${prefix}-subtitle" class="sub"${styleAttrFn(site.styles[`${prefix}-subtitle`])}>${subtitle}</p>
    </div>`

  if (mod.data.kind === 'store') {
    const storeData = mod.data
    const cats = storeData.categories.length > 0 ? storeData.categories : ['All']
    const filterHtml = cats
      .map((c, idx) => `<button type="button" class="os-mod-pill${idx === 0 ? ' is-active' : ''}" data-store-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`)
      .join('')
    const productsHtml = storeData.products
      .map(p => {
        const pid = `${prefix}-prod-${p.id}`
        const img = mediaSrc(`${pid}-img`, p.imageIndex)
        const priceLabel = `${storeData.currency}${p.price}`
        return `<article data-el="${pid}" class="os-store-card" data-category="${escapeHtml(p.category)}" data-product-id="${escapeHtml(p.id)}" data-product-name="${escapeHtml(p.name)}" data-product-price="${p.price}" data-product-currency="${escapeHtml(storeData.currency)}" data-product-desc="${escapeHtml(p.description)}" data-in-stock="${p.inStock ? 'true' : 'false'}"${styleAttrFn(site.styles[pid])}>
          <div class="os-store-media">
            <img data-el="${pid}-img" src="${escapeHtml(img)}" alt="${escapeHtml(p.name)}">
            ${p.badge ? `<span class="os-store-badge">${escapeHtml(p.badge)}</span>` : ''}
          </div>
          <div class="os-store-body">
            <div class="os-store-row">
              <strong data-el="${pid}-name">${escapeHtml(txt(`${pid}-name`, p.name))}</strong>
              <span data-el="${pid}-price" class="os-store-price">${escapeHtml(txt(`${pid}-price`, priceLabel))}</span>
            </div>
            <p data-el="${pid}-desc">${escapeHtml(txt(`${pid}-desc`, p.description))}</p>
            <div class="os-store-actions">
              <button type="button" class="os-mod-btn-ghost" data-store-detail="${escapeHtml(p.id)}">Details</button>
              <button type="button" class="os-mod-btn" data-store-add="${escapeHtml(p.id)}"${p.inStock ? '' : ' disabled'}>${!p.inStock ? 'Out of stock' : storeData.checkoutMode === 'inquiry' ? 'Inquire' : 'Add to cart'}</button>
            </div>
          </div>
        </article>`
      })
      .join('')

    return `<section data-el="section-${prefix}" class="os-mod-section" data-module-id="${escapeHtml(mod.id)}" data-module-type="store" data-checkout-mode="${storeData.checkoutMode}"${sectionStyle}>
      <div class="os-store-topbar">
        ${headHtml}
        <button type="button" class="os-cart-toggle" data-cart-open>Cart <span data-cart-count>0</span></button>
      </div>
      <div class="os-store-meta">
        <div class="os-mod-filters" role="tablist" aria-label="Product categories">${filterHtml}</div>
        <span class="os-store-ship">${escapeHtml(mod.data.shippingNote)}</span>
      </div>
      <div data-el="${prefix}-grid" class="os-store-grid"${styleAttrFn(site.styles[`${prefix}-grid`])}>${productsHtml}</div>
      <div class="os-mod-drawer" data-store-drawer hidden>
        <div class="os-mod-drawer-card">
          <div class="os-mod-drawer-head">
            <strong data-drawer-title>Your Cart</strong>
            <button type="button" class="os-mod-close" data-drawer-close aria-label="Close">✕</button>
          </div>
          <div data-drawer-body class="os-mod-drawer-body"></div>
        </div>
      </div>
    </section>`
  }

  if (mod.data.kind === 'blog') {
    const journal=site.sourceKind==='ourstudio.blog.v1'&&mod.id==='blog'
    const cats = mod.data.categories.length > 0 ? mod.data.categories : ['All']
    const filterHtml = cats
      .map((c, idx) => `<button type="button" class="os-mod-pill${idx === 0 ? ' is-active' : ''}" data-blog-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`)
      .join('')
    const postsHtml = mod.data.posts
      .map(p => {
        const pid = `${prefix}-post-${p.id}`
        const img = journal ? site.mediaOverrides[`${pid}-img`]?.src : mediaSrc(`${pid}-img`, p.imageIndex)
        return `<article data-el="${pid}" class="os-blog-card${p.featured ? ' is-featured' : ''}" data-category="${escapeHtml(p.category)}" data-post-title="${escapeHtml(txt(`${pid}-title`,p.title))}" data-post-meta="${escapeHtml([p.author,p.date,p.readTime].filter(Boolean).join(' · '))}" data-post-body="${escapeHtml(p.body)}"${styleAttrFn(site.styles[pid])}>
          ${img?`<img data-el="${pid}-img" src="${escapeHtml(img)}" alt="${escapeHtml(p.title)}">`:''}
          <div class="os-blog-body">
            <div class="os-blog-meta">${escapeHtml(p.category)} · ${escapeHtml(p.readTime)}</div>
            <strong data-el="${pid}-title">${escapeHtml(txt(`${pid}-title`, p.title))}</strong>
            <p data-el="${pid}-excerpt">${escapeHtml(txt(`${pid}-excerpt`, p.excerpt))}</p>
            <div class="os-blog-foot">
              <span>${escapeHtml([p.author,p.date].filter(Boolean).join(' · '))}</span>
              <button type="button" class="os-mod-btn-ghost" data-blog-read>Read article ↗</button>
            </div>
          </div>
        </article>`
      })
      .join('')
    return `<section data-el="section-${prefix}" class="os-mod-section" data-module-id="${escapeHtml(mod.id)}" data-module-type="blog"${sectionStyle}>
      ${headHtml}
      <div class="os-store-meta">
        <div class="os-mod-filters">${filterHtml}</div>
        <input type="search" class="os-mod-search" data-blog-search placeholder="Search articles…" aria-label="Search articles">
      </div>
      <div data-el="${prefix}-grid" ${journal?'id="articles"':''} class="os-blog-grid"${styleAttrFn(site.styles[`${prefix}-grid`])}>${postsHtml||(journal?'<p>No articles yet.</p>':'')}</div>
${journal?'':`      <form class="os-mod-subscribe" data-mod-subscribe>
        <div><strong>Get new dispatches</strong><span>Sent when a new essay publishes.</span></div>
        <div class="os-mod-sub-row">
          <input type="email" required placeholder="you@example.com" aria-label="Email address">
          <button type="submit" class="os-mod-btn">Subscribe</button>
        </div>
        <span class="os-mod-feedback" data-sub-feedback role="status" aria-live="polite">Preview only — use test details. Subscription delivery is not connected.</span>
      </form>`}
      <div class="os-mod-drawer" data-blog-drawer hidden>
        <div class="os-mod-drawer-card">
          <div class="os-mod-drawer-head">
            <strong data-blog-drawer-title>Article</strong>
            <button type="button" class="os-mod-close" data-blog-close aria-label="Close">✕</button>
          </div>
          <div class="os-blog-meta" data-blog-drawer-meta style="margin-bottom:12px"></div>
          <p data-blog-drawer-body style="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7;max-width:60ch;margin:0"></p>
        </div>
      </div>
    </section>`
  }

  if (mod.data.kind === 'booking') {
    const servicesHtml = mod.data.services
      .map((s, idx) => {
        const sid = `${prefix}-svc-${s.id}`
        return `<button type="button" data-el="${sid}" class="os-book-card${idx === 0 ? ' is-active' : ''}" data-book-service="${escapeHtml(s.name)}"${styleAttrFn(site.styles[sid])}>
          <div class="os-store-row"><strong data-el="${sid}-name">${escapeHtml(txt(`${sid}-name`, s.name))}</strong><span data-el="${sid}-price" class="os-store-price">${escapeHtml(txt(`${sid}-price`, s.price))}</span></div>
          <small>${escapeHtml(s.duration)} · ${escapeHtml(s.provider)}</small>
          <p>${escapeHtml(s.description)}</p>
        </button>`
      })
      .join('')
    const slotsHtml = mod.data.timeSlots
      .map((slot, idx) => `<button type="button" class="os-mod-pill${idx === 0 ? ' is-active' : ''}" data-book-slot="${escapeHtml(slot)}">${escapeHtml(slot)}</button>`)
      .join('')
    return `<section data-el="section-${prefix}" class="os-mod-section" data-module-id="${escapeHtml(mod.id)}" data-module-type="booking"${sectionStyle}>
      ${headHtml}
      <div class="os-book-layout">
        <div data-el="${prefix}-grid" class="os-book-list"${styleAttrFn(site.styles[`${prefix}-grid`])}>${servicesHtml}</div>
        <form class="os-book-panel" data-book-form>
          <strong>Pick a date &amp; time</strong>
          <label class="os-mod-field"><span>Date</span><input type="date" required data-book-date></label>
          <div class="os-mod-filters" style="margin:6px 0 4px">${slotsHtml}</div>
          <label class="os-mod-field"><span>Your name</span><input type="text" required placeholder="Alex Rivera" data-book-name></label>
          <label class="os-mod-field"><span>Email</span><input type="email" required placeholder="alex@example.com" data-book-email></label>
          <button type="submit" class="os-mod-btn" style="width:100%;justify-content:center">Preview reservation</button>
          <span class="os-mod-feedback" data-book-feedback></span>
        </form>
      </div>
    </section>`
  }

  if (mod.data.kind === 'services') {
    const metricsHtml = mod.data.caseHighlights
      .map(m => `<div class="os-stat-card"><strong>${escapeHtml(m.metric)}</strong><span>${escapeHtml(m.label)}</span></div>`)
      .join('')
    const areasHtml = mod.data.practiceAreas
      .map((a, idx) => {
        const aid = `${prefix}-area-${a.id}`
        return `<details data-el="${aid}" class="os-svc-card"${idx === 0 ? ' open' : ''}${styleAttrFn(site.styles[aid])}>
          <summary><strong data-el="${aid}-title">${escapeHtml(txt(`${aid}-title`, a.title))}</strong><span aria-hidden="true">+</span></summary>
          <p data-el="${aid}-summary">${escapeHtml(txt(`${aid}-summary`, a.summary))}</p>
          <p class="os-svc-detail">${escapeHtml(a.details)}</p>
          <small>Lead: ${escapeHtml(a.lead)}</small>
        </details>`
      })
      .join('')
    const teamHtml = mod.data.team
      .map(t => `<article class="os-team-card"><strong>${escapeHtml(t.name)}</strong><span>${escapeHtml(t.role)}</span><p>${escapeHtml(t.bio)}</p></article>`)
      .join('')
    return `<section data-el="section-${prefix}" class="os-mod-section" data-module-id="${escapeHtml(mod.id)}" data-module-type="services"${sectionStyle}>
      ${headHtml}
      <div class="os-stats-row">${metricsHtml}</div>
      <div data-el="${prefix}-grid" class="os-svc-grid"${styleAttrFn(site.styles[`${prefix}-grid`])}>${areasHtml}</div>
      <div class="os-team-grid">${teamHtml}</div>
      <form class="os-intake-form" data-intake-form>
        <strong>${escapeHtml(mod.data.intakeHeading)}</strong>
        <div class="os-intake-row">
          <input type="text" required placeholder="Full name" aria-label="Full name">
          <input type="email" required placeholder="Work email" aria-label="Work email">
        </div>
        <textarea rows="3" required placeholder="Briefly describe how we can help…" aria-label="Matter summary"></textarea>
        <div class="os-intake-foot">
          <button type="submit" class="os-mod-btn">Send inquiry</button>
          <span class="os-mod-feedback" data-intake-feedback role="status" aria-live="polite">Preview only — use test details. Inquiry delivery is not connected.</span>
        </div>
      </form>
    </section>`
  }

  if (mod.data.kind === 'app-workspace') {
    const metricsHtml = mod.data.metrics
      .map(m => `<div class="os-stat-card"><strong>${escapeHtml(m.value)}</strong><span>${escapeHtml(m.label)}</span><small>${escapeHtml(m.note)}</small></div>`)
      .join('')
    const filterHtml = mod.data.filters
      .map((f, idx) => `<button type="button" class="os-mod-pill${idx === 0 ? ' is-active' : ''}" data-ws-filter="${escapeHtml(f)}">${escapeHtml(f)}</button>`)
      .join('')
    const itemsHtml = mod.data.items
      .map(item => {
        const iid = `${prefix}-item-${item.id}`
        return `<div data-el="${iid}" class="os-ws-row" data-ws-status="${escapeHtml(item.status)}"${styleAttrFn(site.styles[iid])}>
          <button type="button" class="os-ws-check${item.status === 'Done' ? ' is-done' : ''}" data-ws-toggle aria-label="Toggle status">✓</button>
          <div class="os-ws-main"><strong data-el="${iid}-title">${escapeHtml(txt(`${iid}-title`, item.title))}</strong><span>${escapeHtml(item.tag)} · ${escapeHtml(item.meta)}</span></div>
          <span class="os-ws-status">${escapeHtml(item.status)}</span>
        </div>`
      })
      .join('')
    const stepsHtml = mod.data.onboardingSteps
      .map(s => `<li>${escapeHtml(s)}</li>`)
      .join('')
    return `<section data-el="section-${prefix}" class="os-mod-section" data-module-id="${escapeHtml(mod.id)}" data-module-type="app-workspace"${sectionStyle}>
      ${headHtml}
      <div class="os-stats-row">${metricsHtml}</div>
      <div class="os-ws-toolbar">
        <div class="os-mod-filters">${filterHtml}</div>
        <form class="os-ws-add" data-ws-add-form>
          <input type="text" placeholder="Add new item…" aria-label="New workspace item" required>
          <button type="submit" class="os-mod-btn">Add</button>
        </form>
      </div>
      <div data-el="${prefix}-grid" class="os-ws-list"${styleAttrFn(site.styles[`${prefix}-grid`])}>${itemsHtml}</div>
      <div class="os-ws-onboard"><strong>Onboarding checklist</strong><ol>${stepsHtml}</ol></div>
    </section>`
  }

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
  const faqHtml = mod.data.items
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
