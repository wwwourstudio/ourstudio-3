import {clamp,makeRng,toNorm,type Rgb} from './imageMath.ts'
/** Procedural prompt-conditioned geometric guide, not a learned photorealistic scene. */
export function pickPalette(prompt: string, style?: string): { bg: Rgb; mid: Rgb; accent: Rgb; highlight: Rgb } {
  const p = `${prompt} ${style ?? ''}`.toLowerCase()
  if (/\b(warm|sunset|amber|gold|terracotta|sand|cream|coffee|wood)\b/.test(p)) {
    return { bg: [34, 24, 20], mid: [132, 78, 48], accent: [217, 138, 76], highlight: [246, 224, 198] }
  }
  if (/\b(green|forest|emerald|sage|botanical|nature|leaf|garden)\b/.test(p)) {
    return { bg: [14, 34, 27], mid: [34, 92, 68], accent: [74, 168, 122], highlight: [224, 244, 232] }
  }
  if (/\b(blue|ocean|navy|sky|slate|cobalt|water|tech|minimal)\b/.test(p)) {
    return { bg: [13, 27, 46], mid: [30, 74, 128], accent: [64, 136, 222], highlight: [226, 238, 252] }
  }
  if (/\b(light|paper|airy|bright|clean|white|editorial)\b/.test(p)) {
    return { bg: [240, 238, 232], mid: [204, 200, 192], accent: [46, 46, 52], highlight: [252, 251, 248] }
  }
  if (/\b(rose|coral|pink|blush|magenta|studio)\b/.test(p)) {
    return { bg: [36, 20, 28], mid: [128, 52, 76], accent: [216, 108, 128], highlight: [250, 226, 232] }
  }
  return { bg: [16, 16, 20], mid: [52, 52, 62], accent: [188, 192, 204], highlight: [244, 244, 248] }
}

// ---------------------------------------------------------------------------
// Deterministic Coarse Geometric Scene Guide (32×32 RGB in [-1, 1])
// ---------------------------------------------------------------------------

export function buildCoarseGuide(
  prompt: string,
  palette: { bg: Rgb; mid: Rgb; accent: Rgb; highlight: Rgb },
  seed: number,
  variantIndex: number,
): Float32Array {
  const w = 32
  const h = 32
  const guide = new Float32Array(w * h * 3)
  const rng = makeRng(seed ^ (variantIndex * 0x9e3779b1))
  const horizonY = 0.48 + (rng() - 0.5) * 0.16
  const orbX = variantIndex === 0 ? 0.28 + rng() * 0.18 : 0.54 + rng() * 0.2
  const orbY = 0.26 + rng() * 0.18
  const orbR = 0.14 + rng() * 0.08
  const tilt = (rng() - 0.5) * 0.35

  const archMode = /\b(horizon|landscape|mountain|wave|ocean|sky)\b/i.test(prompt) ? 'landscape'
    : /\b(grid|product|card|layout|architect|studio)\b/i.test(prompt) ? 'blocks'
      : variantIndex === 0 ? 'orbital' : 'landscape'

  for (let y = 0; y < h; y++) {
    const ny = (y + 0.5) / h
    for (let x = 0; x < w; x++) {
      const nx = (x + 0.5) / w
      let r = palette.bg[0] * (1 - ny * 0.45) + palette.mid[0] * (ny * 0.45)
      let g = palette.bg[1] * (1 - ny * 0.45) + palette.mid[1] * (ny * 0.45)
      let b = palette.bg[2] * (1 - ny * 0.45) + palette.mid[2] * (ny * 0.45)

      if (archMode === 'landscape') {
        const ridge = horizonY + Math.sin(nx * Math.PI * 2.2 + seed * 0.01) * 0.07 + Math.cos(nx * Math.PI * 4.5 + variantIndex) * 0.03
        const sunD = Math.hypot(nx - orbX, ny - orbY)
        const sunGlow = clamp(1 - sunD / (orbR * 2.1), 0, 1)
        r = r * (1 - sunGlow * 0.65) + palette.highlight[0] * (sunGlow * 0.65)
        g = g * (1 - sunGlow * 0.65) + palette.highlight[1] * (sunGlow * 0.65)
        b = b * (1 - sunGlow * 0.65) + palette.highlight[2] * (sunGlow * 0.65)
        if (ny > ridge) {
          const depth = clamp((ny - ridge) / 0.5, 0, 1)
          r = palette.mid[0] * (1 - depth) + palette.bg[0] * depth * 0.85
          g = palette.mid[1] * (1 - depth) + palette.bg[1] * depth * 0.85
          b = palette.mid[2] * (1 - depth) + palette.bg[2] * depth * 0.85
        }
      } else if (archMode === 'blocks') {
        const bx = Math.abs(nx - orbX)
        const by = Math.abs(ny - (0.5 + tilt * 0.25))
        if (bx < 0.22 && by < 0.26) {
          r = r * 0.3 + palette.accent[0] * 0.7
          g = g * 0.3 + palette.accent[1] * 0.7
          b = b * 0.3 + palette.accent[2] * 0.7
        }
        const bx2 = Math.abs(nx - (1 - orbX))
        if (bx2 < 0.16 && ny > 0.42 && ny < 0.82) {
          r = r * 0.35 + palette.highlight[0] * 0.65
          g = g * 0.35 + palette.highlight[1] * 0.65
          b = b * 0.35 + palette.highlight[2] * 0.65
        }
      } else {
        const d1 = Math.hypot(nx - orbX, ny - orbY)
        const d2 = Math.hypot(nx - (1 - orbX * 0.85), ny - (0.72 - tilt * 0.2))
        const glow1 = clamp(1 - d1 / (orbR * 2.2), 0, 1) ** 1.35
        const glow2 = clamp(1 - d2 / 0.32, 0, 1) ** 1.6
        r = r * (1 - glow1 * 0.72) + palette.accent[0] * (glow1 * 0.72)
        g = g * (1 - glow1 * 0.72) + palette.accent[1] * (glow1 * 0.72)
        b = b * (1 - glow1 * 0.72) + palette.accent[2] * (glow1 * 0.72)
        r = r * (1 - glow2 * 0.55) + palette.highlight[0] * (glow2 * 0.55)
        g = g * (1 - glow2 * 0.55) + palette.highlight[1] * (glow2 * 0.55)
        b = b * (1 - glow2 * 0.55) + palette.highlight[2] * (glow2 * 0.55)
      }

      const idx = (y * w + x) * 3
      guide[idx] = toNorm(r)
      guide[idx + 1] = toNorm(g)
      guide[idx + 2] = toNorm(b)
    }
  }
  return guide
}

// Original training guide is a 4×4 block average. The prompt guide itself is
// procedural, so it is outside the original held-out distribution evidence.
export function poolGuide(input: Float32Array): Float32Array {
  const pooled=new Float32Array(32*32*3)
  for(let y=0;y<32;y+=4)for(let x=0;x<32;x+=4)for(let c=0;c<3;c++){
    let total=0
    for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++) total+=input[((y+dy)*32+x+dx)*3+c]
    for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++) pooled[((y+dy)*32+x+dx)*3+c]=total/16
  }
  return pooled
}
