export const MOTION_CSS = `
  [data-anim-scroll]{will-change:transform,opacity;transition:transform .68s cubic-bezier(.16,1,.3,1),opacity .68s cubic-bezier(.16,1,.3,1)}
  [data-anim-scroll="fade-up"]:not(.os-in-view){opacity:0;transform:translate3d(0,28px,0)}
  [data-anim-scroll="fade-in"]:not(.os-in-view){opacity:0}
  [data-anim-scroll="zoom-in"]:not(.os-in-view){opacity:0;transform:scale(.92)}
  [data-anim-scroll="slide-left"]:not(.os-in-view){opacity:0;transform:translate3d(32px,0,0)}
  [data-anim-scroll="parallax"]{transition:transform .12s linear;transform:translate3d(0,var(--os-parallax,0px),0)}
  [data-anim-scroll].os-in-view:not([data-anim-scroll="parallax"]){opacity:1;transform:translate3d(0,0,0) scale(1)}

  [data-anim-hover]{transition:transform .24s cubic-bezier(.16,1,.3,1),box-shadow .24s ease,filter .24s ease}
  [data-anim-hover="lift"]:hover{transform:translate3d(0,-5px,0);box-shadow:0 14px 28px rgba(0,0,0,.28)}
  [data-anim-hover="scale"]:hover{transform:scale(1.035)}
  [data-anim-hover="glow"]:hover{box-shadow:0 0 0 1px rgba(255,255,255,.35),0 0 28px rgba(230,246,106,.32);filter:brightness(1.08)}
  [data-anim-hover="tilt"]{transform-style:preserve-3d;transform:perspective(700px) rotateX(var(--os-rx,0deg)) rotateY(var(--os-ry,0deg))}
  [data-anim-hover="shimmer"]{position:relative;overflow:hidden}
  [data-anim-hover="shimmer"]::after{content:"";position:absolute;inset:-20% -60%;pointer-events:none;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.32) 50%,transparent 65%);transform:translate3d(-100%,0,0);transition:transform .65s cubic-bezier(.16,1,.3,1);z-index:2}
  [data-anim-hover="shimmer"]:hover::after{transform:translate3d(100%,0,0)}

  .os-shader-host{position:relative;overflow:hidden}
  .os-shader-host > :not(.os-shader-canvas):not(.hero-media){position:relative;z-index:1}
  .os-shader-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;z-index:0;opacity:0;transition:opacity .35s ease;mix-blend-mode:screen}
  .os-shader-canvas.os-shader-over{z-index:2}
  .os-shader-canvas.os-shader-active{opacity:1}
  @media(prefers-reduced-motion:reduce){
    [data-anim-scroll]{opacity:1 !important;transform:none !important;transition:none !important}
    [data-anim-hover]{transition:none !important}
    .os-shader-canvas{display:none !important}
  }
`

export const MOTION_SCRIPT = `
<script>
(function(){
  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WGSL_CODE = \`
struct Uniforms {
  meta: vec4<f32>,   // x: time, y: width, z: height, w: intensity
  ctrl: vec4<f32>,   // x: mouseX, y: mouseY, z: effectId, w: hoverAmount
};
@group(0) @binding(0) var<uniform> u: Uniforms;

struct VSOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vs_main(@builtin(vertex_index) idx: u32) -> VSOut {
  var p = array<vec2<f32>, 3>(
    vec2<f32>(-1.0, -3.0),
    vec2<f32>(3.0, 1.0),
    vec2<f32>(-1.0, 1.0)
  );
  var out: VSOut;
  let xy = p[idx];
  out.pos = vec4<f32>(xy, 0.0, 1.0);
  out.uv = vec2<f32>(xy.x * 0.5 + 0.5, 0.5 - xy.y * 0.5);
  return out;
}

@fragment
fn fs_main(in: VSOut) -> @location(0) vec4<f32> {
  let t = u.meta.x;
  let res = max(u.meta.yz, vec2<f32>(1.0, 1.0));
  let intensity = u.meta.w;
  let mouse = u.ctrl.xy;
  let effect = u.ctrl.z;
  let uv = in.uv;
  let aspect = res.x / res.y;
  let p = vec2<f32>((uv.x - 0.5) * aspect, uv.y - 0.5);
  let m = vec2<f32>((mouse.x - 0.5) * aspect, mouse.y - 0.5);

  var col = vec3<f32>(0.0);
  var alpha = 0.0;

  if (effect < 0.5) {
    // 0: Wave
    let w1 = sin(uv.x * 9.0 + t * 2.1) * 0.09 + cos(uv.x * 4.5 - t * 1.3) * 0.06;
    let w2 = sin(uv.x * 13.0 - t * 1.7 + 1.4) * 0.05;
    let b1 = exp(-abs(uv.y - (0.58 + w1)) * 9.5);
    let b2 = exp(-abs(uv.y - (0.42 + w2)) * 11.0);
    let band = clamp(b1 + b2 * 0.75, 0.0, 1.0);
    col = mix(vec3<f32>(0.49, 0.83, 0.99), vec3<f32>(0.90, 0.96, 0.42), uv.x);
    alpha = band * 0.55 * intensity;
  } else if (effect < 1.5) {
    // 1: Water caustics
    let q1 = sin(p.x * 12.0 + sin(p.y * 8.0 + t * 1.4) * 1.6 + t);
    let q2 = cos(p.y * 11.0 - cos(p.x * 9.0 - t * 1.2) * 1.5 + t * 0.9);
    let d = length(p - m);
    let mwave = sin(d * 28.0 - t * 5.2) * exp(-d * 3.8);
    let caust = pow(clamp((q1 * q2) * 0.5 + 0.5 + mwave * 0.35, 0.0, 1.0), 3.0);
    col = mix(vec3<f32>(0.22, 0.66, 0.92), vec3<f32>(0.85, 0.96, 1.0), caust);
    alpha = caust * 0.62 * intensity;
  } else if (effect < 2.5) {
    // 2: Ripple
    let d = length(p - m);
    let ring = sin(d * 32.0 - t * 5.8) * 0.5 + 0.5;
    let mask = exp(-d * 2.6) * smoothstep(0.0, 0.06, d);
    let r2 = pow(ring, 4.0) * mask;
    col = mix(vec3<f32>(0.86, 0.77, 1.0), vec3<f32>(0.55, 0.87, 1.0), ring);
    alpha = r2 * 0.85 * intensity;
  } else {
    // 3: Aurora
    let a1 = sin(uv.x * 5.0 + t * 0.9) * 0.14 + sin(uv.x * 9.0 - t * 1.5) * 0.06;
    let a2 = cos(uv.x * 4.0 - t * 0.7) * 0.16;
    let l1 = exp(-pow((uv.y - (0.38 + a1)) * 4.2, 2.0));
    let l2 = exp(-pow((uv.y - (0.62 + a2)) * 3.8, 2.0));
    col = vec3<f32>(0.86, 0.77, 1.0) * l1 + vec3<f32>(0.49, 0.83, 0.99) * l2 + vec3<f32>(0.90, 0.96, 0.42) * l1 * l2 * 0.7;
    alpha = clamp(l1 + l2, 0.0, 1.0) * 0.42 * intensity;
  }

  return vec4<f32>(col * alpha, alpha);
}
\`;

  const EFFECT_INDEX = { wave: 0, water: 1, ripple: 2, aurora: 3 };
  const SPEED_MULT = { slow: 0.55, medium: 1.0, fast: 1.8 };
  const activeShaders = new WeakMap();
  let gpuPromise = null;

  function getGPU() {
    if (!gpuPromise) {
      gpuPromise = (async () => {
        if (!navigator.gpu) return null;
        try {
          const adapter = await navigator.gpu.requestAdapter();
          if (!adapter) return null;
          const device = await adapter.requestDevice();
          const format = navigator.gpu.getPreferredCanvasFormat();
          const module = device.createShaderModule({ code: WGSL_CODE });
          const pipeline = device.createRenderPipeline({
            layout: 'auto',
            vertex: { module, entryPoint: 'vs_main' },
            fragment: {
              module,
              entryPoint: 'fs_main',
              targets: [{
                format,
                blend: {
                  color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
                  alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
                }
              }]
            },
            primitive: { topology: 'triangle-list' }
          });
          return { device, format, pipeline };
        } catch {
          return null;
        }
      })();
    }
    return gpuPromise;
  }

  function destroyShader(el) {
    const existing = activeShaders.get(el);
    if (!existing) return;
    existing.stop();
    activeShaders.delete(el);
  }

  function draw2DFallback(ctx, w, h, t, effect, mx, my, intensity) {
    ctx.clearRect(0, 0, w, h);
    if (effect === 'wave') {
      const layers = [
        { amp: h * 0.08, freq: 2.2, speed: 1.7, y: h * 0.58, color: 'rgba(125,211,252,' + (0.28 * intensity) + ')' },
        { amp: h * 0.06, freq: 3.1, speed: -1.3, y: h * 0.45, color: 'rgba(230,246,106,' + (0.2 * intensity) + ')' },
        { amp: h * 0.05, freq: 4.0, speed: 2.1, y: h * 0.72, color: 'rgba(219,197,255,' + (0.18 * intensity) + ')' },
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
      grad.addColorStop(0, 'rgba(125,211,252,' + (0.34 * intensity) + ')');
      grad.addColorStop(0.5, 'rgba(56,189,248,' + (0.16 * intensity) + ')');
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
        ctx.strokeStyle = 'rgba(205,244,255,' + (0.28 * intensity) + ')';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    } else if (effect === 'ripple') {
      const cx = mx * w;
      const cy = my * h;
      const maxR = Math.hypot(w, h) * 0.45;
      for (let i = 0; i < 4; i++) {
        const phase = (t * 0.55 + i * 0.25) % 1;
        const r = phase * maxR;
        const a = (1 - phase) * 0.55 * intensity;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(219,197,255,' + a + ')' : 'rgba(125,211,252,' + a + ')';
        ctx.lineWidth = 2 + (1 - phase) * 2;
        ctx.stroke();
      }
    } else {
      const gx = (0.5 + Math.sin(t * 0.6) * 0.3) * w;
      const gy = (0.45 + Math.cos(t * 0.45) * 0.2) * h;
      const g1 = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(w, h) * 0.72);
      g1.addColorStop(0, 'rgba(219,197,255,' + (0.42 * intensity) + ')');
      g1.addColorStop(0.5, 'rgba(125,211,252,' + (0.22 * intensity) + ')');
      g1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);
      const gx2 = (0.5 + Math.cos(t * 0.5) * 0.32) * w;
      const g2 = ctx.createRadialGradient(gx2, h * 0.65, 0, gx2, h * 0.65, Math.max(w, h) * 0.6);
      g2.addColorStop(0, 'rgba(230,246,106,' + (0.26 * intensity) + ')');
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function setupShader(el) {
    destroyShader(el);
    if (REDUCED) return;
    const type = el.getAttribute('data-anim-shader') || 'none';
    if (!type || type === 'none') return;
    const trigger = el.getAttribute('data-anim-shader-trigger') || 'always';
    const intensity = Math.max(0.15, Math.min(1, Number(el.getAttribute('data-anim-shader-intensity') || '0.65')));
    const speedKey = el.getAttribute('data-anim-shader-speed') || 'medium';
    const speed = SPEED_MULT[speedKey] || 1.0;

    const tag = el.tagName.toLowerCase();
    const isMedia = tag === 'img' || tag === 'video';
    const host = isMedia ? el.parentElement : el;
    if (!host) return;
    host.classList.add('os-shader-host');

    const canvas = document.createElement('canvas');
    canvas.className = 'os-shader-canvas' + (isMedia || tag === 'a' || tag === 'button' || el.id === 'section-hero' ? ' os-shader-over' : '');
    canvas.setAttribute('aria-hidden', 'true');
    if (trigger === 'always') canvas.classList.add('os-shader-active');
    host.appendChild(canvas);

    let disposed = false;
    let raf = 0;
    let hovering = trigger === 'always';
    let mouseX = 0.5;
    let mouseY = 0.5;
    let width = 1;
    let height = 1;
    let start = performance.now();

    const syncSize = () => {
      const rect = host.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(rect.width * dpr));
      height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(host);

    const onEnter = () => {
      hovering = true;
      canvas.classList.add('os-shader-active');
    };
    const onLeave = () => {
      if (trigger === 'hover') {
        hovering = false;
        canvas.classList.remove('os-shader-active');
      }
    };
    const onMove = (e) => {
      const rect = host.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        mouseX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        mouseY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      }
    };
    host.addEventListener('pointerenter', onEnter);
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('pointermove', onMove, { passive: true });

    let ctx2d = null;
    let gpuState = null;

    getGPU().then(gpu => {
      if (disposed) return;
      if (gpu) {
        try {
          const context = canvas.getContext('webgpu');
          if (context) {
            context.configure({ device: gpu.device, format: gpu.format, alphaMode: 'premultiplied' });
            const uniformBuffer = gpu.device.createBuffer({
              size: 32,
              usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
            });
            const bindGroup = gpu.device.createBindGroup({
              layout: gpu.pipeline.getBindGroupLayout(0),
              entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
            });
            gpuState = { gpu, context, uniformBuffer, bindGroup, data: new Float32Array(8) };
          }
        } catch {
          gpuState = null;
        }
      }
      if (!gpuState) {
        ctx2d = canvas.getContext('2d');
      }
      const tick = (now) => {
        if (disposed) return;
        const t = ((now - start) / 1000) * speed;
        if (hovering) {
          if (gpuState) {
            const { gpu: g, context, uniformBuffer, bindGroup, data } = gpuState;
            data[0] = t;
            data[1] = width;
            data[2] = height;
            data[3] = intensity;
            data[4] = mouseX;
            data[5] = mouseY;
            data[6] = EFFECT_INDEX[type] ?? 0;
            data[7] = hovering ? 1 : 0;
            g.device.queue.writeBuffer(uniformBuffer, 0, data);
            const encoder = g.device.createCommandEncoder();
            const pass = encoder.beginRenderPass({
              colorAttachments: [{
                view: context.getCurrentTexture().createView(),
                clearValue: { r: 0, g: 0, b: 0, a: 0 },
                loadOp: 'clear',
                storeOp: 'store',
              }],
            });
            pass.setPipeline(g.pipeline);
            pass.setBindGroup(0, bindGroup);
            pass.draw(3);
            pass.end();
            g.device.queue.submit([encoder.finish()]);
          } else if (ctx2d) {
            draw2DFallback(ctx2d, width, height, t, type, mouseX, mouseY, intensity);
          }
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });

    activeShaders.set(el, {
      stop() {
        disposed = true;
        cancelAnimationFrame(raf);
        ro.disconnect();
        host.removeEventListener('pointerenter', onEnter);
        host.removeEventListener('pointerleave', onLeave);
        host.removeEventListener('pointermove', onMove);
        canvas.remove();
      },
    });
  }

  // Scroll-in / scroll-out IntersectionObserver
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
      }, { threshold: 0.12 })
    : null;

  function setupScroll(el) {
    const type = el.getAttribute('data-anim-scroll');
    if (!type || type === 'none') {
      el.classList.add('os-in-view');
      if (io) io.unobserve(el);
      return;
    }
    if (REDUCED || type === 'parallax') {
      el.classList.add('os-in-view');
      if (io) io.unobserve(el);
      return;
    }
    if (io) io.observe(el);
    else el.classList.add('os-in-view');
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

  // 3D tilt hover
  function setupTilt(el) {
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

  function initAll() {
    document.querySelectorAll('[data-anim-scroll]').forEach(setupScroll);
    document.querySelectorAll('[data-anim-hover="tilt"]').forEach(setupTilt);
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
        target.classList.add('os-in-view');
        if (io) io.unobserve(target);
      }
      if (a.hover && a.hover !== 'none') {
        target.setAttribute('data-anim-hover', a.hover);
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
      if (scrollType && scrollType !== 'none' && scrollType !== 'parallax') {
        target.classList.remove('os-in-view');
        void target.offsetWidth;
        requestAnimationFrame(() => requestAnimationFrame(() => target.classList.add('os-in-view')));
      }
      if (target.getAttribute('data-anim-shader') && target.getAttribute('data-anim-shader') !== 'none') {
        setupShader(target);
      }
    }
  });
})();
</script>
`
