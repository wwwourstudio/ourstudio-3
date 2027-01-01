import {AXIOM_SOURCE_PIN} from '../../dojoCapabilities.ts'
export const AXIOM_DIFFUSION_WEIGHTS_SHA256 =
  '2e83e70c9be9a8f6c02ec4cdb1af6dee772e21c7e55766f49ca5f5dfea1900ef' as const

export const IMAGE_EXPERIMENT_SCOPE = 'axiom-experimental-geometric-raster' as const

export type DiffusionWeights = {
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
