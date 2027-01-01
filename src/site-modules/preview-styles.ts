export function getModulesPreviewCss(accent: string, ctaTextColor: string): string {
  return `
  .os-mod-section{padding:clamp(56px,7vw,92px) clamp(20px,5vw,64px)}
  .os-mod-section > *{max-width:1160px;margin-left:auto;margin-right:auto}
  .os-mod-head{max-width:62ch}
  .os-store-topbar{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;flex-wrap:wrap}
  .os-cart-toggle{min-height:42px;display:inline-flex;align-items:center;gap:10px;padding:0 16px;border-radius:8px;border:1px solid #121713;background:#121713;color:#f6f7f2;font:700 13px Manrope,sans-serif;cursor:pointer;font-variant-numeric:tabular-nums;transition:transform 180ms ease,filter 180ms ease}
  .os-cart-toggle:hover{transform:translateY(-1px);filter:brightness(1.08)}
  .os-cart-toggle span{display:inline-flex;min-width:20px;height:20px;align-items:center;justify-content:center;border-radius:999px;background:${accent};color:${ctaTextColor};font-size:11px;font-weight:800;padding:0 6px}
  .os-store-meta{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin:26px 0 22px;padding-bottom:14px;border-bottom:1px solid color-mix(in srgb,currentColor 12%,transparent)}
  .os-store-ship{font-size:13px;font-weight:500;color:color-mix(in srgb,currentColor 68%,transparent)}
  .os-mod-filters{display:flex;flex-wrap:wrap;gap:6px}
  .os-mod-pill{min-height:36px;padding:0 14px;border-radius:8px;border:1px solid color-mix(in srgb,currentColor 16%,transparent);background:transparent;color:inherit;font:600 13px Manrope,sans-serif;cursor:pointer;transition:background-color 160ms ease,border-color 160ms ease,color 160ms ease}
  .os-mod-pill:hover{border-color:color-mix(in srgb,currentColor 38%,transparent)}
  .os-mod-pill.is-active{background:#121713;color:#f6f7f2;border-color:#121713}
  .os-mod-btn{min-height:40px;padding:0 16px;border:0;border-radius:8px;background:${accent};color:${ctaTextColor};font:700 13px Manrope,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;transition:transform 180ms ease,filter 180ms ease}
  .os-mod-btn:hover{transform:translateY(-1px);filter:brightness(1.04)}
  .os-mod-btn-ghost{min-height:40px;padding:0 14px;border:1px solid color-mix(in srgb,currentColor 20%,transparent);border-radius:8px;background:transparent;color:inherit;font:600 13px Manrope,sans-serif;cursor:pointer;white-space:nowrap;transition:border-color 160ms ease,background-color 160ms ease}
  .os-mod-btn-ghost:hover{border-color:color-mix(in srgb,currentColor 45%,transparent);background:color-mix(in srgb,currentColor 5%,transparent)}
  .os-store-grid,.os-blog-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;align-items:stretch}
  .os-store-card,.os-blog-card{display:flex;flex-direction:column;border-radius:12px;overflow:hidden;background:color-mix(in srgb,currentColor 5%,transparent);border:1px solid color-mix(in srgb,currentColor 11%,transparent);color:inherit;transition:border-color 180ms ease,transform 200ms cubic-bezier(.16,1,.3,1)}
  .os-store-card:hover,.os-blog-card:hover{border-color:color-mix(in srgb,currentColor 24%,transparent);transform:translateY(-2px)}
  .os-store-media{position:relative;aspect-ratio:1.38;background:#24302a;overflow:hidden}
  .os-store-media img,.os-blog-card img{width:100%;height:100%;aspect-ratio:1.38;object-fit:cover;display:block}
  .os-store-badge{position:absolute;top:12px;left:12px;padding:4px 9px;border-radius:6px;background:rgba(17,21,18,.88);color:#f6f7f2;font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
  .os-store-body,.os-blog-body{padding:18px;display:flex;flex-direction:column;gap:8px;flex:1}
  .os-store-row{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
  .os-store-row strong,.os-blog-card strong{font-size:17px;font-weight:700;letter-spacing:-.015em;line-height:1.3}
  .os-store-price{font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}
  .os-store-body p,.os-blog-body p{margin:0;font-size:14px;line-height:1.6;color:color-mix(in srgb,currentColor 74%,transparent)}
  .os-store-actions{margin-top:auto;padding-top:14px;display:flex;gap:8px;justify-content:flex-end}
  .os-blog-meta{font-size:11.5px;font-weight:600;letter-spacing:.04em;color:color-mix(in srgb,currentColor 60%,transparent)}
  .os-blog-foot{margin-top:auto;padding-top:14px;border-top:1px solid color-mix(in srgb,currentColor 10%,transparent);display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px;color:color-mix(in srgb,currentColor 72%,transparent)}
  .os-mod-search{min-height:38px;min-width:220px;padding:0 12px;border-radius:8px;border:1px solid color-mix(in srgb,currentColor 20%,transparent);background:#fff;color:#121713;font:500 13.5px Manrope,sans-serif}
  .os-mod-subscribe{margin-top:36px;padding:clamp(24px,3.5vw,36px);border-radius:14px;background:#121713;color:#f6f7f2;display:flex;flex-direction:column;gap:14px;border:1px solid rgba(255,255,255,.08)}
  .os-mod-subscribe.is-standalone{max-width:680px;margin-top:0;margin-left:0}
  .os-mod-subscribe .section-label{color:${accent};margin-bottom:0}
  .os-mod-subscribe .sub{color:rgba(246,247,242,.78);margin-top:0}
  .os-mod-sub-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:4px}
  .os-mod-sub-row input{flex:1;min-width:220px;min-height:42px;padding:0 14px;border-radius:8px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.07);color:#fff;font:500 14px Manrope,sans-serif}
  .os-mod-feedback{font-size:13px;font-weight:600;color:${accent}}
  .os-mod-drawer{position:fixed;inset:0;z-index:90;background:rgba(8,10,9,.68);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:24px}
  .os-mod-drawer[hidden]{display:none}
  .os-mod-drawer-card{width:min(540px,100%);max-height:86vh;overflow:auto;background:#f3f3eb;color:#121713;border-radius:14px;padding:24px;border:1px solid rgba(18,23,19,.12);box-shadow:0 24px 64px rgba(0,0,0,.4)}
  .os-mod-drawer-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid rgba(18,23,19,.1)}
  .os-mod-close{width:34px;height:34px;border-radius:8px;border:1px solid rgba(18,23,19,.16);background:transparent;cursor:pointer;font-size:14px;color:#121713}
  .os-cart-item{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid rgba(18,23,19,.1);font-variant-numeric:tabular-nums}
  .os-cart-qty{display:inline-flex;align-items:center;gap:8px}
  .os-cart-qty button{width:28px;height:28px;border-radius:6px;border:1px solid rgba(18,23,19,.2);background:#fff;cursor:pointer;font-weight:700}
  .os-book-layout{display:grid;grid-template-columns:1.15fr .85fr;gap:24px;margin-top:28px;align-items:start}
  .os-book-list{display:flex;flex-direction:column;gap:12px}
  .os-book-card{text-align:left;padding:20px;border-radius:12px;border:1px solid color-mix(in srgb,currentColor 14%,transparent);background:color-mix(in srgb,currentColor 4%,transparent);color:inherit;cursor:pointer;display:flex;flex-direction:column;gap:6px;transition:border-color 160ms ease,background-color 160ms ease}
  .os-book-card:hover{border-color:color-mix(in srgb,currentColor 32%,transparent)}
  .os-book-card.is-active{border-color:#121713;background:#fff;color:#121713}
  .os-book-card p{margin:0;font-size:13.5px;line-height:1.55;color:color-mix(in srgb,currentColor 72%,transparent)}
  .os-book-panel,.os-intake-form,.os-ws-onboard{padding:26px;border-radius:14px;background:#121713;color:#f6f7f2;display:flex;flex-direction:column;gap:12px;border:1px solid rgba(255,255,255,.08)}
  .os-mod-field{display:flex;flex-direction:column;gap:6px;font-size:12.5px;font-weight:500}
  .os-mod-field input,.os-intake-form input,.os-intake-form textarea,.os-ws-add input{min-height:40px;padding:9px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);color:#fff;font:500 13.5px Manrope,sans-serif}
  .os-book-panel .os-mod-pill{border-color:rgba(255,255,255,.2);color:#fff}
  .os-book-panel .os-mod-pill.is-active{background:${accent};color:${ctaTextColor};border-color:${accent}}
  .os-stats-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:28px 0}
  .os-stat-card{padding:22px;border-radius:12px;background:color-mix(in srgb,currentColor 5%,transparent);border:1px solid color-mix(in srgb,currentColor 11%,transparent);color:inherit;display:flex;flex-direction:column;gap:4px;font-variant-numeric:tabular-nums}
  .os-stat-card strong{font-size:30px;font-weight:800;letter-spacing:-.03em;line-height:1.1}
  .os-stat-card span{font-size:13px;font-weight:600;color:color-mix(in srgb,currentColor 78%,transparent)}
  .os-stat-card small{font-size:12px;color:color-mix(in srgb,currentColor 58%,transparent)}
  .os-svc-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-bottom:24px;align-items:start}
  .os-svc-card{background:color-mix(in srgb,currentColor 5%,transparent);border:1px solid color-mix(in srgb,currentColor 11%,transparent);color:inherit;border-radius:12px;padding:18px}
  .os-svc-card summary{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:16px;font-weight:700;cursor:pointer}
  .os-svc-card p{margin:10px 0 0;font-size:14px;line-height:1.6;color:color-mix(in srgb,currentColor 78%,transparent)}
  .os-svc-card small{display:block;margin-top:10px;font-size:12px;font-weight:600;color:color-mix(in srgb,currentColor 62%,transparent)}
  .os-team-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-bottom:24px}
  .os-team-card{padding:22px;border-radius:12px;border:1px solid color-mix(in srgb,currentColor 14%,transparent);background:color-mix(in srgb,currentColor 3%,transparent);color:inherit}
  .os-team-card span{display:block;font-size:12.5px;font-weight:600;color:color-mix(in srgb,currentColor 62%,transparent);margin:3px 0 8px}
  .os-team-card p{margin:0;font-size:14px;line-height:1.6;color:color-mix(in srgb,currentColor 80%,transparent)}
  .os-intake-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .os-intake-foot{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding-top:4px}
  .os-ws-toolbar{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:18px}
  .os-ws-add{display:flex;gap:8px;flex-wrap:wrap}
  .os-ws-add input{background:#fff;color:#121713;border-color:color-mix(in srgb,currentColor 20%,transparent)}
  .os-ws-list{display:flex;flex-direction:column;gap:10px;margin-bottom:22px}
  .os-ws-row{display:flex;align-items:center;gap:14px;padding:14px 18px;border-radius:12px;background:color-mix(in srgb,currentColor 5%,transparent);border:1px solid color-mix(in srgb,currentColor 11%,transparent);color:inherit}
  .os-ws-check{width:24px;height:24px;border-radius:999px;border:1.5px solid color-mix(in srgb,currentColor 55%,transparent);background:transparent;color:transparent;cursor:pointer;font-size:12px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
  .os-ws-check.is-done{background:#121713;border-color:#121713;color:#fff}
  .os-ws-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
  .os-ws-main span{font-size:12.5px;color:color-mix(in srgb,currentColor 62%,transparent)}
  .os-ws-status{font-size:12px;font-weight:600;color:color-mix(in srgb,currentColor 72%,transparent);white-space:nowrap}
  .os-ws-onboard ol{margin:0;padding-left:20px;font-size:14px;line-height:1.75;color:rgba(246,247,242,.86)}
  @media(max-width:920px){.os-store-grid,.os-blog-grid,.os-svc-grid,.os-stats-row{grid-template-columns:1fr 1fr}.os-book-layout{grid-template-columns:1fr}}
  @media(max-width:640px){.os-store-grid,.os-blog-grid,.os-svc-grid,.os-team-grid,.os-stats-row,.os-intake-row{grid-template-columns:1fr}}
  `
}
