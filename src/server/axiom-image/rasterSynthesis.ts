import {createHash} from 'node:crypto'
import {verifyDiffusionWeights} from './pinnedWeights.ts'
import {dimensionsForAspect,upscaleAndCompose} from './geometricCompositor.ts'
import {hashSeed} from './imageMath.ts'
import {pickPalette,poolGuide,buildCoarseGuide} from './geometricGuide.ts'
import {runAxiomConditionalDiffusion,fieldDigest} from './diffusionKernel.ts'
import {encodeRgbaPng} from './pngCodec.ts'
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
