export const editPointerGeometry=`  function hideTag(){
    if (cornerDrag) return;
    hoveredEl = null;
    if (tagEl) tagEl.style.display = 'none';
    if(editEnabled&&selectedIds.length){positionOverlay();return;}
    if (overlayEl) overlayEl.classList.remove('is-visible');
    hideCorners();
  }

  cornerBtns.forEach(btn => {
    btn.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); });
    btn.addEventListener('mousedown', ev => { ev.preventDefault(); ev.stopPropagation(); });
    btn.addEventListener('pointerdown', ev => {
      const target = activeCorner || hoveredEl;
      if (!target || !target.isConnected) return;
      const id = target.getAttribute('data-el') || '';
      if (!id || id === 'body' || id === 'main') return;
      ev.preventDefault();
      ev.stopPropagation();
      const mode = btn.getAttribute('data-corner') || 'se';
      const rect = target.getBoundingClientRect();
      const baseT = parseTranslate(target.style.transform);
      cornerDrag = {
        el: target,
        id,
        mode,
        btn,
        pointerId: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        startW: Math.max(24, rect.width),
        startH: Math.max(20, rect.height),
        baseTx: baseT.x,
        baseTy: baseT.y,
        moved: false,
        lastW: Math.round(rect.width),
        lastH: Math.round(rect.height),
        lastTx: Math.round(baseT.x),
        lastTy: Math.round(baseT.y),
      };
      btn.classList.add('is-active');
      if (tagEl) tagEl.style.display = 'none';
      markSelected(id);
      parent.postMessage(describe(target, false, false), '*');
      try { btn.setPointerCapture(ev.pointerId); } catch {}
    });

    btn.addEventListener('pointermove', ev => {
      if (!cornerDrag || ev.pointerId !== cornerDrag.pointerId) return;
      ev.preventDefault();
      const dx = ev.clientX - cornerDrag.startX;
      const dy = ev.clientY - cornerDrag.startY;
      if (Math.hypot(dx, dy) > 2) cornerDrag.moved = true;
      const el = cornerDrag.el;
      if (cornerDrag.mode === 'move') {
        let tx = Math.round(cornerDrag.baseTx + dx);
        let ty = Math.round(cornerDrag.baseTy + dy);
        el.style.transform = 'translate(' + tx + 'px, ' + ty + 'px)';
        const elRect = el.getBoundingClientRect();
        const elCx = elRect.left + elRect.width / 2;
        const elCy = elRect.top + elRect.height / 2;
        const refContainer = (el.closest && el.closest('section, header, footer')) || document.body;
        const refRect = refContainer && refContainer !== document.body ? refContainer.getBoundingClientRect() : null;
        const targetCx = refRect ? refRect.left + refRect.width / 2 : window.innerWidth / 2;
        const targetCy = refRect ? refRect.top + refRect.height / 2 : window.innerHeight / 2;
        const light = isSurfaceLight(el);
        const SNAP_THRESHOLD = 6;
        let snappedX = false;
        let snappedY = false;
        if (Math.abs(elCx - targetCx) <= SNAP_THRESHOLD) {
          tx = Math.round(tx + (targetCx - elCx));
          snappedX = true;
        }
        if (Math.abs(elCy - targetCy) <= SNAP_THRESHOLD) {
          ty = Math.round(ty + (targetCy - elCy));
          snappedY = true;
        }
        if (snappedX || snappedY) {
          el.style.transform = 'translate(' + tx + 'px, ' + ty + 'px)';
        }
        if (snapV) {
          snapV.style.left = Math.round(targetCx) + 'px';
          snapV.classList.toggle('is-dark-tint', light);
          snapV.classList.toggle('is-visible', snappedX);
        }
        if (snapH) {
          snapH.style.top = Math.round(targetCy) + 'px';
          snapH.classList.toggle('is-dark-tint', light);
          snapH.classList.toggle('is-visible', snappedY);
        }
        cornerDrag.lastTx = tx;
        cornerDrag.lastTy = ty;
        showGeomBadge((tx >= 0 ? '+' : '') + tx + ', ' + (ty >= 0 ? '+' : '') + ty + ' px', ev.clientX, ev.clientY);
      } else {
        hideSnapGuides();
        const dirX = cornerDrag.mode === 'sw' ? -1 : 1;
        const dirY = cornerDrag.mode === 'ne' ? -1 : 1;
        let nextW = Math.max(24, Math.round(cornerDrag.startW + dx * dirX));
        let nextH = Math.max(20, Math.round(cornerDrag.startH + dy * dirY));
        if (ev.shiftKey && cornerDrag.startH > 0) {
          const ratio = cornerDrag.startW / cornerDrag.startH;
          nextH = Math.max(20, Math.round(nextW / ratio));
        }
        el.setAttribute('data-os-sized','1');
        el.style.width = nextW + 'px';
        el.style.maxWidth='100%';el.style.flexShrink='0';
        el.style.height = nextH + 'px';
        cornerDrag.lastW = nextW;
        cornerDrag.lastH = nextH;
        showGeomBadge(nextW + ' × ' + nextH, ev.clientX, ev.clientY);
      }
      positionOverlay();
      positionCrumb();
    });

    const endCornerDrag = ev => {
      if (!cornerDrag || (ev.pointerId !== undefined && ev.pointerId !== cornerDrag.pointerId)) return;
      const d = cornerDrag;
      cornerDrag = null;
      d.btn.classList.remove('is-active');
      hideGeomBadge();
      hideSnapGuides();
      try { d.btn.releasePointerCapture(d.pointerId); } catch {}
      if (d.moved) {
        justDragged = true;
        window.setTimeout(() => { justDragged = false; }, 120);
        if (d.mode === 'move') {
          parent.postMessage({
            type: 'os-update-geometry',
            id: d.id,
            mode: 'move',
            transform: 'translate(' + d.lastTx + 'px, ' + d.lastTy + 'px)',
          }, '*');
        } else {
          parent.postMessage({
            type: 'os-update-geometry',
            id: d.id,
            mode: 'resize',
            width: d.lastW + 'px',
            height: d.lastH + 'px',
          }, '*');
        }
      }
    };
    btn.addEventListener('pointerup', endCornerDrag);
    btn.addEventListener('pointercancel', endCornerDrag);
  });

`
