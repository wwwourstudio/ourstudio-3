export function pixelWaveScript(_defaultAccent: string) {
  return `
<style>
  [data-os-pos-fix="1"]{position:relative!important}
  .os-sec-overlay{
    position:absolute;
    inset:0;
    pointer-events:none!important;
    overflow:hidden;
    border-radius:inherit;
    z-index:40;
    opacity:0;
    transition:opacity 220ms ease;
    contain:layout style paint;
  }
  .os-sec-overlay.is-active{opacity:1}
  .os-sec-overlay.is-commit{opacity:1;animation:os-ov-commit-fade 1100ms ease forwards}
  .os-sec-overlay::before{
    content:'';
    position:absolute;
    inset:0;
    background:rgba(14,14,16,0.16);
    pointer-events:none;
  }
  .os-sec-overlay-dots{
    position:absolute;
    inset:0;
    background-image:radial-gradient(rgba(255,255,255,0.52) 1.35px, transparent 1.35px);
    background-size:14px 14px;
    background-position:center;
    pointer-events:none;
    will-change:opacity,transform;
    animation:os-ov-dots-pulse 2.2s ease-in-out infinite;
  }
  .os-sec-overlay-sweep{
    position:absolute;
    inset:0;
    background:linear-gradient(108deg, transparent 18%, rgba(255,255,255,0.22) 46%, rgba(255,255,255,0.06) 56%, transparent 78%);
    background-size:240% 100%;
    pointer-events:none;
    will-change:background-position,opacity;
    animation:os-ov-sweep 2.1s linear infinite;
  }
  .os-sec-overlay.is-commit{
    opacity:1;
    transition:none;
    animation:os-ov-commit-fade 1050ms cubic-bezier(0.22,1,0.36,1) forwards;
  }
  .os-sec-overlay.is-commit::before{
    background:linear-gradient(100deg, rgba(16,16,18,0.48) 0%, rgba(255,255,255,0.08) 52%, rgba(16,16,18,0.04) 100%);
    clip-path:inset(0 0 0 0);
    animation:os-ov-curtain-reveal 780ms cubic-bezier(0.22,1,0.36,1) forwards;
  }
  .os-sec-overlay.is-commit .os-sec-overlay-dots{
    background-image:radial-gradient(rgba(255,255,255,0.88) 1.55px, transparent 1.7px);
    background-size:13px 13px;
    -webkit-mask-image:linear-gradient(105deg, transparent 0%, #000 32%, #000 68%, transparent 100%);
    mask-image:linear-gradient(105deg, transparent 0%, #000 32%, #000 68%, transparent 100%);
    -webkit-mask-size:260% 100%;
    mask-size:260% 100%;
    animation:os-ov-commit-dots 960ms cubic-bezier(0.22,1,0.36,1) forwards;
  }
  .os-sec-overlay.is-commit .os-sec-overlay-sweep{
    animation:os-ov-sweep 920ms cubic-bezier(0.22,1,0.36,1) forwards;
  }
  [data-os-revealing="1"]{
    animation:os-target-reveal 640ms cubic-bezier(0.22,1,0.36,1) both;
  }
  @keyframes os-ov-dots-pulse{
    0%,100%{opacity:0.35;transform:scale(1)}
    50%{opacity:0.88;transform:scale(1.015)}
  }
  @keyframes os-ov-sweep{
    0%{background-position:155% 0;opacity:0}
    18%{opacity:1}
    82%{opacity:0.9}
    100%{background-position:-65% 0;opacity:0}
  }
  @keyframes os-ov-curtain-reveal{
    0%{clip-path:inset(0 0 0 0);opacity:0.95}
    100%{clip-path:inset(0 0 0 100%);opacity:0}
  }
  @keyframes os-ov-commit-fade{
    0%{opacity:0}
    10%{opacity:1}
    78%{opacity:0.9}
    100%{opacity:0}
  }
  @keyframes os-ov-commit-dots{
    0%{
      opacity:0;
      transform:scale(0.99);
      -webkit-mask-position:160% 0;
      mask-position:160% 0;
    }
    20%{opacity:0.96}
    75%{opacity:0.75}
    100%{
      opacity:0;
      transform:scale(1.02);
      -webkit-mask-position:-60% 0;
      mask-position:-60% 0;
    }
  }
  @keyframes os-target-reveal{
    0%{opacity:0.42;filter:blur(2.5px)}
    45%{opacity:0.9;filter:blur(0.4px)}
    100%{opacity:1;filter:blur(0)}
  }
  @media(prefers-reduced-motion:reduce){
    .os-sec-overlay-dots,.os-sec-overlay-sweep,.os-sec-overlay.is-commit,.os-sec-overlay.is-commit::before,[data-os-revealing="1"]{animation:none!important}
  }
</style>
<script>
(function(){
  let lastWaveKey = -1;
  const activeMap = new Map();

  function filterTargets(rawIds){
    const ids = Array.isArray(rawIds)
      ? Array.from(new Set(rawIds.filter(id => typeof id === 'string' && /^[a-z0-9_-]+$/i.test(id) && id !== 'body' && id !== 'main')))
      : [];
    const els = [];
    const seen = new Set();
    ids.forEach(id => {
      const el = document.querySelector('[data-el="' + CSS.escape(id) + '"]');
      if (el && el !== document.body && !seen.has(el)) {
        seen.add(el);
        els.push(el);
      }
    });
    return els;
  }

  function removeOverlay(el){
    const rec = activeMap.get(el);
    if (!rec) return;
    if (rec.timer) window.clearTimeout(rec.timer);
    if (rec.revealTimer) window.clearTimeout(rec.revealTimer);
    if (rec.overlay && rec.overlay.parentNode) rec.overlay.parentNode.removeChild(rec.overlay);
    if (rec.posFixed && rec.host) {
      rec.host.removeAttribute('data-os-pos-fix');
    }
    if (rec.host) {
      rec.host.removeAttribute('data-os-revealing');
    }
    activeMap.delete(el);
  }

  function clearByMode(mode){
    Array.from(activeMap.entries()).forEach(([el, rec]) => {
      if (rec.mode === mode) {
        if (mode === 'skeleton') {
          rec.overlay.classList.remove('is-active');
          if (rec.timer) window.clearTimeout(rec.timer);
          rec.timer = window.setTimeout(() => removeOverlay(el), 240);
        } else {
          removeOverlay(el);
        }
      }
    });
  }

  function mountOverlay(el, mode){
    removeOverlay(el);
    const isVoid = el.tagName === 'IMG' || el.tagName === 'VIDEO' || el.tagName === 'INPUT';
    const host = isVoid ? (el.offsetParent || el.parentElement) : el;
    if (!host || host === document.documentElement || host === document.body) return;

    let posFixed = false;
    const cs = window.getComputedStyle(host);
    if (cs.position === 'static') {
      host.setAttribute('data-os-pos-fix', '1');
      posFixed = true;
    }

    const ov = document.createElement('div');
    ov.className = 'os-sec-overlay' + (mode === 'commit' ? ' is-commit' : '');
    ov.setAttribute('aria-hidden', 'true');
    ov.setAttribute('data-os-overlay', '1');

    if (isVoid) {
      const hr = host.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      ov.style.inset = 'auto';
      ov.style.left = Math.round(er.left - hr.left) + 'px';
      ov.style.top = Math.round(er.top - hr.top) + 'px';
      ov.style.width = Math.round(er.width) + 'px';
      ov.style.height = Math.round(er.height) + 'px';
      const ecs = window.getComputedStyle(el);
      ov.style.borderRadius = ecs.borderRadius || 'inherit';
    }

    const dots = document.createElement('div');
    dots.className = 'os-sec-overlay-dots';
    const sweep = document.createElement('div');
    sweep.className = 'os-sec-overlay-sweep';
    ov.appendChild(dots);
    ov.appendChild(sweep);
    host.appendChild(ov);

    let timer = 0;
    let revealTimer = 0;
    if (mode === 'skeleton') {
      requestAnimationFrame(() => ov.classList.add('is-active'));
    } else {
      host.setAttribute('data-os-revealing', '1');
      revealTimer = window.setTimeout(() => host.removeAttribute('data-os-revealing'), 680);
      timer = window.setTimeout(() => removeOverlay(el), 1120);
    }

    activeMap.set(el, { overlay: ov, host, posFixed, mode, timer, revealTimer });
  }

  window.addEventListener('message', e => {
    const msg = e.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'os-set-skeleton') {
      clearByMode('skeleton');
      const els = filterTargets(msg.ids);
      els.forEach(el => mountOverlay(el, 'skeleton'));
    } else if (msg.type === 'os-clear-skeleton') {
      clearByMode('skeleton');
    } else if (msg.type === 'os-play-wave') {
      if (typeof msg.key === 'number' && msg.key === lastWaveKey) return;
      if (typeof msg.key === 'number') lastWaveKey = msg.key;
      clearByMode('skeleton');
      const els = filterTargets(msg.ids);
      els.forEach(el => mountOverlay(el, 'commit'));
    }
  });
})();
</script>`
}
