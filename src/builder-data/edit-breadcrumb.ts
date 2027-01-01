export const editBreadcrumb=`  function renderCrumb(){
    if (!crumbEl || dragKind) return hideCrumb();
    const activeEl = document.activeElement;
    if (activeEl && activeEl.getAttribute && activeEl.getAttribute('contenteditable') === 'true') return hideCrumb();
    const activeId = selectedIds[selectedIds.length - 1];
    if (!activeId) return hideCrumb();
    const el = document.querySelector('[data-el="' + CSS.escape(activeId) + '"]');
    if (!el) return hideCrumb();
    const chain = getChain(el);
    if (!chain.length) return hideCrumb();

    crumbEl.innerHTML = '';
    crumbEl.classList.toggle('is-expanded', crumbExpanded);

    if (!crumbExpanded) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'os-crumb-chip';
      chip.title = 'Click to expand element path for #' + activeId;
      chip.setAttribute('aria-expanded', 'false');
      chip.setAttribute('aria-label', 'Expand path for ' + crumbLabel(el));

      const dot = document.createElement('span');
      dot.className = 'os-crumb-chip-dot';
      dot.setAttribute('aria-hidden', 'true');
      chip.appendChild(dot);

      const label = document.createElement('span');
      label.textContent = crumbLabel(el);
      chip.appendChild(label);

      if (chain.length > 1) {
        const chev = document.createElement('span');
        chev.className = 'os-crumb-chev';
        chev.setAttribute('aria-hidden', 'true');
        chev.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';
        chip.appendChild(chev);
      }

      chip.addEventListener('click', ev => {
        ev.preventDefault();
        ev.stopPropagation();
        crumbExpanded = true;
        renderCrumb();
      });
      crumbEl.appendChild(chip);
      crumbEl.style.display = 'flex';
      positionCrumb();
      return;
    }

    chain.forEach((node, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.className = 'os-crumb-sep';
        sep.textContent = '›';
        sep.setAttribute('aria-hidden', 'true');
        crumbEl.appendChild(sep);
      }
      const id = node.getAttribute('data-el') || '';
      const isLast = idx === chain.length - 1;
      const inMulti = !isLast && selectedIds.includes(id);
      const btn = document.createElement('button');
      btn.type = 'button';
      if (isLast) btn.className = 'is-active';
      btn.title = (isLast ? 'Selected: ' : 'Click to select · Shift+click to add to chat: ') + '<' + node.tagName.toLowerCase() + '> #' + id;
      if (inMulti) {
        const dot = document.createElement('span');
        dot.className = 'os-crumb-dot';
        btn.appendChild(dot);
      }
      const txt = document.createElement('span');
      txt.textContent = crumbLabel(node);
      btn.appendChild(txt);

      btn.addEventListener('mouseenter', () => {
        clearAncestorPreview();
        if (!isLast) {
          previewAncestorEl = node;
          node.classList.add('os-ancestor-preview');
          node.classList.toggle('is-dark-tint', isSurfaceLight(node));
        }
      });
      btn.addEventListener('mouseleave', () => {
        clearAncestorPreview();
      });
      btn.addEventListener('click', ev => {
        ev.preventDefault();
        ev.stopPropagation();
        clearAncestorPreview();
        if (ev.shiftKey && id) {
          const next = selectedIds.includes(id)
            ? selectedIds.filter(item => item !== id)
            : selectedIds.concat(id);
          markSelected(next);
          parent.postMessage(describe(node, true, false), '*');
        } else {
          crumbExpanded = false;
          markSelected(id);
          parent.postMessage(describe(node, false, false), '*');
        }
      });
      crumbEl.appendChild(btn);
    });

    if (chain.length > 1) {
      const parentNode = chain[chain.length - 2];
      const parentId = parentNode.getAttribute('data-el') || '';
      const div = document.createElement('span');
      div.className = 'os-crumb-div';
      crumbEl.appendChild(div);

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'os-crumb-parent';
      upBtn.title = 'Instantly select parent container (#' + parentId + ')';
      upBtn.setAttribute('aria-label', 'Select parent container ' + parentId);
      upBtn.innerHTML = '<svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5m-6 6 6-6 6 6"/></svg><span>Parent</span>';
      upBtn.addEventListener('mouseenter', () => {
        clearAncestorPreview();
        previewAncestorEl = parentNode;
        parentNode.classList.add('os-ancestor-preview');
      });
      upBtn.addEventListener('mouseleave', clearAncestorPreview);
      upBtn.addEventListener('click', ev => {
        ev.preventDefault();
        ev.stopPropagation();
        clearAncestorPreview();
        crumbExpanded = false;
        markSelected(parentId);
        parent.postMessage(describe(parentNode, false, false), '*');
      });
      crumbEl.appendChild(upBtn);

      if (!selectedIds.includes(parentId)) {
        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'os-crumb-act';
        addBtn.title = 'Add wrapping parent (#' + parentId + ') to chat';
        addBtn.setAttribute('aria-label', 'Add parent ' + parentId + ' to chat');
        addBtn.textContent = '+';
        addBtn.addEventListener('mouseenter', () => {
          clearAncestorPreview();
          previewAncestorEl = parentNode;
          parentNode.classList.add('os-ancestor-preview');
        });
        addBtn.addEventListener('mouseleave', clearAncestorPreview);
        addBtn.addEventListener('click', ev => {
          ev.preventDefault();
          ev.stopPropagation();
          clearAncestorPreview();
          const next = [parentId].concat(selectedIds.filter(item => item !== parentId));
          markSelected(next);
          parent.postMessage(describe(parentNode, true, true), '*');
        });
        crumbEl.appendChild(addBtn);
      }
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'os-crumb-close';
    closeBtn.title = 'Collapse path';
    closeBtn.setAttribute('aria-label', 'Collapse element path');
    closeBtn.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>';
    closeBtn.addEventListener('click', ev => {
      ev.preventDefault();
      ev.stopPropagation();
      clearAncestorPreview();
      crumbExpanded = false;
      renderCrumb();
    });
    crumbEl.appendChild(closeBtn);

    crumbEl.style.display = 'flex';
    positionCrumb();
    crumbEl.scrollLeft = crumbEl.scrollWidth;
  }

`
