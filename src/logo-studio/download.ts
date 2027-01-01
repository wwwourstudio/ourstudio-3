import type {SiteLogo} from './catalog'
import {buildStandaloneLogoSvg} from './svg'
function safeLogoSlug(text: string): string {
  return (text || 'brand-logo').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'brand-logo'
}

export function downloadLogoSvg(logo: SiteLogo): void {
  if (logo.kind === 'upload') {
    const link = document.createElement('a')
    link.href = logo.src
    link.download = logo.fileName || 'custom-logo'
    link.click()
    return
  }
  const svg = buildStandaloneLogoSvg(logo)
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${safeLogoSlug(logo.text)}-${logo.mark}.svg`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadLogoPng(logo: SiteLogo): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    let revokeUrl: string | null = null

    img.onload = () => {
      const scale = 3
      const w = (img.naturalWidth || 240) * scale
      const h = (img.naturalHeight || 64) * scale
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        if (revokeUrl) URL.revokeObjectURL(revokeUrl)
        reject(new Error('Canvas unavailable'))
        return
      }
      ctx.drawImage(img, 0, 0, w, h)
      canvas.toBlob(blob => {
        if (revokeUrl) URL.revokeObjectURL(revokeUrl)
        if (!blob) {
          reject(new Error('PNG export failed'))
          return
        }
        const pngUrl = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = pngUrl
        link.download = logo.kind === 'upload' ? `${safeLogoSlug(logo.fileName)}.png` : `${safeLogoSlug(logo.text)}-${logo.mark}.png`
        link.click()
        window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1000)
        resolve()
      }, 'image/png')
    }

    img.onerror = () => {
      if (revokeUrl) URL.revokeObjectURL(revokeUrl)
      reject(new Error('Could not rasterize logo'))
    }

    if (logo.kind === 'upload') {
      img.src = logo.src
    } else {
      const svg = buildStandaloneLogoSvg(logo)
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
      revokeUrl = URL.createObjectURL(blob)
      img.src = revokeUrl
    }
  })
}
