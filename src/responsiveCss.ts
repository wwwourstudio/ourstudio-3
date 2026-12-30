/** Shared preview/export reflow. Desktop column intent is a ceiling, not a fixed mobile count. */
export const RESPONSIVE_SITE_CSS = `
  :where(header,main,footer,section,article,[data-el]){min-width:0;overflow-wrap:anywhere}
  :where(.header-inner,.section-head,.footer-inner,.hero-copy,.about-inner){min-width:0;max-width:100%}
  .cards,.plans,.quotes,.os-store-grid,.os-blog-grid,.os-svc-grid,.os-stats-row{grid-template-columns:repeat(var(--os-grid-cols,3),minmax(0,1fr))}
  .os-team-grid,.os-intake-row{grid-template-columns:repeat(var(--os-grid-cols,2),minmax(0,1fr))}
  .header-inner>nav{min-width:0;flex-wrap:wrap;justify-content:center}
  .header-inner>nav a{max-width:100%;white-space:normal;overflow-wrap:anywhere}
  .os-book-layout{grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr)}
  :where(.cards,.plans,.quotes,.faq-layout,.os-store-grid,.os-blog-grid,.os-svc-grid,.os-team-grid,.os-stats-row,.os-intake-row,.os-book-layout)>*{min-width:0;max-width:100%;overflow-wrap:anywhere}
  :is(.plan-top,.plan-price,.card-meta,.os-store-row,.os-store-actions,.os-blog-foot,.os-cart-item,.os-ws-row,.os-ws-add,.os-mod-sub-row){flex-wrap:wrap}
  :where(.plan-top,.plan-price,.card-meta,.os-store-row,.os-store-actions,.os-blog-foot,.os-cart-item,.os-ws-row,.os-ws-add,.os-mod-sub-row)>*{min-width:0;max-width:100%;overflow-wrap:anywhere}
  .plan-price span{font-size:clamp(28px,4vw,38px)}
  .plan-badge{max-width:100%}
  .plan-list li{align-items:flex-start}
  .plan-list .dot{margin-top:.65em}
  :is(.cta,.all,.plan-cta,.os-mod-btn,.os-mod-btn-ghost,.os-store-price,.os-ws-status){white-space:normal;max-width:100%;overflow-wrap:anywhere}
  :is(.os-mod-search,.os-mod-sub-row input,.os-mod-field input,.os-intake-form input,.os-intake-form textarea,.os-ws-add input){min-width:0;max-width:100%;width:100%}
  .os-mod-sub-row input{flex:1 1 180px}
  .os-ws-add input{flex:1 1 150px}
  :where(img,video,canvas,svg){max-width:100%}
  :is(.plan-card,.quote-card,.os-book-card,.os-book-panel,.os-intake-form,.os-ws-onboard,.os-team-card,.os-stat-card){min-width:0}
  @media(max-width:920px){
    .cards,.plans,.quotes,.os-store-grid,.os-blog-grid,.os-svc-grid,.os-stats-row{grid-template-columns:repeat(min(var(--os-grid-cols,3),2),minmax(0,1fr))}
    .os-team-grid,.os-intake-row{grid-template-columns:repeat(min(var(--os-grid-cols,2),2),minmax(0,1fr))}
    .faq-layout,.os-book-layout{grid-template-columns:minmax(0,1fr);gap:24px}.faq-head{position:static}
  }
  @media(max-width:680px){
    .cards,.plans,.quotes,.os-store-grid,.os-blog-grid,.os-svc-grid,.os-team-grid,.os-stats-row,.os-intake-row,.os-book-layout,.faq-layout{grid-template-columns:minmax(0,1fr)!important}
    .plan-card,.quote-card,.os-book-panel,.os-intake-form,.os-ws-onboard{padding:clamp(16px,5vw,24px)}
    .plan-price span{font-size:clamp(28px,9vw,38px)}
    .section-head{flex-direction:column;align-items:flex-start}
    .footer-inner{align-items:flex-start;flex-direction:column}
    .hero-copy h1{max-width:100%;font-size:clamp(calc(32px * var(--brand-display-scale,1)),calc(9vw * var(--brand-display-scale,1)),calc(48px * var(--brand-display-scale,1)))}
    .header-inner>.brand{flex:1 1 140px}
    .header-inner>.header-cta{flex:0 1 auto;max-width:100%}
    .header-inner>.mobile-nav-toggle{flex:0 0 44px}
    .os-mod-drawer{padding:12px}.os-mod-drawer-card{padding:16px}
  }
`
