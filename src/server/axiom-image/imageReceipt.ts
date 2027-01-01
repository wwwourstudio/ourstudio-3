import {createHash} from 'node:crypto'
import {AXIOM_SOURCE_PIN} from '../../dojoCapabilities.ts'
import {AXIOM_DIFFUSION_WEIGHTS_SHA256,IMAGE_EXPERIMENT_SCOPE,type AxiomImageReceipt} from './imageContract.ts'
/** Standalone experiment receipts explicitly cannot authorize production or claim photorealism. */
export function makeImageReceipt(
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
