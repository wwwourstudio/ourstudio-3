export const editSelectionEvents=`  function describe(el, shiftKey, keepFocus){
    const id = el.getAttribute('data-el');
    const tag = el.tagName.toLowerCase();
    const cs = window.getComputedStyle(el);
    const kind = (tag === 'img' || tag === 'video') ? 'media' : (isContainerEl(el, id || '') ? 'container' : 'text');
    return {
      type: 'os-select',
      id,
      tag,
      kind,
      shiftKey: Boolean(shiftKey),
      keepFocus: Boolean(keepFocus),
      text: kind === 'text' ? (el.innerText || el.textContent || '').trim() : '',
      color: cs.color || '',
      backgroundColor: cs.backgroundColor || '',
      src: kind === 'media' ? el.getAttribute('src') || '' : '',
      mediaKind: tag === 'video' ? 'video' : (tag === 'img' ? 'image' : undefined),
    };
  }

  function clearDrops(){
    document.querySelectorAll('[data-drop]').forEach(el => el.removeAttribute('data-drop'));
    document.querySelectorAll('[data-dragging]').forEach(el => el.removeAttribute('data-dragging'));
  }

  if (crumbEl) {
    crumbEl.addEventListener('mouseenter', hideTag);
    crumbEl.addEventListener('click', ev => ev.stopPropagation());
    crumbEl.addEventListener('mousedown', ev => ev.stopPropagation());
  }

  let scrollReportRaf = 0;
  const scrollInitAt = performance.now();
  const schedulePos = () => {
    if (!rafPos) {
      rafPos = requestAnimationFrame(() => {
        rafPos = 0;
        if (editEnabled) {
          positionCrumb();
          positionOverlay();
        }
      });
    }
    if (performance.now() - scrollInitAt < 280) return;
    if (!scrollReportRaf) {
      scrollReportRaf = requestAnimationFrame(() => {
        scrollReportRaf = 0;
        parent.postMessage({ type: 'os-scroll-y', y: Math.round(window.scrollY || 0) }, '*');
      });
    }
  };
  window.addEventListener('scroll', schedulePos, { passive: true, capture: true });
  window.addEventListener('resize', schedulePos, { passive: true });

  function syncDraggableAttrs(on){
    document.querySelectorAll('[data-section-id],[data-card-index],[data-hero-row]').forEach(el => {
      if (on) el.setAttribute('draggable', 'true');
      else el.removeAttribute('draggable');
    });
  }
  syncDraggableAttrs(editEnabled);

  function setEditEnabled(on, nextIds){
    editEnabled = Boolean(on);
    document.body.classList.toggle('os-edit', editEnabled);
    if (editEnabled) {
      document.body.dataset.osEditing = 'true';
    } else {
      delete document.body.dataset.osEditing;
    }
    syncDraggableAttrs(editEnabled);
    if (!editEnabled) {
      if (cornerDrag) {
        try { cornerDrag.btn.releasePointerCapture(cornerDrag.pointerId); } catch {}
        cornerDrag.btn.classList.remove('is-active');
        cornerDrag = null;
      }
      dragKind = null;
      dragValue = null;
      crumbExpanded = false;
      hideGeomBadge();
      hideSnapGuides();
      hideTag();
      hideCrumb();
      clearAncestorPreview();
      clearDrops();
      document.querySelectorAll('[contenteditable="true"]').forEach(el => el.blur());
      document.querySelectorAll('.os-selected').forEach(el => el.classList.remove('os-selected'));
    } else if (Array.isArray(nextIds)) {
      markSelected(nextIds);
    } else if (selectedIds.length) {
      markSelected(selectedIds);
    }
  }

  document.addEventListener('mouseover', e => {
    if (!editEnabled) return;
    if (cornerDrag) return;
    if (cornerLayer && cornerLayer.contains(e.target)) return;
    if (crumbEl && crumbEl.contains(e.target)) return hideTag();
    const el = e.target && e.target.closest ? e.target.closest('[data-el]') : null;
    if (!el || dragKind) return hideTag();
    showTag(el);
  });

  document.addEventListener('mouseout', e => {
    if (!editEnabled) return;
    if (cornerDrag) return;
    if (cornerLayer && e.relatedTarget && cornerLayer.contains(e.relatedTarget)) return;
    if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('[data-el]')) {
      hideTag();
    }
  });

  document.addEventListener('click', e => {
    if (!editEnabled) return;
    if (crumbEl && crumbEl.contains(e.target)) return;
    if (justDragged) {
      justDragged = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const el = e.target && e.target.closest ? e.target.closest('[data-el]') : null;
    if (!el) return;
    if (el.getAttribute('contenteditable') === 'true') return;
    e.preventDefault();
    e.stopPropagation();
    const id = el.getAttribute('data-el');
    const inHeaderNav = Boolean(el.closest && el.closest('nav[data-el="header-nav"]'));
    if (inHeaderNav && !e.shiftKey && id !== 'brand') {
      const navPageLink = el.closest('[data-page-link]');
      if (navPageLink) {
        const targetPageId = navPageLink.getAttribute('data-page-link');
        if (targetPageId) {
          hideTag();
          parent.postMessage({ type: 'os-navigate-page', pageId: targetPageId }, '*');
          return;
        }
      }
      const navAnchor = el.closest('a[href]');
      if (navAnchor) {
        const href = navAnchor.getAttribute('href') || '';
        if (href.startsWith('#page-')) {
          hideTag();
          parent.postMessage({ type: 'os-navigate-page-slug', slug: href.slice(6) }, '*');
          return;
        }
        if (href.startsWith('#')) {
          const secId = href.slice(1);
          const localTarget = secId && secId !== 'top' ? document.getElementById(secId) : null;
          if (localTarget) {
            hideTag();
            localTarget.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
            return;
          }
          if (secId && secId !== 'top') {
            hideTag();
            parent.postMessage({ type: 'os-navigate-section', sectionId: secId }, '*');
            return;
          }
        }
      }
    }
    if (crumbExpanded && id && id === selectedIds[selectedIds.length - 1] && !e.shiftKey) {
      crumbExpanded = false;
      renderCrumb();
      return;
    }
    if (e.shiftKey && id) {
      const next = selectedIds.includes(id)
        ? selectedIds.filter(item => item !== id)
        : selectedIds.concat(id);
      markSelected(next);
      parent.postMessage(describe(el, true, false), '*');
    } else {
      crumbExpanded = false;
      markSelected(id);
      parent.postMessage(describe(el, false, false), '*');
    }
    hideTag();
  }, true);

  document.addEventListener('keydown', e => {
    if (!editEnabled) return;
    if (e.key === 'Escape' && document.activeElement?.getAttribute('contenteditable') !== 'true') {
      if (crumbExpanded) {
        crumbExpanded = false;
        renderCrumb();
        return;
      }
      markSelected('');
      parent.postMessage({ type: 'os-deselect' }, '*');
    }
  });

`
