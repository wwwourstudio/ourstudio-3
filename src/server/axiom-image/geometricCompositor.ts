import {clamp,fromNorm,makeRng,type Rgb} from './imageMath.ts'
/** Deterministic bounded upscaling and overlay-safe geometry. */
export function dimensionsForAspect(aspectRatio: string): { width: number; height: number } {
  switch (aspectRatio) {
    case '16:9': return { width: 480, height: 270 }
    case '4:3': return { width: 400, height: 300 }
    case '3:2': return { width: 420, height: 280 }
    case '3:4': return { width: 279, height: 372 }
    case '9:16': return { width: 270, height: 480 }
    case '1:1': return { width: 320, height: 320 }
    default: throw new Error('Unsupported aspect ratio.')
  }
}

export function upscaleAndCompose(
  field32: Float32Array,
  targetW: number,
  targetH: number,
  palette: { bg: Rgb; mid: Rgb; accent: Rgb; highlight: Rgb },
  seed: number,
  variantIndex: number,
): Uint8Array {
  const rgba = new Uint8Array(targetW * targetH * 4)
  const rng = makeRng(seed ^ 0xa7b9c1d3 ^ variantIndex)
  const ringCx = variantIndex === 0 ? 0.26 + rng() * 0.14 : 0.74 - rng() * 0.14
  const ringCy = 0.28 + rng() * 0.22
  const ringR = 0.2 + rng() * 0.12
  const minDim = Math.min(targetW, targetH)

  for (let y = 0; y < targetH; y++) {
    const fy = (y / (targetH - 1)) * 31
    const y0 = Math.floor(fy)
    const y1 = Math.min(31, y0 + 1)
    const ty = fy - y0
    const sty = ty * ty * (3 - 2 * ty)
    const ny = y / targetH

    for (let x = 0; x < targetW; x++) {
      const fx = (x / (targetW - 1)) * 31
      const x0 = Math.floor(fx)
      const x1 = Math.min(31, x0 + 1)
      const tx = fx - x0
      const stx = tx * tx * (3 - 2 * tx)
      const nx = x / targetW

      const idx00 = (y0 * 32 + x0) * 3
      const idx10 = (y0 * 32 + x1) * 3
      const idx01 = (y1 * 32 + x0) * 3
      const idx11 = (y1 * 32 + x1) * 3

      let r = fromNorm(
        (field32[idx00] * (1 - stx) + field32[idx10] * stx) * (1 - sty) +
        (field32[idx01] * (1 - stx) + field32[idx11] * stx) * sty,
      )
      let g = fromNorm(
        (field32[idx00 + 1] * (1 - stx) + field32[idx10 + 1] * stx) * (1 - sty) +
        (field32[idx01 + 1] * (1 - stx) + field32[idx11 + 1] * stx) * sty,
      )
      let b = fromNorm(
        (field32[idx00 + 2] * (1 - stx) + field32[idx10 + 2] * stx) * (1 - sty) +
        (field32[idx01 + 2] * (1 - stx) + field32[idx11 + 2] * stx) * sty,
      )

      // Slot-guarded geometric accent ring (respects center overlay safe zone)
      const dx = (nx - ringCx) * (targetW / minDim)
      const dy = (ny - ringCy) * (targetH / minDim)
      const dist = Math.hypot(dx, dy)
      const ringBand = Math.exp(-(((dist - ringR) / 0.012) ** 2))
      const inCenterSafe = nx > 0.25 && nx < 0.75 && ny > 0.3 && ny < 0.7
      const ringAlpha = ringBand * (inCenterSafe ? 0.14 : 0.42)

      r = r * (1 - ringAlpha) + palette.highlight[0] * ringAlpha
      g = g * (1 - ringAlpha) + palette.highlight[1] * ringAlpha
      b = b * (1 - ringAlpha) + palette.highlight[2] * ringAlpha

      // Crisp subtle diagonal architectural rule line
      const diagDist = Math.abs((nx + ny * 0.65) - (variantIndex === 0 ? 0.92 : 0.62))
      if (diagDist < 0.0028 && !inCenterSafe) {
        r = r * 0.72 + palette.accent[0] * 0.28
        g = g * 0.72 + palette.accent[1] * 0.28
        b = b * 0.72 + palette.accent[2] * 0.28
      }

      // Soft vignette framing
      const vDist = Math.hypot((nx - 0.5) * 1.4, (ny - 0.5) * 1.4)
      const vignette = clamp(1 - Math.max(0, vDist - 0.55) * 0.38, 0.72, 1)

      const outIdx = (y * targetW + x) * 4
      rgba[outIdx] = clamp(Math.round(r * vignette), 0, 255)
      rgba[outIdx + 1] = clamp(Math.round(g * vignette), 0, 255)
      rgba[outIdx + 2] = clamp(Math.round(b * vignette), 0, 255)
      rgba[outIdx + 3] = 255
    }
  }
  return rgba
}
