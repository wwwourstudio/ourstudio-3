import type { Site } from './builderData'

const SAFE_SITE_PAYLOAD_BYTES = 820_000
const HARD_SITE_PAYLOAD_BYTES = 920_000
const IMAGE_COMPRESS_THRESHOLD_BYTES = 180_000
const SINGLE_IMAGE_TARGET_BYTES = 220_000

export function estimateBytes(value: unknown): number {
  const str = typeof value === 'string' ? value : JSON.stringify(value)
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str).length
  }
  return str.length
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${Math.round(kb)} KB`
  return `${(kb / 1024).toFixed(1)} MB`
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not decode image for compression.'))
    img.src = dataUrl
  })
}

export async function compressImageDataUrl(
  dataUrl: string,
  options?: {
    maxDimension?: number
    targetBytes?: number
  },
): Promise<{ dataUrl: string; originalBytes: number; compressedBytes: number; changed: boolean }> {
  const originalBytes = estimateBytes(dataUrl)
  if (!dataUrl.startsWith('data:image/') || dataUrl.startsWith('data:image/svg+xml')) {
    return { dataUrl, originalBytes, compressedBytes: originalBytes, changed: false }
  }
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return { dataUrl, originalBytes, compressedBytes: originalBytes, changed: false }
  }

  const maxDimension = options?.maxDimension ?? 1440
  const targetBytes = options?.targetBytes ?? SINGLE_IMAGE_TARGET_BYTES
  if (originalBytes <= targetBytes) {
    return { dataUrl, originalBytes, compressedBytes: originalBytes, changed: false }
  }

  try {
    const img = await loadImage(dataUrl)
    const naturalW = img.naturalWidth || img.width
    const naturalH = img.naturalHeight || img.height
    if (!naturalW || !naturalH) {
      return { dataUrl, originalBytes, compressedBytes: originalBytes, changed: false }
    }

    const scaleSteps = [maxDimension, 1200, 960, 760, 600]
    const qualitySteps = [0.82, 0.72, 0.62, 0.5]
    const mimeCandidates = ['image/webp', 'image/jpeg']

    let bestUrl = dataUrl
    let bestBytes = originalBytes

    for (const dim of scaleSteps) {
      const ratio = Math.min(1, dim / Math.max(naturalW, naturalH))
      const width = Math.max(1, Math.round(naturalW * ratio))
      const height = Math.max(1, Math.round(naturalH * ratio))

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) break

      ctx.clearRect(0, 0, width, height)
      ctx.drawImage(img, 0, 0, width, height)

      for (const mime of mimeCandidates) {
        for (const quality of qualitySteps) {
          const candidate = canvas.toDataURL(mime, quality)
          if (!candidate.startsWith(`data:${mime}`)) continue
          const candidateBytes = estimateBytes(candidate)
          if (candidateBytes < bestBytes) {
            bestUrl = candidate
            bestBytes = candidateBytes
          }
          if (bestBytes <= targetBytes) {
            return {
              dataUrl: bestUrl,
              originalBytes,
              compressedBytes: bestBytes,
              changed: bestBytes < originalBytes,
            }
          }
        }
      }
    }

    return {
      dataUrl: bestUrl,
      originalBytes,
      compressedBytes: bestBytes,
      changed: bestBytes < originalBytes,
    }
  } catch {
    return { dataUrl, originalBytes, compressedBytes: originalBytes, changed: false }
  }
}

export type SiteMediaCompressionResult = {
  site: Site
  compressedCount: number
  savedBytes: number
  totalBytes: number
  stillOverLimit: boolean
  droppedCount: number
}

export async function compressSiteMedia(
  rawSite: Site,
  options?: {
    targetBytes?: number
    hardLimitBytes?: number
  },
): Promise<SiteMediaCompressionResult> {
  const targetBytes = options?.targetBytes ?? SAFE_SITE_PAYLOAD_BYTES
  const hardLimitBytes = options?.hardLimitBytes ?? HARD_SITE_PAYLOAD_BYTES

  let compressedCount = 0
  let savedBytes = 0
  let droppedCount = 0

  const nextMedia: Site['mediaOverrides'] = { ...(rawSite.mediaOverrides ?? {}) }
  const mediaEntries = Object.entries(nextMedia)

  const inlineImageKeys = mediaEntries
    .filter(([, val]) => val && val.kind === 'image' && typeof val.src === 'string' && val.src.startsWith('data:image/'))
    .map(([key]) => key)

  const perImageBudget = inlineImageKeys.length > 0
    ? Math.max(70_000, Math.min(SINGLE_IMAGE_TARGET_BYTES, Math.floor((targetBytes * 0.65) / inlineImageKeys.length)))
    : SINGLE_IMAGE_TARGET_BYTES

  for (const [key, val] of mediaEntries) {
    if (!val || typeof val.src !== 'string') continue
    if (val.src.startsWith('blob:')) {
      delete nextMedia[key]
      droppedCount += 1
      continue
    }
    if (val.kind === 'image' && val.src.startsWith('data:image/')) {
      const size = estimateBytes(val.src)
      if (size > Math.min(IMAGE_COMPRESS_THRESHOLD_BYTES, perImageBudget)) {
        const result = await compressImageDataUrl(val.src, {
          maxDimension: 1280,
          targetBytes: perImageBudget,
        })
        if (result.changed) {
          nextMedia[key] = { ...val, src: result.dataUrl }
          compressedCount += 1
          savedBytes += result.originalBytes - result.compressedBytes
        }
      }
    }
  }

  let nextLogo = rawSite.logo ?? null
  if (nextLogo && nextLogo.kind === 'upload' && typeof nextLogo.src === 'string') {
    if (nextLogo.src.startsWith('blob:')) {
      nextLogo = null
      droppedCount += 1
    } else if (nextLogo.src.startsWith('data:image/') && estimateBytes(nextLogo.src) > 120_000) {
      const result = await compressImageDataUrl(nextLogo.src, {
        maxDimension: 640,
        targetBytes: 90_000,
      })
      if (result.changed) {
        nextLogo = { ...nextLogo, src: result.dataUrl }
        compressedCount += 1
        savedBytes += result.originalBytes - result.compressedBytes
      }
    }
  }

  const nextSite: Site = {
    ...rawSite,
    mediaOverrides: nextMedia,
    logo: nextLogo,
  }

  let totalBytes = estimateBytes(nextSite)

  // If still over budget, try a firmer second compression pass on the largest inline images
  if (totalBytes > hardLimitBytes && inlineImageKeys.length > 0) {
    const tightBudget = Math.max(45_000, Math.floor((targetBytes * 0.5) / inlineImageKeys.length))
    for (const key of inlineImageKeys) {
      const val = nextSite.mediaOverrides[key]
      if (!val || !val.src.startsWith('data:image/')) continue
      const result = await compressImageDataUrl(val.src, {
        maxDimension: 840,
        targetBytes: tightBudget,
      })
      if (result.changed) {
        nextSite.mediaOverrides[key] = { ...val, src: result.dataUrl }
        compressedCount += 1
        savedBytes += result.originalBytes - result.compressedBytes
      }
    }
    totalBytes = estimateBytes(nextSite)
  }

  return {
    site: nextSite,
    compressedCount,
    savedBytes,
    totalBytes,
    stillOverLimit: totalBytes > hardLimitBytes,
    droppedCount,
  }
}

export const FIRESTORE_SAFE_SITE_BYTES = SAFE_SITE_PAYLOAD_BYTES
export const FIRESTORE_HARD_SITE_BYTES = HARD_SITE_PAYLOAD_BYTES
