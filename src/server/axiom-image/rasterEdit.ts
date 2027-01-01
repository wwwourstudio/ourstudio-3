import {createHash} from 'node:crypto'
import {decodePngToRgba,encodeRgbaPng} from './pngCodec.ts'
import {hexToRgb,clamp} from './imageMath.ts'
import {makeImageReceipt} from './imageReceipt.ts'
/** Bounded local color transform of supplied PNG only; no object replacement or external generation. */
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
