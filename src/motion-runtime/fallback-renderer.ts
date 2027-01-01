export const MOTION_FALLBACK_RENDERER = `  function destroyShader(el) {
    const existing = activeShaders.get(el);
    if (!existing) return;
    existing.stop();
    activeShaders.delete(el);
  }

  function draw2DFallback(ctx, w, h, t, effect, mx, my, intensity, isLight) {
    ctx.clearRect(0, 0, w, h);
    const k = isLight ? 0.65 : 1.0;
    if (effect === 'wave') {
      const layers = isLight
        ? [
            { amp: h * 0.08, freq: 2.2, speed: 1.7, y: h * 0.58, color: 'rgba(14,116,184,' + (0.24 * intensity) + ')' },
            { amp: h * 0.06, freq: 3.1, speed: -1.3, y: h * 0.44, color: 'rgba(116,158,20,' + (0.20 * intensity) + ')' },
            { amp: h * 0.05, freq: 4.0, speed: 2.1, y: h * 0.72, color: 'rgba(124,72,202,' + (0.16 * intensity) + ')' },
          ]
        : [
            { amp: h * 0.08, freq: 2.2, speed: 1.7, y: h * 0.58, color: 'rgba(125,211,252,' + (0.34 * intensity) + ')' },
            { amp: h * 0.06, freq: 3.1, speed: -1.3, y: h * 0.44, color: 'rgba(230,246,106,' + (0.26 * intensity) + ')' },
            { amp: h * 0.05, freq: 4.0, speed: 2.1, y: h * 0.72, color: 'rgba(219,197,255,' + (0.24 * intensity) + ')' },
          ];
      layers.forEach(l => {
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += Math.max(8, w / 36)) {
          const nx = x / Math.max(1, w);
          const y = l.y + Math.sin(nx * Math.PI * 2 * l.freq + t * l.speed) * l.amp;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = l.color;
        ctx.fill();
      });
    } else if (effect === 'water') {
      const grad = ctx.createRadialGradient(mx * w, my * h, 4, mx * w, my * h, Math.max(w, h) * 0.75);
      grad.addColorStop(0, (isLight ? 'rgba(14,116,184,' : 'rgba(125,211,252,') + (0.36 * k * intensity) + ')');
      grad.addColorStop(0.5, (isLight ? 'rgba(2,132,199,' : 'rgba(56,189,248,') + (0.18 * k * intensity) + ')');
      grad.addColorStop(1, 'rgba(14,116,144,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {
        const yy = ((i + 0.5) / 6) * h;
        ctx.beginPath();
        for (let x = 0; x <= w; x += Math.max(10, w / 28)) {
          const nx = x / Math.max(1, w);
          const wave = Math.sin(nx * 10 + t * (1.2 + i * 0.18) + i) * (h * 0.045) +
            Math.cos(nx * 6 - t * 1.1) * (h * 0.025);
          if (x === 0) ctx.moveTo(x, yy + wave);
          else ctx.lineTo(x, yy + wave);
        }
        ctx.strokeStyle = (isLight ? 'rgba(14,116,184,' : 'rgba(205,244,255,') + (0.32 * k * intensity) + ')';
        ctx.lineWidth = Math.max(1.5, w / 520);
        ctx.stroke();
      }
    } else if (effect === 'ripple') {
      const cx = mx * w;
      const cy = my * h;
      const maxR = Math.hypot(w, h) * 0.45;
      for (let i = 0; i < 4; i++) {
        const phase = (t * 0.55 + i * 0.25) % 1;
        const r = phase * maxR;
        const a = (1 - phase) * 0.62 * k * intensity;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = isLight
          ? (i % 2 === 0 ? 'rgba(116,72,202,' + a + ')' : 'rgba(14,116,184,' + a + ')')
          : (i % 2 === 0 ? 'rgba(219,197,255,' + a + ')' : 'rgba(125,211,252,' + a + ')');
        ctx.lineWidth = 2 + (1 - phase) * 2.5;
        ctx.stroke();
      }
    } else {
      const gx = (0.5 + Math.sin(t * 0.6) * 0.3) * w;
      const gy = (0.45 + Math.cos(t * 0.45) * 0.2) * h;
      const g1 = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(w, h) * 0.72);
      g1.addColorStop(0, (isLight ? 'rgba(124,72,202,' : 'rgba(219,197,255,') + (0.42 * k * intensity) + ')');
      g1.addColorStop(0.5, (isLight ? 'rgba(14,116,184,' : 'rgba(125,211,252,') + (0.24 * k * intensity) + ')');
      g1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);
      const gx2 = (0.5 + Math.cos(t * 0.5) * 0.32) * w;
      const g2 = ctx.createRadialGradient(gx2, h * 0.65, 0, gx2, h * 0.65, Math.max(w, h) * 0.6);
      g2.addColorStop(0, (isLight ? 'rgba(116,158,20,' : 'rgba(230,246,106,') + (0.30 * k * intensity) + ')');
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);
    }
  }

`
