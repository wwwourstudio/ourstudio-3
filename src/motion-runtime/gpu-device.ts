export const MOTION_GPU_DEVICE = `  const EFFECT_INDEX = { wave: 0, water: 1, ripple: 2, aurora: 3 };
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

`
