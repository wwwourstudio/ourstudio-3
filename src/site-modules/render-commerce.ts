import {isOwnerAuthoredBlog} from './owner-blog'
import {escapeHtml,type ModuleRenderContext} from './render-context'

export function renderCommerceModule({mod,site,prefix,txt,mediaSrc,styleAttrFn,sectionStyle,headHtml}:ModuleRenderContext):string|undefined{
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
    const journal=isOwnerAuthoredBlog(site,mod)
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
${journal||!mod.capabilities.includes('subscribe-hook')?'':`      <form class="os-mod-subscribe" data-mod-subscribe>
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


}
