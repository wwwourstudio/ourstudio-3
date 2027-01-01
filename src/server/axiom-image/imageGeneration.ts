import {createHash} from 'node:crypto'
import {synthesizeAxiomRaster} from './rasterSynthesis.ts'
import {makeImageReceipt} from './imageReceipt.ts'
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
