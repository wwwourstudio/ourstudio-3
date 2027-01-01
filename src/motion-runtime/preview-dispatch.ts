export const MOTION_PREVIEW_DISPATCH = `  function initAll() {
    document.querySelectorAll('[data-anim-scroll]').forEach(setupScroll);
    document.querySelectorAll('[data-anim-hover]').forEach(el => {
      ensureInlineBlock(el);
      if (el.getAttribute('data-anim-hover') === 'tilt') setupTilt(el);
    });
    document.querySelectorAll('[data-anim-shader]').forEach(setupShader);
    updateParallax();
  }
  initAll();

  window.addEventListener('message', e => {
    const msg = e.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'os-preview-anim' && msg.id && msg.anim) {
      const target = document.querySelector('[data-el="' + CSS.escape(msg.id) + '"]');
      if (!target) return;
      const a = msg.anim;
      if (a.scroll && a.scroll !== 'none') {
        target.setAttribute('data-anim-scroll', a.scroll);
        target.setAttribute('data-anim-scroll-mode', a.scrollMode || 'in-out');
        setupScroll(target);
      } else {
        target.removeAttribute('data-anim-scroll');
        target.removeAttribute('data-anim-scroll-mode');
        target.style.removeProperty('--os-parallax');
        target.classList.add('os-in-view');
        if (io) io.unobserve(target);
      }
      if (a.hover && a.hover !== 'none') {
        target.setAttribute('data-anim-hover', a.hover);
        ensureInlineBlock(target);
        if (a.hover === 'tilt') setupTilt(target);
      } else {
        target.removeAttribute('data-anim-hover');
      }
      if (a.shader && a.shader !== 'none') {
        target.setAttribute('data-anim-shader', a.shader);
        target.setAttribute('data-anim-shader-trigger', a.shaderTrigger || 'always');
        target.setAttribute('data-anim-shader-intensity', String(a.shaderIntensity ?? 0.65));
        target.setAttribute('data-anim-shader-speed', a.shaderSpeed || 'medium');
        setupShader(target);
      } else {
        target.removeAttribute('data-anim-shader');
        destroyShader(target);
      }
    } else if (msg.type === 'os-replay-anim' && msg.id) {
      const target = document.querySelector('[data-el="' + CSS.escape(msg.id) + '"]');
      if (!target) return;
      const scrollType = target.getAttribute('data-anim-scroll');
      if (scrollType && scrollType !== 'none' && scrollType !== 'parallax' && scrollType !== 'genie-scroll' && scrollType !== 'scroll-video') {
        ensureInlineBlock(target);
        target.classList.remove('os-in-view');
        void target.offsetWidth;
        requestAnimationFrame(() => requestAnimationFrame(() => target.classList.add('os-in-view')));
      }
      if (scrollType === 'parallax') {
        updateParallax();
      }
      if (target.getAttribute('data-anim-shader') && target.getAttribute('data-anim-shader') !== 'none') {
        setupShader(target);
      }
    }
  });
})();
</script>
`
