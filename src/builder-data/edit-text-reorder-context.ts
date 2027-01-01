export const editTextReorderContext=`  document.addEventListener('dblclick', e => {
    if (!editEnabled) return;
    if (crumbEl && crumbEl.contains(e.target)) return;
    const el = e.target && e.target.closest ? e.target.closest('[data-el]') : null;
    if (!el) return;
    const id = el.getAttribute('data-el') || '';
    const tag = el.tagName.toLowerCase();
    if (tag === 'img' || tag === 'video' || isContainerEl(el, id)) return;
    e.preventDefault();
    e.stopPropagation();
    markSelected(id);
    parent.postMessage(describe(el, false, false), '*');
    hideCrumb();
    el.setAttribute('contenteditable', 'true');
    el.classList.toggle('is-dark-tint', isSurfaceLight(el));
    el.setAttribute('draggable', 'false');
    el.focus();
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(range);

    let dirtySent = false;
    const onInput = () => {
      if (dirtySent) return;
      dirtySent = true;
      parent.postMessage({ type: 'os-dirty-edit' }, '*');
    };
    const finish = () => {
      el.removeAttribute('contenteditable');
      if (el.hasAttribute('data-hero-row') || el.hasAttribute('data-card-index')) el.setAttribute('draggable', 'true');
      el.removeEventListener('blur', finish);
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('input', onInput);
      parent.postMessage({ type: 'os-update-text', id, text: (el.innerText || '').trim() }, '*');
      renderCrumb();
    };
    const onKey = ev => {
      if (ev.key === 'Escape') { ev.preventDefault(); el.blur(); }
      if (ev.key === 'Enter' && !ev.shiftKey && tag !== 'h1') { ev.preventDefault(); el.blur(); }
    };
    el.addEventListener('blur', finish);
    el.addEventListener('keydown', onKey);
    el.addEventListener('input', onInput);
  }, true);

  document.addEventListener('dragstart', e => {
    if (!editEnabled) { e.preventDefault(); return; }
    const card = e.target.closest ? e.target.closest('[data-card-index]') : null;
    const row = e.target.closest ? e.target.closest('[data-hero-row]') : null;
    const sec = e.target.closest ? e.target.closest('[data-section-id]') : null;
    const target = card || row || sec;
    if (!target || target.getAttribute('contenteditable') === 'true') {
      e.preventDefault();
      return;
    }
    if (card) {
      dragKind = 'card';
      dragValue = Number(card.getAttribute('data-card-index'));
    } else if (row) {
      dragKind = 'hero-row';
      dragValue = row.getAttribute('data-hero-row');
    } else if (sec) {
      dragKind = 'section';
      dragValue = sec.getAttribute('data-section-id');
    }
    target.setAttribute('data-dragging', 'true');
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', String(dragValue)); } catch {}
    hideTag();
    hideCrumb();
  });

  document.addEventListener('dragover', e => {
    if (!editEnabled || !dragKind) return;
    let target = null;
    if (dragKind === 'card') target = e.target.closest('[data-card-index]');
    else if (dragKind === 'hero-row') target = e.target.closest('[data-hero-row]');
    else if (dragKind === 'section') target = e.target.closest('[data-section-id]');
    if (!target) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    document.querySelectorAll('[data-drop]').forEach(el => { if (el !== target) el.removeAttribute('data-drop'); });
    const rect = target.getBoundingClientRect();
    const after = dragKind === 'card'
      ? (e.clientX - rect.left) > rect.width / 2
      : (e.clientY - rect.top) > rect.height / 2;
    target.setAttribute('data-drop', after ? 'after' : 'before');
  });

  document.addEventListener('drop', e => {
    if (!editEnabled || !dragKind) return;
    let target = null;
    if (dragKind === 'card') target = e.target.closest('[data-card-index]');
    else if (dragKind === 'hero-row') target = e.target.closest('[data-hero-row]');
    else if (dragKind === 'section') target = e.target.closest('[data-section-id]');
    const pos = target ? target.getAttribute('data-drop') || 'before' : 'before';
    if (target) {
      e.preventDefault();
      if (dragKind === 'card') {
        const toIndex = Number(target.getAttribute('data-card-index'));
        if (toIndex !== dragValue) {
          parent.postMessage({ type: 'os-reorder-cards', fromIndex: dragValue, toIndex, position: pos }, '*');
        }
      } else if (dragKind === 'hero-row') {
        const toId = target.getAttribute('data-hero-row');
        if (toId && toId !== dragValue) {
          parent.postMessage({ type: 'os-reorder-hero-rows', fromId: dragValue, toId, position: pos }, '*');
        }
      } else if (dragKind === 'section') {
        const toId = target.getAttribute('data-section-id');
        if (toId && toId !== dragValue) {
          parent.postMessage({ type: 'os-reorder-sections', fromId: dragValue, toId, position: pos }, '*');
        }
      }
    }
    dragKind = null;
    dragValue = null;
    justDragged = true;
    setTimeout(() => { justDragged = false; }, 120);
    clearDrops();
  });

  document.addEventListener('dragend', () => {
    dragKind = null;
    dragValue = null;
    clearDrops();
    renderCrumb();
  });

  document.addEventListener('contextmenu', e => {
    if (!editEnabled) return;
    if (crumbEl && crumbEl.contains(e.target)) return;
    const el = e.target && e.target.closest ? e.target.closest('[data-el]') : null;
    if (!el) return;
    const id = el.getAttribute('data-el');
    if (!id) return;
    e.preventDefault();
    e.stopPropagation();
    markSelected(id);
    parent.postMessage({
      type: 'os-context-menu',
      clientX: e.clientX,
      clientY: e.clientY,
      element: describe(el, false, false),
    }, '*');
  }, true);

`
