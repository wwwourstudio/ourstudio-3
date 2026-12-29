// Pure-JS port of wwwourstudio/Axiom conditional-diffusion-m1-v2 (diffusion.metal)
// paired with a slot-guarded geometric raster compositor (gather-structured-image-composition-v1).
// Honest capability scope: soft geometric raster artwork, covers, overlays, and local transforms —
// NOT photorealistic photography. Zero external models, zero network calls, zero native binaries.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { deflateSync, inflateSync } from 'node:zlib'
import { AXIOM_SOURCE_PIN } from '../dojoCapabilities.ts'

export const AXIOM_DIFFUSION_WEIGHTS_SHA256 =
  '2e83e70c9be9a8f6c02ec4cdb1af6dee772e21c7e55766f49ca5f5dfea1900ef' as const

export const IMAGE_EXPERIMENT_SCOPE = 'axiom-experimental-geometric-raster' as const

type DiffusionWeights = {
  version: number
  width: number
  height: number
  steps: number
  features: number
  alpha_bar: number[]
  weights: number[]
  guide_only_weights: number[]
}

/** Standalone research receipt: no registered Dojo/Neo worker execution or route authority. */
export type AxiomImageReceipt = {
  coordinator: 'axiom-dojo'
  executor: 'standalone-image-experiment'
  operation: '/images' | '/media/image' | '/media/edit'
  scope: 'local-deterministic'
  axiomSourcePin: typeof AXIOM_SOURCE_PIN
  evidenceFrontierVerified: false
  digest: string
  productionAuthorized: false
  imageScope: typeof IMAGE_EXPERIMENT_SCOPE
  weightsSha256?: typeof AXIOM_DIFFUSION_WEIGHTS_SHA256
  backend: 'javascript-cpu'
  modelFieldSha256?: string[]
  outputSha256: string[]
  diffusionSteps: number
  width: number
  height: number
  photorealistic: false
  mode: 'conditional-diffusion-m1-v2' | 'local-raster-edit'
}

const WEIGHTS_URL = new URL('./axiom/conditional-diffusion-m1-v2.weights.json', import.meta.url)

export function verifyDiffusionWeights(): { verified: boolean; sha256: string; weights: DiffusionWeights | null } {
  try { return verifyDiffusionWeightBytes(readFileSync(WEIGHTS_URL)) } catch { return { verified:false,sha256:'',weights:null } }
}

export function verifyDiffusionWeightBytes(raw:Buffer): { verified: boolean; sha256: string; weights: DiffusionWeights | null } {
  try {
    const sha256 = createHash('sha256').update(raw).digest('hex')
    if (sha256 !== AXIOM_DIFFUSION_WEIGHTS_SHA256) {
      return { verified: false, sha256, weights: null }
    }
    const parsed = JSON.parse(raw.toString('utf8')) as DiffusionWeights
    const valid =
      parsed &&
      parsed.version === 1 &&
      parsed.width === 32 &&
      parsed.height === 32 &&
      parsed.steps === 16 &&
      parsed.features === 28 &&
      Array.isArray(parsed.alpha_bar) &&
      parsed.alpha_bar.length === 17 &&
      Array.isArray(parsed.weights) &&
      parsed.weights.length === 448 &&
      Array.isArray(parsed.guide_only_weights) &&
      parsed.guide_only_weights.length === 28 &&
      [parsed.alpha_bar, parsed.weights, parsed.guide_only_weights].every(a => a.every(Number.isFinite)) &&
      parsed.alpha_bar[0] === 1 && parsed.alpha_bar.every((a,i) => a > 0 && (i === 0 || a < parsed.alpha_bar[i - 1]))
    return { verified: valid, sha256, weights: valid ? parsed : null }
  } catch {
    return { verified: false, sha256: '', weights: null }
  }
}

export function diffusionImageMakerEnabled(): boolean {
  return process.env.OURSTUDIO_AXIOM_IMAGE_EXPERIMENT === '1' && process.env.OURSTUDIO_AXIOM_PLAN_ONLY !== '0' && verifyDiffusionWeights().verified
}

// ---------------------------------------------------------------------------
// Seeded PRNG & Color Helpers
// ---------------------------------------------------------------------------

function hashSeed(input: string): number {
  const h = createHash('sha256').update(input).digest()
  return h.readUInt32BE(0) >>> 0
}

function makeRng(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function gaussian(rng: () => number): number {
  const u1 = Math.max(1e-7, rng())
  const u2 = rng()
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v)

type Rgb = [number, number, number]

function hexToRgb(hex: string | undefined, fallback: Rgb): Rgb {
  if (!hex) return fallback
  const m = hex.trim().toLowerCase().match(/^#([\da-f]{3}|[\da-f]{6})$/)
  if (!m) return fallback
  const raw = m[1]
  const full = raw.length === 3 ? raw.split('').map(c => c + c).join('') : raw
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ]
}

const toNorm = (c: number) => (c / 255) * 2 - 1
const fromNorm = (v: number) => Math.round(clamp((v + 1) * 0.5, 0, 1) * 255)

function pickPalette(prompt: string, style?: string): { bg: Rgb; mid: Rgb; accent: Rgb; highlight: Rgb } {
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

function buildCoarseGuide(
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

// ---------------------------------------------------------------------------
// Numerical Pure-JS Port of diffusion.metal (28 features + reverse DDIM step)
// ---------------------------------------------------------------------------

function sampleRgb(arr: Float32Array, x: number, y: number, c: number, w: number, h: number): number {
  const cx = x < 0 ? 0 : x >= w ? w - 1 : x
  const cy = y < 0 ? 0 : y >= h ? h - 1 : y
  return arr[(cy * w + cx) * 3 + c]
}

function runDiffusionStep(
  noisy: Float32Array,
  guide: Float32Array,
  weights: number[],
  offset: number,
  alphaBarCur: number,
  alphaBarPrev: number,
  w: number,
  h: number,
): Float32Array {
  const next = new Float32Array(w * h * 3)
  const sqrtA = Math.sqrt(alphaBarCur)
  const sqrtOneMinusA = Math.sqrt(Math.max(1 - alphaBarCur, 1e-8))
  const sqrtPrev = Math.sqrt(alphaBarPrev)
  const sqrtOneMinusPrev = Math.sqrt(Math.max(0, 1 - alphaBarPrev))

  for (let y = 0; y < h; y++) {
    const fy = (((y % 4) + 0.5) / 4) - 0.5
    for (let x = 0; x < w; x++) {
      const fxVal = (((x % 4) + 0.5) / 4) - 0.5
      for (let c = 0; c < 3; c++) {
        const gid = (y * w + x) * 3 + c
        const center = guide[gid]
        let p = weights[offset]
        let f = 1
        // 9 noisy-residual 3×3 neighborhood features
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            p += weights[offset + f++] * (sampleRgb(noisy, x + dx, y + dy, c, w, h) - sampleRgb(guide, x + dx, y + dy, c, w, h))
          }
        }
        // Center guide + 3×3 mean difference
        p += weights[offset + f++] * center
        let gMean = 0
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            gMean += sampleRgb(guide, x + dx, y + dy, c, w, h)
          }
        }
        p += weights[offset + f++] * (gMean / 9 - center)
        // 8 block-scale (4×dx, 4×dy) guide differences
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx !== 0 || dy !== 0) {
              p += weights[offset + f++] * (sampleRgb(guide, x + 4 * dx, y + 4 * dy, c, w, h) - center)
            }
          }
        }
        // 8 sub-block coordinate & directional/cross terms
        const l = sampleRgb(guide, x - 4, y, c, w, h) - center
        const r = sampleRgb(guide, x + 4, y, c, w, h) - center
        const u = sampleRgb(guide, x, y - 4, c, w, h) - center
        const d = sampleRgb(guide, x, y + 4, c, w, h) - center
        const cross =
          sampleRgb(guide, x + 4, y + 4, c, w, h) -
          sampleRgb(guide, x - 4, y + 4, c, w, h) -
          sampleRgb(guide, x + 4, y - 4, c, w, h) +
          sampleRgb(guide, x - 4, y - 4, c, w, h)
        const corner = sampleRgb(guide, x + (fxVal < 0 ? -4 : 4), y + (fy < 0 ? -4 : 4), c, w, h) - center
        const extra = [
          fxVal,
          fy,
          Math.abs(fxVal) * (fxVal < 0 ? l : r),
          Math.abs(fy) * (fy < 0 ? u : d),
          fxVal * fxVal * (l + r),
          fy * fy * (u + d),
          fxVal * fy * cross,
          Math.abs(fxVal * fy) * corner,
        ]
        for (let i = 0; i < 8; i++) p += weights[offset + f++] * extra[i]

        const cleanPred = clamp(p + center, -1, 1)
        const eps = (noisy[gid] - sqrtA * cleanPred) / sqrtOneMinusA
        next[gid] = sqrtPrev * cleanPred + sqrtOneMinusPrev * eps
      }
    }
  }
  return next
}

// Exact pinned 16-step reverse schedule on bounded 32×32 RGB inputs. Numerical
// agreement with the source FP32 equations is checked, not bitwise Metal parity.
export function runPinnedDiffusion(guide: Float32Array, start: Float32Array): Float32Array {
  const verified = verifyDiffusionWeights()
  if (!verified.verified || !verified.weights) throw new Error('Pinned Axiom conditional diffusion weights failed SHA-256 verification.')
  const {width:w,height:h,steps,features,alpha_bar,weights}=verified.weights
  if (guide.length !== w*h*3 || start.length !== w*h*3 || !guide.every(v=>Number.isFinite(v)&&Math.abs(v)<=1) || !start.every(v=>Number.isFinite(v)&&Math.abs(v)<=8)) throw new Error('Invalid bounded 32×32 diffusion field.')
  let current: Float32Array = new Float32Array(start)
  for (let t=steps-1;t>=0;t--) current=runDiffusionStep(current,guide,weights,t*features,alpha_bar[t+1],alpha_bar[t],w,h)
  if (!current.every(v=>Number.isFinite(v)&&Math.abs(v)<=1)) throw new Error('Invalid diffusion output.')
  return current
}

// Original training guide is a 4×4 block average. The prompt guide itself is
// procedural, so it is outside the original held-out distribution evidence.
function poolGuide(input: Float32Array): Float32Array {
  const pooled=new Float32Array(32*32*3)
  for(let y=0;y<32;y+=4)for(let x=0;x<32;x+=4)for(let c=0;c<3;c++){
    let total=0
    for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++) total+=input[((y+dy)*32+x+dx)*3+c]
    for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++) pooled[((y+dy)*32+x+dx)*3+c]=total/16
  }
  return pooled
}

function runAxiomConditionalDiffusion(guide: Float32Array, seed: number, wObj: DiffusionWeights): Float32Array {
  const rng=makeRng(seed ^ 0x51f15e1d)
  const startAlpha=wObj.alpha_bar[wObj.steps], sA=Math.sqrt(startAlpha),sN=Math.sqrt(1-startAlpha)
  const start=new Float32Array(guide.length)
  for(let i=0;i<start.length;i++) start[i]=sA*guide[i]+sN*gaussian(rng)
  return runPinnedDiffusion(guide,start)
}

function fieldDigest(field: Float32Array):string {
  const bytes=Buffer.alloc(field.length*4)
  for(let i=0;i<field.length;i++) bytes.writeFloatLE(field[i],i*4)
  return createHash('sha256').update(bytes).digest('hex')
}

// ---------------------------------------------------------------------------
// Aspect-Ratio Upscaler & Slot-Guarded Geometric Compositor
// (gather-structured-image-composition-v1 inspired overlay safety zone)
// ---------------------------------------------------------------------------

function dimensionsForAspect(aspectRatio: string): { width: number; height: number } {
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

function upscaleAndCompose(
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

// ---------------------------------------------------------------------------
// Minimal Pure-JS RGBA PNG Encoder & Decoder (zero native deps)
// ---------------------------------------------------------------------------

const CRC_TABLE = new Uint32Array(256)
for (let i = 0; i < 256; i++) {
  let c = i
  for (let k = 0; k < 8; k++) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  CRC_TABLE[i] = c >>> 0
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i++) crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crcInput = Buffer.concat([typeBuf, data])
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(crcInput), 0)
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

export function encodeRgbaPng(width: number, height: number, rgba: Uint8Array): Buffer {
  if (!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>2048||height>2048||rgba.length!==width*height*4) throw new Error('Invalid bounded raster dimensions.')
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  ihdr[10] = 0 // compression
  ihdr[11] = 0 // filter
  ihdr[12] = 0 // interlace

  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0 // filter None
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1)
  }
  const idat = deflateSync(raw, { level: 6 })
  return Buffer.concat([signature, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))])
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
}

function decodePngToRgba(buf: Buffer): { width: number; height: number; rgba: Uint8Array } | null {
  try {
    if (buf.length < 33 || buf.length > 10_000_000 || !buf.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return null
    let offset = 8
    let width = 0
    let height = 0
    let bitDepth = 0
    let colorType = 0
    const idatParts: Buffer[] = []
    let ended=false,header=false
    while (offset + 8 <= buf.length) {
      const length = buf.readUInt32BE(offset)
      if(length>buf.length-offset-12)return null
      const type = buf.subarray(offset + 4, offset + 8).toString('ascii')
      if(crc32(buf.subarray(offset+4,offset+8+length))!==buf.readUInt32BE(offset+8+length))return null
      if(!header&&type!=='IHDR')return null
      const data = buf.subarray(offset + 8, offset + 8 + length)
      offset += 12 + length
      if (type === 'IHDR') {
        if(header||length!==13||data[10]!==0||data[11]!==0||data[12]!==0)return null
        header=true
        width = data.readUInt32BE(0)
        height = data.readUInt32BE(4)
        bitDepth = data[8]
        colorType = data[9]
      } else if (type === 'IDAT') {
        idatParts.push(data)
      } else if (type === 'IEND') {
        if(length!==0||offset!==buf.length)return null
        ended=true;break
      } else if(type==='tRNS'|| /^[A-Z]/.test(type)) {
        return null // Unsupported alpha or unknown critical chunk.
      }
    }
    if (!ended || !idatParts.length || !width || !height || width > 2048 || height > 2048 || bitDepth !== 8 || (colorType !== 6 && colorType !== 2)) {
      return null
    }
    const bpp = colorType === 6 ? 4 : 3
    const stride = width * bpp
    const expected=(stride+1)*height
    const inflated = inflateSync(Buffer.concat(idatParts),{maxOutputLength:expected})
    if(inflated.length!==expected)return null
    const out = new Uint8Array(width * height * 4)
    const prev = new Uint8Array(stride)
    const cur = new Uint8Array(stride)

    for (let y = 0; y < height; y++) {
      const filter = inflated[y * (stride + 1)]
      if(filter>4)return null
      const rowStart = y * (stride + 1) + 1
      for (let i = 0; i < stride; i++) {
        const raw = inflated[rowStart + i]
        const left = i >= bpp ? cur[i - bpp] : 0
        const up = prev[i]
        const upLeft = i >= bpp ? prev[i - bpp] : 0
        let val = raw
        if (filter === 1) val = (raw + left) & 0xff
        else if (filter === 2) val = (raw + up) & 0xff
        else if (filter === 3) val = (raw + ((left + up) >> 1)) & 0xff
        else if (filter === 4) val = (raw + paeth(left, up, upLeft)) & 0xff
        cur[i] = val
      }
      prev.set(cur)
      for (let x = 0; x < width; x++) {
        const srcIdx = x * bpp
        const dstIdx = (y * width + x) * 4
        out[dstIdx] = cur[srcIdx]
        out[dstIdx + 1] = cur[srcIdx + 1]
        out[dstIdx + 2] = cur[srcIdx + 2]
        out[dstIdx + 3] = bpp === 4 ? cur[srcIdx + 3] : 255
      }
    }
    return { width, height, rgba: out }
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// Public Image Maker API
// ---------------------------------------------------------------------------

function makeImageReceipt(
  operation: '/images' | '/media/image' | '/media/edit',
  width: number,
  height: number,
  mode: AxiomImageReceipt['mode'],
  digestInput: unknown, outputSha256: string[], modelFieldSha256?: string[],
): AxiomImageReceipt {
  return {
    coordinator: 'axiom-dojo',
    executor: 'standalone-image-experiment',
    operation,
    scope: 'local-deterministic',
    axiomSourcePin: AXIOM_SOURCE_PIN,
    evidenceFrontierVerified: false, // Weight integrity is not graph-frontier qualification.
    digest: createHash('sha256').update(JSON.stringify({ op: operation, pin: AXIOM_DIFFUSION_WEIGHTS_SHA256, digestInput, outputSha256, modelFieldSha256 })).digest('hex').slice(0, 16),
    productionAuthorized: false,
    imageScope: IMAGE_EXPERIMENT_SCOPE,
    ...(mode==='conditional-diffusion-m1-v2'?{weightsSha256:AXIOM_DIFFUSION_WEIGHTS_SHA256,modelFieldSha256}:{}),
    backend:'javascript-cpu',
    outputSha256,
    diffusionSteps: mode==='conditional-diffusion-m1-v2'?16:0,
    width,
    height,
    photorealistic: false,
    mode,
  }
}

export function synthesizeAxiomRaster(
  prompt: string,
  aspectRatio: string,
  options: { seedOffset?: number; style?: string; variantIndex?: number } = {},
) {
  const verified = verifyDiffusionWeights()
  if (!verified.verified || !verified.weights) {
    throw new Error('Pinned Axiom conditional diffusion weights failed SHA-256 verification.')
  }
  if(typeof prompt!=='string'||!prompt.trim()||prompt.length>500)throw new Error('Enter a 1–500 character prompt.')
  if(options.style!==undefined&&(typeof options.style!=='string'||options.style.length>100))throw new Error('Invalid style.')
  if(options.seedOffset!==undefined&&(!Number.isSafeInteger(options.seedOffset)||options.seedOffset<0||options.seedOffset>2000))throw new Error('Invalid seed offset.')
  if(options.variantIndex!==undefined&&options.variantIndex!==0&&options.variantIndex!==1)throw new Error('Invalid variant index.')
  const cleanPrompt = prompt.trim()
  const { width, height } = dimensionsForAspect(aspectRatio)
  const seed = hashSeed(`${cleanPrompt}|${aspectRatio}|${options.style ?? ''}|${options.seedOffset ?? 0}|${options.variantIndex ?? 0}`)
  const palette = pickPalette(cleanPrompt, options.style)
  const guide = poolGuide(buildCoarseGuide(cleanPrompt, palette, seed, options.variantIndex ?? 0))
  const field32 = runAxiomConditionalDiffusion(guide, seed, verified.weights)
  const rgba = upscaleAndCompose(field32, width, height, palette, seed, options.variantIndex ?? 0)
  const png = encodeRgbaPng(width, height, rgba)
  const dataUrl = `data:image/png;base64,${png.toString('base64')}`
  return { png, dataUrl, width, height, seed, palette, modelFieldSha256:fieldDigest(field32),guideFieldSha256:fieldDigest(guide),outputSha256:createHash('sha256').update(png).digest('hex') }
}

export function runDojoGenerateImages(body: unknown) {
  const b = (body && typeof body === 'object' ? body : {}) as {
    prompt?: string
    aspectRatio?: '16:9' | '4:3' | '1:1'
    batch?: number
  }
  const prompt = typeof b.prompt==='string'?b.prompt.trim():''
  if(prompt.length>500)throw new Error('Prompt too long.')
  if (!prompt) throw new Error('Enter a prompt to generate geometric images.')
  const aspectRatio: '16:9' | '4:3' | '1:1' =
    b.aspectRatio ?? '16:9'
  if(!['16:9','4:3','1:1'].includes(aspectRatio))throw new Error('Unsupported aspect ratio.')
  const batch = b.batch ?? 0
  if(!Number.isSafeInteger(batch)||batch<0||batch>999)throw new Error('Invalid batch.')

  const imgA = synthesizeAxiomRaster(prompt, aspectRatio, { seedOffset: batch * 2, variantIndex: 0 })
  const imgB = synthesizeAxiomRaster(prompt, aspectRatio, { seedOffset: batch * 2 + 1, variantIndex: 1 })
  const dojoReceipt = makeImageReceipt('/images', imgA.width, imgA.height, 'conditional-diffusion-m1-v2', {
    prompt: createHash('sha256').update(prompt).digest('hex').slice(0, 12),
    aspectRatio,
    batch,
    seedA: imgA.seed,
    seedB: imgB.seed,
  },[imgA.outputSha256,imgB.outputSha256],[imgA.modelFieldSha256,imgB.modelFieldSha256])

  return {
    a: { title: 'Geometric Concept A', prompt, src: imgA.dataUrl },
    b: { title: 'Geometric Concept B', prompt, src: imgB.dataUrl },
    aspectRatio,
    batch,
    dojoReceipt,
  }
}

export function runDojoSingleImage(body: unknown) {
  const b = (body && typeof body === 'object' ? body : {}) as {
    prompt?: string
    aspectRatio?: string
    style?: string
  }
  const prompt = typeof b.prompt==='string'?b.prompt.trim():''
  if(prompt.length>500)throw new Error('Prompt too long.')
  if (!prompt) throw new Error('Enter a prompt to generate an image.')
  if(b.aspectRatio!==undefined&&typeof b.aspectRatio!=='string')throw new Error('Invalid aspect ratio.')
  if(b.style!==undefined&&typeof b.style!=='string')throw new Error('Invalid style.')
  const aspectRatio = b.aspectRatio ?? '1:1'
  const result = synthesizeAxiomRaster(prompt, aspectRatio, { style: typeof b.style === 'string' ? b.style : undefined, variantIndex: 0 })
  const dojoReceipt = makeImageReceipt('/media/image', result.width, result.height, 'conditional-diffusion-m1-v2', {
    prompt: createHash('sha256').update(prompt).digest('hex').slice(0, 12),
    aspectRatio,
    seed: result.seed,
  },[result.outputSha256],[result.modelFieldSha256])
  return {
    src: result.dataUrl,
    aspectRatio,
    dojoReceipt,
  }
}

export function runDojoEditImage(body: unknown) {
  const b = (body && typeof body === 'object' ? body : {}) as {
    imageData?: string
    mimeType?: string
    prompt?: string
    aspectRatio?: string
  }
  const editPrompt = typeof b.prompt==='string'?b.prompt.trim():''
  if(editPrompt.length>500)throw new Error('Prompt too long.')
  if (!editPrompt) throw new Error('Enter an edit instruction.')
  const lower = editPrompt.toLowerCase()

  const rawB64 = typeof b.imageData === 'string'
    ? b.imageData.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '')
    : ''
  if(!rawB64||rawB64.length>14_000_000||! /^[A-Za-z0-9+/]+={0,2}$/.test(rawB64)||rawB64.length%4!==0||(b.mimeType&&b.mimeType!=='image/png'))throw new Error('Use a bounded PNG source for raster edits.')
  const source=Buffer.from(rawB64,'base64')
  const decoded=decodePngToRgba(source)
  if(!decoded)throw new Error('Unsupported or corrupt PNG source; no replacement generated.')

  const { width, height, rgba } = decoded
  const out = new Uint8Array(rgba.length)

  const wantsGray = /\b(gray|grey|black\s+and\s+white|b&w|monochrome|desaturat)\b/.test(lower)
  const wantsWarm = /\b(warm|sunset|amber|gold|sepia)\b/.test(lower)
  const wantsCool = /\b(cool|blue|cyan|slate|ice)\b/.test(lower)
  const wantsDarker = /\b(dark|darker|moody|dim)\b/.test(lower)
  const wantsBrighter = /\b(bright|brighter|light|lighter|airy)\b/.test(lower)
  const wantsContrast = /\b(contrast|crisp|punchy|sharp)\b/.test(lower)
  const wantsInvert = /\b(invert|negative)\b/.test(lower)
  const tintHex = editPrompt.match(/#[\da-f]{3}(?:[\da-f]{3})?/i)?.[0]
  const tintRgb = tintHex ? hexToRgb(tintHex, [128, 128, 128]) : null

  if(![wantsGray,wantsWarm,wantsCool,wantsDarker,wantsBrighter,wantsContrast,wantsInvert,Boolean(tintRgb)].some(Boolean))throw new Error('Unsupported raster instruction; choose color, brightness, contrast or invert.')
  const brightness = wantsDarker ? 0.78 : wantsBrighter ? 1.2 : 1.0
  const contrastFactor = wantsContrast ? 1.28 : 1.0

  for (let y = 0; y < height; y++) {
    const ny = y / Math.max(1, height - 1)
    for (let x = 0; x < width; x++) {
      const nx = x / Math.max(1, width - 1)
      const i = (y * width + x) * 4
      let r = rgba[i]
      let g = rgba[i + 1]
      let b = rgba[i + 2]

      if (wantsGray) {
        const l = r * 0.299 + g * 0.587 + b * 0.114
        r = l; g = l; b = l
      }
      if (wantsWarm) { r *= 1.12; g *= 1.02; b *= 0.86 }
      if (wantsCool) { r *= 0.88; g *= 1.0; b *= 1.15 }
      if (tintRgb) {
        r = r * 0.68 + tintRgb[0] * 0.32
        g = g * 0.68 + tintRgb[1] * 0.32
        b = b * 0.68 + tintRgb[2] * 0.32
      }
      if (wantsInvert) { r = 255 - r; g = 255 - g; b = 255 - b }

      r = (r - 128) * contrastFactor + 128
      g = (g - 128) * contrastFactor + 128
      b = (b - 128) * contrastFactor + 128

      // Subtle vignette when darkening or warming
      const vDist = Math.hypot((nx - 0.5) * 1.4, (ny - 0.5) * 1.4)
      const vig = wantsDarker ? clamp(1 - Math.max(0, vDist - 0.45) * 0.45, 0.6, 1) : 1

      out[i] = clamp(Math.round(r * brightness * vig), 0, 255)
      out[i + 1] = clamp(Math.round(g * brightness * vig), 0, 255)
      out[i + 2] = clamp(Math.round(b * brightness * vig), 0, 255)
      out[i + 3] = rgba[i + 3]
    }
  }

  const png = encodeRgbaPng(width, height, out)
  const dojoReceipt = makeImageReceipt('/media/edit', width, height, 'local-raster-edit', {
    edit: createHash('sha256').update(editPrompt).digest('hex').slice(0, 12),
    width,
    height,
    wantsGray,
    wantsWarm,
    wantsCool,
    wantsContrast,
    inputSha256:createHash('sha256').update(source).digest('hex'),
  },[createHash('sha256').update(png).digest('hex')])
  return {
    src: `data:image/png;base64,${png.toString('base64')}`,
    dojoReceipt,
  }
}
