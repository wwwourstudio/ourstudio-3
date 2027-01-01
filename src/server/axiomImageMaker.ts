// Compatible API for the standalone Axiom geometric raster experiment.
// Candidate-only artwork and local transforms; no photorealistic model, network or runtime authority.
export {AXIOM_DIFFUSION_WEIGHTS_SHA256,IMAGE_EXPERIMENT_SCOPE,type AxiomImageReceipt} from './axiom-image/imageContract.ts'
export {verifyDiffusionWeights,verifyDiffusionWeightBytes,diffusionImageMakerEnabled} from './axiom-image/pinnedWeights.ts'
export {runPinnedDiffusion} from './axiom-image/diffusionKernel.ts'
export {encodeRgbaPng} from './axiom-image/pngCodec.ts'
export {synthesizeAxiomRaster} from './axiom-image/rasterSynthesis.ts'
export {runDojoGenerateImages,runDojoSingleImage} from './axiom-image/imageGeneration.ts'
export {runDojoEditImage} from './axiom-image/rasterEdit.ts'
