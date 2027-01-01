import {createHash} from 'node:crypto'
import {clamp,makeRng,gaussian} from './imageMath.ts'
import {verifyDiffusionWeights} from './pinnedWeights.ts'
import type {DiffusionWeights} from './imageContract.ts'

/** Exact source-pinned 28-feature FP32-field equations and 16-step schedule. */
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

export function runAxiomConditionalDiffusion(guide: Float32Array, seed: number, wObj: DiffusionWeights): Float32Array {
  const rng=makeRng(seed ^ 0x51f15e1d)
  const startAlpha=wObj.alpha_bar[wObj.steps], sA=Math.sqrt(startAlpha),sN=Math.sqrt(1-startAlpha)
  const start=new Float32Array(guide.length)
  for(let i=0;i<start.length;i++) start[i]=sA*guide[i]+sN*gaussian(rng)
  return runPinnedDiffusion(guide,start)
}

export function fieldDigest(field: Float32Array):string {
  const bytes=Buffer.alloc(field.length*4)
  for(let i=0;i<field.length;i++) bytes.writeFloatLE(field[i],i*4)
  return createHash('sha256').update(bytes).digest('hex')
}
