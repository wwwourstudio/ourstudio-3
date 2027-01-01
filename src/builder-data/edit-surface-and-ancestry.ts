export const editSurfaceAndAncestry=`  function isSurfaceLight(el){
    let node = el;
    while (node && node.nodeType === 1) {
      const cs = window.getComputedStyle(node);
      if (cs.backgroundImage && cs.backgroundImage !== 'none' && /url\\(/i.test(cs.backgroundImage)) {
        if (node.classList && (node.classList.contains('hero') || node.classList.contains('hero-media-wrap'))) return false;
      }
      const bg = cs.backgroundColor || '';
      const m = bg.match(/rgba?\\(\\s*([\\d.]+)\\s*,\\s*([\\d.]+)\\s*,\\s*([\\d.]+)(?:\\s*,\\s*([\\d.]+))?\\s*\\)/i);
      if (m) {
        const a = m[4] === undefined ? 1 : parseFloat(m[4]);
        if (a >= 0.25) {
          const r = parseFloat(m[1]);
          const g = parseFloat(m[2]);
          const b = parseFloat(m[3]);
          const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          return lum > 0.55;
        }
      }
      if (node.classList && node.classList.contains('hero')) return false;
      if (node.tagName === 'HEADER' || node.tagName === 'FOOTER') return false;
      node = node.parentElement;
    }
    return true;
  }

  function clearAncestorPreview(){
    if (previewAncestorEl) {
      previewAncestorEl.classList.remove('os-ancestor-preview', 'is-dark-tint');
      previewAncestorEl = null;
    }
  }

  function isContainerEl(el, id){
    const tag = el.tagName.toLowerCase();
    return tag !== 'img' && tag !== 'video' && (
      containerIds.has(id) ||
      el.hasAttribute('data-section-id') ||
      el.hasAttribute('data-card-index') ||
      el.classList.contains('plan-card') ||
      el.classList.contains('quote-card') ||
      el.classList.contains('faq-item')
    );
  }

  function getChain(el){
    const chain = [];
    let cur = el;
    while (cur && cur.nodeType === 1) {
      if (cur.hasAttribute('data-el')) chain.unshift(cur);
      if (cur === document.body) break;
      cur = cur.parentElement;
    }
    return chain;
  }

  function crumbLabel(el){
    const id = el.getAttribute('data-el') || '';
    if (shortNames[id]) return shortNames[id];
    const cardChild = id.match(/^card-([a-z0-9-]+?)-(img|place|name|details|body)$/);
    if (cardChild) return cardChild[2];
    const cardRoot = id.match(/^card-([a-z0-9-]+)$/);
    if (cardRoot) return cardRoot[1];
    if (id.startsWith('nav-')) return id.replace('nav-','');
    return el.tagName.toLowerCase();
  }

  function placeOutOfWay(el, boxW, boxH, gap, pad){
    const rect = el.getBoundingClientRect();
    const id = el.getAttribute('data-el') || '';
    const isHuge = id === 'body' || id === 'main' || rect.height > window.innerHeight * 0.72;
    let top;
    let left;
    if (isHuge) {
      top = Math.max(pad, window.innerHeight - boxH - 12);
      left = 12;
    } else {
      const headerEl = el.closest && el.closest('header');
      const hasSpaceAbove = rect.top >= boxH + gap + 6;
      if (hasSpaceAbove && !headerEl) {
        top = rect.top - boxH - gap;
      } else if (headerEl) {
        const hRect = headerEl.getBoundingClientRect();
        top = Math.max(rect.bottom + gap, hRect.bottom + 8);
      } else if (rect.bottom + gap + boxH + 6 <= window.innerHeight) {
        top = rect.bottom + gap;
      } else {
        top = Math.max(pad, window.innerHeight - boxH - 12);
      }
      left = rect.left;
    }
    const maxLeft = Math.max(pad, window.innerWidth - boxW - pad);
    const maxTop = Math.max(pad, window.innerHeight - boxH - pad);
    return {
      top: Math.max(pad, Math.min(maxTop, Math.round(top))),
      left: Math.max(pad, Math.min(maxLeft, Math.round(left))),
    };
  }

  function positionCrumb(){
    if (!crumbEl || crumbEl.style.display === 'none') return;
    const activeId = selectedIds[selectedIds.length - 1];
    if (!activeId) return hideCrumb();
    const el = document.querySelector('[data-el="' + CSS.escape(activeId) + '"]');
    if (!el) return hideCrumb();
    const pillW = crumbEl.offsetWidth || 84;
    const pillH = crumbEl.offsetHeight || 26;
    const pos = placeOutOfWay(el, pillW, pillH, 10, 8);
    crumbEl.style.top = pos.top + 'px';
    crumbEl.style.left = pos.left + 'px';
  }

  function hideCrumb(){
    clearAncestorPreview();
    if (crumbEl) {
      crumbEl.style.display = 'none';
      crumbEl.classList.remove('is-expanded');
      crumbEl.innerHTML = '';
    }
  }

`
