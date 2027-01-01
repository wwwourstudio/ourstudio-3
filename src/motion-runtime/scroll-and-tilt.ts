export const MOTION_SCROLL_AND_TILT = `  // Scroll-in / scroll-out IntersectionObserver (low threshold so tall sections always trigger)
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          const el = entry.target;
          const mode = el.getAttribute('data-anim-scroll-mode') || 'in-out';
          if (entry.isIntersecting) {
            el.classList.add('os-in-view');
          } else if (mode === 'in-out') {
            el.classList.remove('os-in-view');
          }
        });
      }, { threshold: 0.02, rootMargin: '0px 0px -4% 0px' })
    : null;

  function setupScroll(el) {
    const type = el.getAttribute('data-anim-scroll');
    if (!type || type === 'none') {
      el.classList.add('os-in-view');
      el.style.removeProperty('--os-parallax');
      if (io) io.unobserve(el);
      return;
    }
    ensureInlineBlock(el);
    if (REDUCED || type === 'parallax' || type === 'genie-scroll' || type === 'scroll-video') {
      el.classList.add('os-in-view');
      if (io) io.unobserve(el);
      if (type === 'parallax') updateParallax();
      return;
    }
    el.style.removeProperty('--os-parallax');
    if (io) {
      io.observe(el);
      // Reveal immediately if already inside the viewport so edits never flash blank.
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      if (rect.top < vh * 0.96 && rect.bottom > 0) {
        el.classList.add('os-in-view');
      }
    } else {
      el.classList.add('os-in-view');
    }
  }

  function updateParallax() {
    const els = document.querySelectorAll('[data-anim-scroll="parallax"]');
    if (!els.length) return;
    const vh = window.innerHeight || 1;
    els.forEach(el => {
      const rect = el.getBoundingClientRect();
      const progress = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
      const offset = Math.max(-44, Math.min(44, progress * -48));
      el.style.setProperty('--os-parallax', offset.toFixed(1) + 'px');
    });
  }
  window.addEventListener('scroll', updateParallax, { passive: true });
  window.addEventListener('resize', updateParallax, { passive: true });

  // 3D tilt hover
  function setupTilt(el) {
    ensureInlineBlock(el);
    if (el.dataset.osTiltBound) return;
    el.dataset.osTiltBound = '1';
    el.addEventListener('pointermove', e => {
      if (el.getAttribute('data-anim-hover') !== 'tilt') return;
      const rect = el.getBoundingClientRect();
      const rx = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * -10;
      const ry = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 10;
      el.style.setProperty('--os-rx', rx.toFixed(2) + 'deg');
      el.style.setProperty('--os-ry', ry.toFixed(2) + 'deg');
    }, { passive: true });
    el.addEventListener('pointerleave', () => {
      el.style.setProperty('--os-rx', '0deg');
      el.style.setProperty('--os-ry', '0deg');
    });
  }

`
