import {requestDojoOperation} from '../dojoClient'
import type {AiImagePairResponse} from './aiTypes'
/** Local-only Dojo media operation availability; image payloads never leave the caller. */
export async function requestAiImages(payload: {
  prompt: string
  aspectRatio: '16:9' | '4:3' | '1:1'
  batch: number
}): Promise<AiImagePairResponse> {
  const res = await requestDojoOperation('/api/ai/images')
  const data = (await res.json().catch(() => ({}))) as Partial<AiImagePairResponse> & { error?: string }
  if (!res.ok) {
    throw new Error(data.error || `Image generation failed (${res.status}).`)
  }
  if (!data.a?.src || !data.b?.src) {
    throw new Error('Image endpoint returned an incomplete response.')
  }
  return data as AiImagePairResponse
}

export async function requestAiSingleImage(payload: {
  prompt: string
  aspectRatio: '16:9' | '4:3' | '1:1' | '3:2' | '3:4' | '9:16'
  style?: string
}): Promise<{ src: string; aspectRatio: string }> {
  const res = await requestDojoOperation('/api/ai/media/image')
  const data = (await res.json().catch(() => ({}))) as { src?: string; aspectRatio?: string; error?: string }
  if (!res.ok) {
    throw new Error(data.error || `Image generation failed (${res.status}).`)
  }
  if (!data.src) {
    throw new Error('Image endpoint returned no image.')
  }
  return { src: data.src, aspectRatio: data.aspectRatio || payload.aspectRatio }
}

export async function requestAiEditImage(payload: {
  imageData: string
  mimeType: string
  prompt: string
  aspectRatio?: '16:9' | '4:3' | '1:1' | '3:2' | '3:4' | '9:16'
}): Promise<{ src: string }> {
  const res = await requestDojoOperation('/api/ai/media/edit')
  const data = (await res.json().catch(() => ({}))) as { src?: string; error?: string }
  if (!res.ok) {
    throw new Error(data.error || `Image edit failed (${res.status}).`)
  }
  if (!data.src) {
    throw new Error('Image edit endpoint returned no image.')
  }
  return { src: data.src }
}

export async function requestAiLogoSvg(payload: {
  prompt: string
  brandName: string
  style: import('../logoStudio').LogoSvgStyle
}): Promise<{ concepts: import('../logoStudio').LogoSvgConcept[] }> {
  const res = await requestDojoOperation('/api/ai/logo-svg')
  const data = (await res.json().catch(() => ({}))) as {
    concepts?: import('../logoStudio').LogoSvgConcept[]
    error?: string
  }
  if (!res.ok) {
    throw new Error(data.error || `Logo design request failed (${res.status}).`)
  }
  if (!Array.isArray(data.concepts) || data.concepts.length === 0) {
    throw new Error('No vector logo concepts were returned.')
  }
  return {
    concepts: data.concepts.slice(0, 2),
  }
}
