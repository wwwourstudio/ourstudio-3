export const MOTION_SHADER_LIFECYCLE = `  function setupShader(el) {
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

`
