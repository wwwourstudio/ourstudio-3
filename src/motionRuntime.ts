export const MOTION_CSS = `
  [data-anim-scroll]{will-change:transform,opacity;transition:transform .68s cubic-bezier(.16,1,.3,1),opacity .68s cubic-bezier(.16,1,.3,1)}
  [data-anim-scroll].os-inline-anim,[data-anim-hover].os-inline-anim{display:inline-block}
  :where([data-anim-scroll="fade-up"]:not(.os-in-view)){opacity:0;transform:translate3d(0,26px,0)}
  :where([data-anim-scroll="fade-in"]:not(.os-in-view)){opacity:0}
  :where([data-anim-scroll="zoom-in"]:not(.os-in-view)){opacity:0;transform:scale(.93)}
  :where([data-anim-scroll="slide-left"]:not(.os-in-view)){opacity:0;transform:translate3d(28px,0,0)}
  :where([data-anim-scroll="parallax"]){transition:transform .1s linear;transform:translate3d(0,var(--os-parallax,0px),0)}
  :where([data-anim-scroll].os-in-view:not([data-anim-scroll="parallax"])){opacity:1;transform:translate3d(0,0,0) scale(1)}

  [data-anim-hover]{transition:transform .24s cubic-bezier(.16,1,.3,1),box-shadow .24s ease,filter .24s ease}
  [data-anim-hover="lift"]:hover{transform:translate3d(0,-5px,0);box-shadow:0 14px 28px rgba(0,0,0,.28)}
  [data-anim-hover="scale"]:hover{transform:scale(1.035)}
  [data-anim-hover="glow"]:hover{box-shadow:0 0 0 1px rgba(255,255,255,.35),0 0 28px rgba(230,246,106,.36);filter:brightness(1.08)}
  [data-anim-hover="tilt"]{transform-style:preserve-3d;transform:perspective(700px) rotateX(var(--os-rx,0deg)) rotateY(var(--os-ry,0deg))}
  [data-anim-hover="shimmer"]{position:relative;overflow:hidden}
  [data-anim-hover="shimmer"]::after{content:"";position:absolute;inset:-20% -60%;pointer-events:none;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.32) 50%,transparent 65%);transform:translate3d(-100%,0,0);transition:transform .65s cubic-bezier(.16,1,.3,1);z-index:2}
  [data-anim-hover="shimmer"]:hover::after{transform:translate3d(100%,0,0)}

  .os-shader-host{position:relative;overflow:hidden}
  .os-shader-host > :not(.os-shader-canvas):not(.hero-media){position:relative;z-index:3}
  .os-shader-host > .hero-copy{position:relative;z-index:4}
  .os-shader-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;z-index:1;opacity:0;transition:opacity .32s ease;mix-blend-mode:screen}
  .os-shader-canvas.os-shader-light{mix-blend-mode:normal}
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
  ctrl: vec4<f32>,   // x: mouseX, y: mouseY, z: effectId, w: isLight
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
  let isLight = u.ctrl.w;
  let uv = in.uv;
  let aspect = res.x / res.y;
  let p = vec2<f32>((uv.x - 0.5) * aspect, uv.y - 0.5);
  let m = vec2<f32>((mouse.x - 0.5) * aspect, mouse.y - 0.5);

  var col = vec3<f32>(0.0);
  var alpha = 0.0;

  if (effect < 0.5) {
    // 0: Wave
    let w1 = sin(uv.x * 8.5 + t * 2.0) * 0.09 + cos(uv.x * 4.5 - t * 1.2) * 0.06;
    let w2 = sin(uv.x * 12.5 - t * 1.6 + 1.4) * 0.05;
    let b1 = exp(-abs(uv.y - (0.58 + w1)) * 8.0);
    let b2 = exp(-abs(uv.y - (0.40 + w2)) * 9.5);
    let band = clamp(b1 + b2 * 0.78, 0.0, 1.0);
    let darkCol = mix(vec3<f32>(0.42, 0.80, 0.99), vec3<f32>(0.90, 0.96, 0.42), uv.x);
    let lightCol = mix(vec3<f32>(0.08, 0.48, 0.78), vec3<f32>(0.46, 0.62, 0.08), uv.x);
    col = mix(darkCol, lightCol, isLight);
    alpha = band * mix(0.62, 0.36, isLight) * intensity;
  } else if (effect < 1.5) {
    // 1: Water caustics
    let q1 = sin(p.x * 11.0 + sin(p.y * 7.5 + t * 1.35) * 1.6 + t);
    let q2 = cos(p.y * 10.5 - cos(p.x * 8.5 - t * 1.15) * 1.5 + t * 0.9);
    let d = length(p - m);
    let mwave = sin(d * 26.0 - t * 5.0) * exp(-d * 3.4);
    let caust = pow(clamp((q1 * q2) * 0.5 + 0.5 + mwave * 0.35, 0.0, 1.0), 2.5);
    let darkCol = mix(vec3<f32>(0.18, 0.66, 0.96), vec3<f32>(0.85, 0.97, 1.0), caust);
    let lightCol = mix(vec3<f32>(0.04, 0.42, 0.68), vec3<f32>(0.22, 0.64, 0.82), caust);
    col = mix(darkCol, lightCol, isLight);
    alpha = caust * mix(0.68, 0.34, isLight) * intensity;
  } else if (effect < 2.5) {
    // 2: Ripple
    let d = length(p - m);
    let ring = sin(d * 30.0 - t * 5.6) * 0.5 + 0.5;
    let mask = exp(-d * 2.4) * smoothstep(0.0, 0.05, d);
    let r2 = pow(ring, 3.2) * mask;
    let darkCol = mix(vec3<f32>(0.82, 0.72, 1.0), vec3<f32>(0.48, 0.85, 1.0), ring);
    let lightCol = mix(vec3<f32>(0.44, 0.28, 0.78), vec3<f32>(0.08, 0.48, 0.76), ring);
    col = mix(darkCol, lightCol, isLight);
    alpha = r2 * mix(0.88, 0.52, isLight) * intensity;
  } else {
    // 3: Aurora
    let a1 = sin(uv.x * 5.0 + t * 0.85) * 0.14 + sin(uv.x * 9.0 - t * 1.4) * 0.06;
    let a2 = cos(uv.x * 4.0 - t * 0.65) * 0.16;
    let l1 = exp(-pow((uv.y - (0.38 + a1)) * 3.8, 2.0));
    let l2 = exp(-pow((uv.y - (0.62 + a2)) * 3.6, 2.0));
    let darkCol = vec3<f32>(0.82, 0.72, 1.0) * l1 + vec3<f32>(0.42, 0.82, 0.99) * l2 + vec3<f32>(0.90, 0.96, 0.42) * l1 * l2 * 0.75;
    let lightCol = vec3<f32>(0.48, 0.30, 0.82) * l1 + vec3<f32>(0.08, 0.52, 0.78) * l2 + vec3<f32>(0.48, 0.66, 0.10) * l1 * l2 * 0.7;
    col = mix(darkCol, lightCol, isLight);
    alpha = clamp(l1 + l2, 0.0, 1.0) * mix(0.50, 0.30, isLight) * intensity;
  }

  return vec4<f32>(col * alpha, alpha);
}
\`;

  const EFFECT_INDEX = { wave: 0, water: 1, ripple: 2, aurora: 3 };
  const SPEED_MULT = { slow: 0.55, medium: 1.0, fast: 1.8 };
  const activeShaders = new WeakMap();
  let gpuStatePromise = null;

  function ensureInlineBlock(el) {
    try {
      const disp = window.getComputedStyle(el).display;
      if (disp === 'inline') {
        el.classList.add('os-inline-anim');
      }
    } catch {}
  }

  function isLightSurface(el) {
    let cur = el;
    while (cur && cur !== document.documentElement) {
      try {
        const bg = window.getComputedStyle(cur).backgroundColor;
        const m = bg && bg.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
        if (m) {
          const a = m[4] === undefined ? 1 : Number(m[4]);
          if (a > 0.25) {
            const lum = (0.2126 * Number(m[1]) + 0.7152 * Number(m[2]) + 0.0722 * Number(m[3])) / 255;
            return lum > 0.58;
          }
        }
      } catch {}
      cur = cur.parentElement;
    }
    return false;
  }

  function getGPU() {
    if (!gpuStatePromise) {
      gpuStatePromise = (async () => {
        if (!navigator.gpu) return null;
        try {
          const adapter = await navigator.gpu.requestAdapter();
          if (!adapter) return null;
          const device = await adapter.requestDevice();
          device.lost.then(() => {
            gpuStatePromise = null;
          });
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
          const maxDim = Math.min(4096, device.limits?.maxTextureDimension2D || 2048);
          return { device, format, pipeline, maxDim };
        } catch {
          return null;
        }
      })();
    }
    return gpuStatePromise;
  }

  function destroyShader(el) {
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
    const elId = el.getAttribute('data-el') || '';
    const isHero = elId === 'section-hero' || el.classList.contains('hero');
    const host = isMedia ? el.parentElement : el;
    if (!host) return;
    ensureInlineBlock(host);
    host.classList.add('os-shader-host');
    const light = !isMedia && !isHero && isLightSurface(host);

    const canvas = document.createElement('canvas');
    const overClass = isMedia || isHero || tag === 'a' || tag === 'button' ? ' os-shader-over' : '';
    const lightClass = light ? ' os-shader-light' : '';
    canvas.className = 'os-shader-canvas' + overClass + lightClass;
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
    let maxDim = 2048;
    const start = performance.now();

    const syncSize = () => {
      const rect = host.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(1, Math.min(maxDim, Math.round(rect.width * dpr)));
      const nextH = Math.max(1, Math.min(maxDim, Math.round(rect.height * dpr)));
      width = nextW;
      height = nextH;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(host);

    let ctx2d = null;
    let gpuState = null;

    const onEnter = () => {
      hovering = true;
      canvas.classList.add('os-shader-active');
    };
    const onLeave = () => {
      if (trigger === 'hover') {
        hovering = false;
        canvas.classList.remove('os-shader-active');
        if (ctx2d) ctx2d.clearRect(0, 0, width, height);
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

    getGPU().then(gpu => {
      if (disposed) return;
      if (gpu) {
        try {
          maxDim = gpu.maxDim || 2048;
          syncSize();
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
        if (hovering && width > 1 && height > 1) {
          if (gpuState) {
            try {
              const { gpu: g, context, uniformBuffer, bindGroup, data } = gpuState;
              data[0] = t;
              data[1] = width;
              data[2] = height;
              data[3] = intensity;
              data[4] = mouseX;
              data[5] = mouseY;
              data[6] = EFFECT_INDEX[type] ?? 0;
              data[7] = light ? 1 : 0;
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
            } catch {
              gpuState = null;
              ctx2d = canvas.getContext('2d');
              if (ctx2d) draw2DFallback(ctx2d, width, height, t, type, mouseX, mouseY, intensity, light);
            }
          } else if (ctx2d) {
            draw2DFallback(ctx2d, width, height, t, type, mouseX, mouseY, intensity, light);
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
        if (!host.querySelector('.os-shader-canvas')) {
          host.classList.remove('os-shader-host');
        }
      },
    });
  }

  // Scroll-in / scroll-out IntersectionObserver (low threshold so tall sections always trigger)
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

  function initAll() {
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
