import {OWNER_LOCAL_ONLY} from '../localOnlyMode'

export const editMessageBridge=`  window.addEventListener('message', e => {
    const msg = e.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'os-set-edit-mode') {
      setEditEnabled(Boolean(msg.enabled), Array.isArray(msg.selectedIds) ? msg.selectedIds : undefined);
    } else if (msg.type === 'os-set-selected') {
      if (editEnabled) markSelected(Array.isArray(msg.ids) ? msg.ids : msg.id);
    } else if (msg.type === 'os-focus-element' && e.source===parent && typeof msg.id==='string') {
      const matches=document.querySelectorAll('[data-el="' + CSS.escape(msg.id) + '"]');
      if(matches.length===1&&matches[0].getClientRects().length){if(editEnabled)markSelected(msg.id);matches[0].scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});}
    } else if (msg.type === 'os-preview-style' && msg.id && msg.patch) {
      const target = document.querySelector('[data-el="' + CSS.escape(msg.id) + '"]');
      if (target) {
        if (msg.patch.backgroundColor !== undefined) target.style.background = msg.patch.backgroundColor;
        if (msg.patch.contrastMode && ['auto','light','dark'].includes(msg.patch.contrastMode)) {
          target.dataset.osContrastMode=msg.patch.contrastMode;
          target.removeAttribute('data-os-explicit-color');target.style.color='';
        }
        if (msg.patch.color !== undefined) {
          target.style.color = msg.patch.color;
          target.removeAttribute('data-os-contrast-mode');target.setAttribute('data-os-explicit-color','');
          if (msg.id === 'header') {
            target.querySelectorAll('nav a').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if (msg.id === 'section-journeys') {
            target.querySelectorAll('.section-label, h2, .all').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if ((msg.id === 'section-about' || msg.id === 'section-contact')) {
            target.querySelectorAll('.section-label, h2, p').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if (msg.id === 'section-pricing') {
            target.querySelectorAll('.section-label, h2, .sub').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if (msg.id === 'section-testimonials') {
            target.querySelectorAll('.section-label, h2').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if (msg.id === 'section-faq') {
            target.querySelectorAll('.section-label, h2').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if (msg.id === 'section-hero') {
            target.querySelectorAll('.kicker, h1, .intro').forEach(node => {
              if (!node.style.color) node.style.color = msg.patch.color;
            });
          } else if (msg.id === 'body' || msg.id === 'main') {
            target.querySelectorAll('#journeys .section-label, #journeys h2, #journeys .all, #about .section-label, #about h2, #about p, #contact-details h2, #contact-details p, #pricing .section-label, #pricing h2, #pricing .sub, #testimonials .section-label, #testimonials h2, #faq .section-label, #faq h2').forEach(node => {
              const sec = node.closest('[data-section-id]');
              if (!sec || !sec.style.color) {
                if (!node.style.color) node.style.color = msg.patch.color;
              }
            });
          }
        }
        if ('fontFamily' in msg.patch) {
          if (msg.patch.fontFamily) {
            const rawFam = String(msg.patch.fontFamily).split(',')[0].replace(/^['"]+|['"]+$/g, '').trim();
            if (${!OWNER_LOCAL_ONLY} && rawFam && !document.querySelector('link[data-os-gfont="' + CSS.escape(rawFam.toLowerCase()) + '"]')) {
              const link = document.createElement('link');
              link.rel = 'stylesheet';
              const enc = encodeURIComponent(rawFam).replace(/%20/g, '+');
              link.href = 'https://fonts.googleapis.com/css2?family=' + enc + ':ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,600;1,700&display=swap';
              link.setAttribute('data-os-gfont', rawFam.toLowerCase());
              document.head.appendChild(link);
            }
            target.style.fontFamily = msg.patch.fontFamily;
          } else {
            target.style.fontFamily = '';
          }
        }
        if (msg.patch.fontSize !== undefined) target.style.fontSize = msg.patch.fontSize;
        if (msg.patch.fontWeight !== undefined) target.style.fontWeight = msg.patch.fontWeight;
        if ('fontStyle' in msg.patch) target.style.fontStyle = msg.patch.fontStyle || '';
        if ('textTransform' in msg.patch) target.style.textTransform = msg.patch.textTransform || '';
        if (msg.patch.letterSpacing !== undefined) target.style.letterSpacing = msg.patch.letterSpacing;
        if (msg.patch.lineHeight !== undefined) target.style.lineHeight = msg.patch.lineHeight;
        if (msg.patch.opacity !== undefined) target.style.opacity = msg.patch.opacity;
        if (msg.patch.filter !== undefined) target.style.filter = msg.patch.filter;
        if (msg.patch.aspectRatio !== undefined) target.style.aspectRatio = msg.patch.aspectRatio;
        if (msg.patch.objectFit !== undefined) target.style.objectFit = msg.patch.objectFit;
        if ('padding' in msg.patch) {
          target.style.padding = msg.patch.padding || '';
        }
        if ('margin' in msg.patch) {
          if (msg.patch.margin) {
            target.style.margin = msg.patch.margin;
            const nums = String(msg.patch.margin).match(/-?\\d+(?:\\.\\d+)?/g);
            target.toggleAttribute('data-inset', !!nums && nums.some(n => Number(n) !== 0));
          } else {
            target.style.margin = '';
            target.removeAttribute('data-inset');
          }
        }
        if ('minHeight' in msg.patch) {
          target.style.minHeight = msg.patch.minHeight || '';
        }
        if (msg.patch.borderRadius !== undefined) target.style.borderRadius = msg.patch.borderRadius;
        if (msg.patch.textAlign !== undefined) target.style.textAlign = msg.patch.textAlign;
        if (msg.patch.gridColumns !== undefined) target.style.setProperty('--os-grid-cols', msg.patch.gridColumns);
        if (msg.patch.width !== undefined){target.style.width=msg.patch.width;target.style.maxWidth='100%';target.style.flexShrink='0';target.setAttribute('data-os-sized','1');}
        if (msg.patch.height !== undefined){target.style.height=msg.patch.height;target.setAttribute('data-os-sized','1');}
        if (msg.patch.transform !== undefined)target.style.transform=msg.patch.transform;
        window.osRefreshContextContrast?.();
        schedulePos();
      }
    } else if (msg.type === 'os-preview-text' && msg.id && typeof msg.text === 'string') {
      const target = document.querySelector('[data-el="' + CSS.escape(msg.id) + '"]');
      if (target) {
        const hasIconChildren = target.querySelector('svg, .arrow, [aria-hidden="true"]');
        if (!hasIconChildren) {
          target.textContent = msg.text;
        } else {
          let updated = false;
          for (let i = 0; i < target.childNodes.length; i++) {
            const node = target.childNodes[i];
            if (node.nodeType === 3 && (node.nodeValue || '').trim().length > 0) {
              node.nodeValue = msg.id === 'brand' ? msg.text : (msg.text + ' ');
              updated = true;
              break;
            }
          }
          if (!updated) {
            const firstHidden = target.querySelector('.arrow, [aria-hidden="true"]');
            if (msg.id === 'brand') {
              target.appendChild(document.createTextNode(msg.text));
            } else if (firstHidden && firstHidden.parentNode === target) {
              target.insertBefore(document.createTextNode(msg.text + ' '), firstHidden);
            } else {
              target.appendChild(document.createTextNode(msg.text));
            }
          }
        }
        schedulePos();
      }
    }
  });

  if (editEnabled && selectedIds.length) markSelected(selectedIds);
})();
</script>`
