export function editBootstrap(safeSelected:string,initialEnabled:boolean){return `
<style>
  /* Editor chrome must never enter the published-looking document flow. */
  body:not(.os-edit) :is(#os-hover-overlay,#os-corner-layer,#os-snap-v,#os-snap-h,#os-geom-badge,#os-hover-tag,#os-crumb-pill){display:none!important}
  body.os-edit [data-el]{cursor:default;outline:none !important;transition:opacity .14s ease,background-color .14s ease}
  body.os-edit [data-el]:hover{outline:none !important}
  body.os-edit [data-el].os-selected{outline:none !important;box-shadow:none}
  body.os-edit [data-el].os-ancestor-preview{outline:none !important;box-shadow:inset 0 0 0 9999px rgba(255,255,255,.07) !important}
  body.os-edit [data-el].os-ancestor-preview.is-dark-tint{box-shadow:inset 0 0 0 9999px rgba(15,17,20,.07) !important}
  body.os-edit [data-section-id],
  body.os-edit [data-card-index],
  body.os-edit [data-hero-row]{cursor:default}
  body.os-edit [data-dragging="true"]{opacity:.42 !important;cursor:grabbing !important}
  body.os-edit [data-drop="before"]{box-shadow:0 -3px 0 0 #ffffff !important}
  body.os-edit [data-drop="after"]{box-shadow:0 3px 0 0 #ffffff !important}
  body.os-edit [data-card-index][data-drop="before"]{box-shadow:-3px 0 0 0 #ffffff !important}
  body.os-edit [data-card-index][data-drop="after"]{box-shadow:3px 0 0 0 #ffffff !important}
  body.os-edit .os-hover-overlay{position:fixed;z-index:9995;pointer-events:none;background:rgba(255,255,255,.11);border:none;outline:none;box-shadow:none;opacity:0;transition:opacity .14s ease,background-color .14s ease}
  body.os-edit .os-hover-overlay.is-dark-tint{background:rgba(15,17,20,.085)}
  body.os-edit .os-hover-overlay.is-visible{opacity:1}
  body.os-edit .os-corner-layer{position:fixed;inset:0;z-index:9997;pointer-events:none;display:none}
  body.os-edit .os-corner-layer.is-visible{display:block}
  body.os-edit .os-corner{position:fixed;width:28px;height:28px;margin:-14px 0 0 -14px;padding:0;border:none;background:transparent;pointer-events:auto;display:flex;align-items:center;justify-content:center;touch-action:none}
  body.os-edit .os-corner::after{content:'';width:10px;height:10px;border-radius:2px;border:1px solid #252525;background:#fff;transition:transform .12s ease,background-color .12s ease,opacity .12s ease;opacity:.75}
  body.os-edit .os-corner.is-dark-tint::after{background:#252525;border-color:#fff}
  body.os-edit .os-corner:hover::after,body.os-edit .os-corner.is-active::after{transform:scale(1.45);opacity:1;background:rgba(255,255,255,.95)}
  body.os-edit .os-corner.is-dark-tint:hover::after,body.os-edit .os-corner.is-dark-tint.is-active::after{background:rgba(15,17,20,.88)}
  body.os-edit .os-corner[data-corner="move"]{cursor:move}
  body.os-edit .os-corner[data-corner="move"]::after{content:"✥";display:grid;place-items:center;width:20px;height:20px;font:700 15px/1 system-ui;color:#111;background:#fff;border-radius:5px;opacity:1} body.os-edit .os-corner[data-corner="move"].is-dark-tint::after{color:#fff;background:#252525}
  body.os-edit .os-corner[data-corner="ne"]{cursor:nesw-resize}
  body.os-edit .os-corner[data-corner="sw"]{cursor:nesw-resize}
  body.os-edit .os-corner[data-corner="se"]{cursor:nwse-resize}
  body.os-edit .os-geom-badge{position:fixed;z-index:10001;pointer-events:none;display:none;background:rgba(15,15,17,.9);color:#fff;border:none;border-radius:6px;padding:2px 7px;font:600 10px/1.35 Inter,system-ui,sans-serif;letter-spacing:.02em;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.35)}
  body.os-edit .os-snap-guide{position:fixed;z-index:9996;pointer-events:none;opacity:0;transition:opacity .08s ease;background:rgba(230,246,106,.55)}
  body.os-edit .os-snap-guide.is-dark-tint{background:rgba(15,17,20,.38)}
  body.os-edit .os-snap-guide.is-visible{opacity:1}
  body.os-edit .os-snap-v{top:0;bottom:0;width:1px}
  body.os-edit .os-snap-h{left:0;right:0;height:1px}
  body.os-edit .os-tag{position:fixed;z-index:9998;pointer-events:none;background:rgba(15,15,17,.88);color:#fff;border:none;border-radius:6px;padding:2px 6px;font:600 10px/1.3 Inter,system-ui,sans-serif;letter-spacing:.03em;text-transform:uppercase;box-shadow:0 4px 16px rgba(0,0,0,.38);display:none;white-space:nowrap;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
  body.os-edit .os-crumb{position:fixed;z-index:10000;display:none;align-items:center;gap:2px;max-width:calc(100vw - 20px);overflow-x:auto;scrollbar-width:none;padding:2px;border-radius:999px;background:rgba(15,15,17,.92);color:#f5f5f5;border:1px solid rgba(255,255,255,.16);box-shadow:0 8px 24px rgba(0,0,0,.5),0 0 0 0 rgba(230,246,106,0);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);font:500 10.5px/1 Inter,system-ui,-apple-system,sans-serif;user-select:none;transform-origin:left center;transition:transform .2s cubic-bezier(.22,1,.36,1),box-shadow .22s ease,border-color .2s ease,background-color .2s ease,padding .18s ease}
  body.os-edit .os-crumb.is-expanded{padding:3px;border-color:rgba(255,255,255,.22);box-shadow:0 12px 32px rgba(0,0,0,.6)}
  body.os-edit .os-crumb:hover,body.os-edit .os-crumb:focus-within{background:rgba(20,20,23,.97);border-color:rgba(230,246,106,.45);box-shadow:0 12px 28px rgba(0,0,0,.62),0 0 0 1px rgba(230,246,106,.16),0 0 18px rgba(230,246,106,.18)}
  body.os-edit .os-crumb::-webkit-scrollbar{display:none}
  body.os-edit .os-crumb button{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 7px;border-radius:999px;white-space:nowrap;color:rgba(255,255,255,.68);font:500 10.5px/1 Inter,system-ui,-apple-system,sans-serif;letter-spacing:.01em;transition:background-color .14s ease,color .14s ease,transform .14s ease,box-shadow .18s ease}
  body.os-edit .os-crumb button:hover{background:rgba(255,255,255,.12);color:#fff}
  body.os-edit .os-crumb button:active{transform:scale(.95)}
  body.os-edit .os-crumb button.is-active{background:rgba(255,255,255,.14);color:#fff;font-weight:600}
  body.os-edit .os-crumb button.os-crumb-chip{height:20px;padding:0 6px 0 7px;gap:4px;background:transparent;color:#f5f5f5;font-weight:600;font-size:10px;letter-spacing:.015em}
  body.os-edit .os-crumb button.os-crumb-chip:hover{background:rgba(255,255,255,.08);color:#fff}
  body.os-edit .os-crumb-chip-dot{width:5px;height:5px;border-radius:999px;background:#e6f66a;flex-shrink:0}
  body.os-edit .os-crumb-chev{color:rgba(255,255,255,.52);display:inline-flex;align-items:center;flex-shrink:0}
  body.os-edit .os-crumb-dot{width:5px;height:5px;border-radius:999px;background:#e6f66a;flex-shrink:0}
  body.os-edit .os-crumb-sep{color:rgba(255,255,255,.28);font-size:11px;line-height:1;padding:0 1px;flex-shrink:0}
  body.os-edit .os-crumb-div{width:1px;height:12px;background:rgba(255,255,255,.16);margin:0 3px;flex-shrink:0}
  body.os-edit .os-crumb button.os-crumb-parent{height:20px;padding:0 8px 0 6px;gap:3px;background:rgba(230,246,106,.1);color:#e6f66a;border:1px solid rgba(230,246,106,.24);font-weight:600;font-size:10px;letter-spacing:.015em}
  body.os-edit .os-crumb button.os-crumb-parent:hover{background:rgba(230,246,106,.2);border-color:rgba(230,246,106,.55);color:#f4ffa0;box-shadow:0 0 12px rgba(230,246,106,.26)}
  body.os-edit .os-crumb button.os-crumb-parent svg{display:block;flex-shrink:0}
  body.os-edit .os-crumb button.os-crumb-act{width:20px;padding:0;justify-content:center;color:rgba(255,255,255,.72);font-weight:600;font-size:12px}
  body.os-edit .os-crumb button.os-crumb-act:hover{background:rgba(255,255,255,.16);color:#fff}
  body.os-edit .os-crumb button.os-crumb-close{width:20px;padding:0;justify-content:center;color:rgba(255,255,255,.52);font-size:12px}
  body.os-edit .os-crumb button.os-crumb-close:hover{background:rgba(255,255,255,.14);color:#fff}
  @media(prefers-reduced-motion:reduce){body.os-edit .os-crumb,body.os-edit .os-crumb button,body.os-edit .os-hover-overlay,body.os-edit .os-corner::after{transition:none !important}body.os-edit .os-crumb button:active{transform:none !important}}
  body.os-edit [contenteditable="true"]{outline:none !important;border:none;background:rgba(255,255,255,.09);border-radius:4px;cursor:text !important}
  body.os-edit [contenteditable="true"].is-dark-tint{background:rgba(15,17,20,.075)}
  body.os-edit .hero-media-wrap{pointer-events:auto}
</style>
<div id="os-hover-overlay" class="os-hover-overlay"></div>
<div id="os-corner-layer" class="os-corner-layer" aria-label="Element geometry controls">
  <button type="button" class="os-corner" data-corner="move" draggable="false" title="Drag to move element" aria-label="Drag to move element" tabindex="-1"></button>
  <button type="button" class="os-corner" data-corner="ne" draggable="false" title="Drag to resize element" aria-label="Drag to resize element" tabindex="-1"></button>
  <button type="button" class="os-corner" data-corner="sw" draggable="false" title="Drag to resize element" aria-label="Drag to resize element" tabindex="-1"></button>
  <button type="button" class="os-corner" data-corner="se" draggable="false" title="Drag to resize element" aria-label="Drag to resize element" tabindex="-1"></button>
</div>
<div id="os-snap-v" class="os-snap-guide os-snap-v" aria-hidden="true"></div>
<div id="os-snap-h" class="os-snap-guide os-snap-h" aria-hidden="true"></div>
<div id="os-geom-badge" class="os-geom-badge"></div>
<div id="os-hover-tag" class="os-tag"></div>
<div id="os-crumb-pill" class="os-crumb" role="navigation" aria-label="Selected element hierarchy"></div>
<script>
(function(){
  let editEnabled = ${initialEnabled ? 'true' : 'false'};
  document.body.classList.toggle('os-edit', editEnabled);
  if (editEnabled) document.body.dataset.osEditing = 'true';
  else delete document.body.dataset.osEditing;
  const overlayEl = document.getElementById('os-hover-overlay');
  const cornerLayer = document.getElementById('os-corner-layer');
  const cornerBtns = cornerLayer ? Array.from(cornerLayer.querySelectorAll('.os-corner')) : [];
  const snapV = document.getElementById('os-snap-v');
  const snapH = document.getElementById('os-snap-h');
  const geomBadge = document.getElementById('os-geom-badge');
  const tagEl = document.getElementById('os-hover-tag');
  const crumbEl = document.getElementById('os-crumb-pill');
  let hoveredEl = null;
  let activeCorner = null;
  let cornerDrag = null;
  const containerIds = new Set(['body','main','header','header-nav','footer','journeys-grid','hero-copy','journeys-head','pricing-grid','testimonials-grid','faq-list','section-about','section-contact','section-pricing','section-testimonials','section-faq']);
  const shortNames = {
    body:'body', main:'main', header:'header', 'header-nav':'nav', brand:'brand', 'header-cta':'btn',
    'section-hero':'hero', 'hero-img':'img', 'hero-copy':'copy', 'hero-kicker':'kicker', 'hero-title':'h1', 'hero-subtitle':'sub', 'hero-cta':'btn',
    'section-journeys':'journeys', 'journeys-head':'head', 'journeys-label':'label', 'journeys-title':'h2', 'journeys-all':'link', 'journeys-grid':'grid',
    'section-about':'about', 'about-label':'label', 'about-title':'h2', 'about-body':'p',
    'section-contact':'contact', 'contact-title':'h2', 'contact-body':'p',
    'section-pricing':'pricing', 'pricing-label':'label', 'pricing-title':'h2', 'pricing-subtitle':'sub', 'pricing-grid':'grid',
    'section-testimonials':'quotes', 'testimonials-label':'label', 'testimonials-title':'h2', 'testimonials-grid':'grid',
    'section-faq':'faq', 'faq-label':'label', 'faq-title':'h2', 'faq-list':'list',
    footer:'footer', 'footer-brand':'brand', 'footer-tagline':'text', 'footer-top':'link',
  };
  let selectedIds = ${safeSelected};
  let crumbExpanded = false;
  let lastActiveId = selectedIds[selectedIds.length - 1] || '';
  let dragKind = null;
  let dragValue = null;
  let justDragged = false;
  let previewAncestorEl = null;
  let rafPos = 0;

`}
