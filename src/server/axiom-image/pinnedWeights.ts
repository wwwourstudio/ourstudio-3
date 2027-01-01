import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {AXIOM_DIFFUSION_WEIGHTS_SHA256,type DiffusionWeights} from './imageContract.ts'

/** Exact immutable weight bytes and bounded dimensions; the experiment is opt-in only. */
const WEIGHTS_URL = new URL('../axiom/conditional-diffusion-m1-v2.weights.json', import.meta.url)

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
