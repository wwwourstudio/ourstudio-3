export const editOverlay=`  function markSelected(next){
    if (Array.isArray(next)) {
      selectedIds = next.filter(Boolean);
    } else if (next) {
      selectedIds = [next];
    } else {
      selectedIds = [];
    }
    const nextActiveId = selectedIds[selectedIds.length - 1] || '';
    if (nextActiveId !== lastActiveId) {
      crumbExpanded = false;
      lastActiveId = nextActiveId;
    }
    document.querySelectorAll('.os-selected').forEach(el => el.classList.remove('os-selected'));
    selectedIds.forEach(id => {
      const target = document.querySelector('[data-el="' + CSS.escape(id) + '"]');
      if (target) target.classList.add('os-selected');
    });
    renderCrumb();
  }

  function parseTranslate(str){
    if (!str) return { x: 0, y: 0 };
    const m = String(str).match(/translate\\(\\s*(-?[\\d.]+)px\\s*,\\s*(-?[\\d.]+)px\\s*\\)/i);
    if (m) return { x: parseFloat(m[1]) || 0, y: parseFloat(m[2]) || 0 };
    const m2 = String(str).match(/translate3d\\(\\s*(-?[\\d.]+)px\\s*,\\s*(-?[\\d.]+)px/i);
    if (m2) return { x: parseFloat(m2[1]) || 0, y: parseFloat(m2[2]) || 0 };
    return { x: 0, y: 0 };
  }

  function hideCorners(){
    if (cornerLayer) cornerLayer.classList.remove('is-visible');
    activeCorner = null;
  }

  function positionOverlay(){
    const selectedId=selectedIds[selectedIds.length-1];
    const target = cornerDrag ? cornerDrag.el : hoveredEl || (selectedId?document.querySelector('[data-el="'+CSS.escape(selectedId)+'"]'):null);
    if (!overlayEl || !target || !target.isConnected) {
      if (overlayEl) overlayEl.classList.remove('is-visible');
      hideCorners();
      return;
    }
    const id = target.getAttribute('data-el') || '';
    if (id === 'body' || id === 'main' || target.getAttribute('contenteditable') === 'true') {
      overlayEl.classList.remove('is-visible');
      hideCorners();
      return;
    }
    const r = target.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom<=0 || r.right<=0 || r.top>=innerHeight || r.left>=innerWidth) {
      overlayEl.classList.remove('is-visible');
      hideCorners();
      return;
    }
    const light = isSurfaceLight(target);
    const pad = (r.width < 280 && r.height < 96) ? 4 : 0;
    const x = r.left - pad;
    const y = r.top - pad;
    const w = r.width + pad * 2;
    const h = r.height + pad * 2;
    const cs = window.getComputedStyle(target);
    const parsedBr = parseFloat(cs.borderTopLeftRadius) || 0;
    const br = pad > 0 ? Math.max(6, Math.min(18, parsedBr)) : Math.min(18, parsedBr);
    overlayEl.style.top = y + 'px';
    overlayEl.style.left = x + 'px';
    overlayEl.style.width = w + 'px';
    overlayEl.style.height = h + 'px';
    overlayEl.style.borderRadius = br + 'px';
    overlayEl.classList.toggle('is-dark-tint', light);
    overlayEl.classList.add('is-visible');

    const isHeaderNavLink = Boolean(
      target.closest &&
      target.closest('nav[data-el="header-nav"]') &&
      (target.tagName === 'A' || target.hasAttribute('data-page-link'))
    );
    if (cornerLayer && cornerBtns.length === 4 && !dragKind && !isHeaderNavLink) {
      activeCorner = target;
      const coords = [
        [x, y],
        [x + w, y],
        [x, y + h],
        [x + w, y + h],
      ];
      cornerBtns.forEach((btn, idx) => {
        btn.style.left = Math.min(innerWidth-14,Math.max(14,coords[idx][0])) + 'px';
        btn.style.top = Math.min(innerHeight-14,Math.max(14,coords[idx][1])) + 'px';
        btn.classList.toggle('is-dark-tint', light);
      });
      cornerLayer.classList.add('is-visible');
    } else {
      hideCorners();
    }
  }

  function hideSnapGuides(){
    if (snapV) snapV.classList.remove('is-visible', 'is-dark-tint');
    if (snapH) snapH.classList.remove('is-visible', 'is-dark-tint');
  }

  function showGeomBadge(text, clientX, clientY){
    if (!geomBadge) return;
    geomBadge.textContent = text;
    geomBadge.style.display = 'block';
    const x = Math.min(window.innerWidth - 96, Math.max(8, clientX + 12));
    const y = Math.max(8, clientY - 26);
    geomBadge.style.left = x + 'px';
    geomBadge.style.top = y + 'px';
  }

  function hideGeomBadge(){
    if (geomBadge) geomBadge.style.display = 'none';
  }

  function showTag(el, prefix){
    if (!el || !tagEl || cornerDrag) return;
    hoveredEl = el;
    positionOverlay();
    const id = el.getAttribute('data-el') || '';
    if (id && id === selectedIds[selectedIds.length - 1]) {
      tagEl.style.display = 'none';
      return;
    }
    const tag = el.tagName.toLowerCase();
    tagEl.textContent = (prefix || tag) + (id ? ' #' + id : '');
    tagEl.style.display = 'block';
    const pos = placeOutOfWay(el, tagEl.offsetWidth || 80, tagEl.offsetHeight || 20, 8, 6);
    tagEl.style.top = pos.top + 'px';
    tagEl.style.left = pos.left + 'px';
  }

`
