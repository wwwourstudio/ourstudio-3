import {escapeHtml,type ModuleRenderContext} from './render-context'

export function renderInteractiveModule({mod,site,prefix,txt,mediaSrc,styleAttrFn,sectionStyle,headHtml}:ModuleRenderContext):string|undefined{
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


}
