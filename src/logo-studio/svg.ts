import {OWNER_LOCAL_ONLY} from '../localOnlyMode'
import {getLogoFont,type CustomLogoSpec,type LogoSvgColorRole,type LogoSvgShape,type SiteLogo} from './catalog'
function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!)
}

const SAFE_SVG_TAGS = new Set<LogoSvgShape['tag']>(['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse'])
const SAFE_COLOR_ROLES = new Set<LogoSvgColorRole>(['accent', 'text', 'bg', 'none'])

function resolveColorRole(role: LogoSvgColorRole, accent: string, textColor: string, bgColor: string): string {
  if (role === 'accent') return escapeXml(accent)
  if (role === 'text') return escapeXml(textColor)
  if (role === 'bg') return escapeXml(bgColor)
  return 'none'
}

export function renderLogoShapesInner(
  shapes: LogoSvgShape[],
  accent: string,
  textColor: string,
  bgColor = '#0f0f10',
): string {
  const safeNum = (v: unknown, min: number, max: number): number | null =>
    typeof v === 'number' && Number.isFinite(v) ? Number(Math.max(min, Math.min(max, v)).toFixed(2)) : null

  return shapes
    .slice(0, 12)
    .map(shape => {
      if (!shape || !SAFE_SVG_TAGS.has(shape.tag)) return ''
      const fillRole = SAFE_COLOR_ROLES.has(shape.fillRole) ? shape.fillRole : 'none'
      const strokeRole = SAFE_COLOR_ROLES.has(shape.strokeRole) ? shape.strokeRole : 'none'
      if (fillRole === 'none' && strokeRole === 'none') return ''

      const attrs: string[] = []
      if (shape.tag === 'path') {
        if (typeof shape.d !== 'string' || !/^[MmZzLlHhVvCcSsQqTtAa0-9.,+\-\s]+$/.test(shape.d.trim())) return ''
        attrs.push(`d="${escapeXml(shape.d.trim().slice(0, 500))}"`)
      } else if (shape.tag === 'circle') {
        const cx = safeNum(shape.cx, -10, 38)
        const cy = safeNum(shape.cy, -10, 38)
        const r = safeNum(shape.r, 0.5, 20)
        if (cx === null || cy === null || r === null) return ''
        attrs.push(`cx="${cx}"`, `cy="${cy}"`, `r="${r}"`)
      } else if (shape.tag === 'ellipse') {
        const cx = safeNum(shape.cx, -10, 38)
        const cy = safeNum(shape.cy, -10, 38)
        const rx = safeNum(shape.rx, 0.5, 20)
        const ry = safeNum(shape.ry, 0.5, 20)
        if (cx === null || cy === null || rx === null || ry === null) return ''
        attrs.push(`cx="${cx}"`, `cy="${cy}"`, `rx="${rx}"`, `ry="${ry}"`)
      } else if (shape.tag === 'rect') {
        const x = safeNum(shape.x, -6, 30)
        const y = safeNum(shape.y, -6, 30)
        const width = safeNum(shape.width, 0.5, 28)
        const height = safeNum(shape.height, 0.5, 28)
        if (x === null || y === null || width === null || height === null) return ''
        attrs.push(`x="${x}"`, `y="${y}"`, `width="${width}"`, `height="${height}"`)
        const rx = safeNum(shape.rx, 0, 14)
        const ry = safeNum(shape.ry, 0, 14)
        if (rx !== null) attrs.push(`rx="${rx}"`)
        if (ry !== null) attrs.push(`ry="${ry}"`)
      } else if (shape.tag === 'line') {
        const x1 = safeNum(shape.x1, -6, 34)
        const y1 = safeNum(shape.y1, -6, 34)
        const x2 = safeNum(shape.x2, -6, 34)
        const y2 = safeNum(shape.y2, -6, 34)
        if (x1 === null || y1 === null || x2 === null || y2 === null) return ''
        attrs.push(`x1="${x1}"`, `y1="${y1}"`, `x2="${x2}"`, `y2="${y2}"`)
      } else if (shape.tag === 'polyline' || shape.tag === 'polygon') {
        if (typeof shape.points !== 'string' || !/^[0-9.,+\-\s]+$/.test(shape.points.trim())) return ''
        attrs.push(`points="${escapeXml(shape.points.trim().slice(0, 300))}"`)
      }

      if (typeof shape.transform === 'string' && /^(?:(?:rotate|translate|scale)\([0-9.,+\-\s]+\)\s*)+$/.test(shape.transform.trim())) {
        attrs.push(`transform="${escapeXml(shape.transform.trim().slice(0, 80))}"`)
      }

      attrs.push(`fill="${resolveColorRole(fillRole, accent, textColor, bgColor)}"`)
      if (strokeRole !== 'none') {
        attrs.push(`stroke="${resolveColorRole(strokeRole, accent, textColor, bgColor)}"`)
        const sw = safeNum(shape.strokeWidth, 0.6, 4) ?? 1.9
        attrs.push(`stroke-width="${sw}"`)
        if (shape.strokeLinecap === 'round' || shape.strokeLinecap === 'butt' || shape.strokeLinecap === 'square') {
          attrs.push(`stroke-linecap="${shape.strokeLinecap}"`)
        }
        if (shape.strokeLinejoin === 'round' || shape.strokeLinejoin === 'miter' || shape.strokeLinejoin === 'bevel') {
          attrs.push(`stroke-linejoin="${shape.strokeLinejoin}"`)
        }
      }
      const opacity = safeNum(shape.opacity, 0.15, 1)
      if (opacity !== null && opacity < 1) {
        attrs.push(`opacity="${opacity}"`)
      }

      return `<${shape.tag} ${attrs.join(' ')}/>`
    })
    .filter(Boolean)
    .join('')
}

export function renderLogoMarkSvg(spec: CustomLogoSpec, size = 24, bgColor = '#0f0f10'): string {
  const a = escapeXml(spec.accent)
  const t = escapeXml(spec.textColor)
  const initial = escapeXml((spec.text.trim()[0] || 'N').toUpperCase())
  const common = `width="${size}" height="${size}" viewBox="0 0 28 28" fill="none" aria-hidden="true"`

  if (Array.isArray(spec.aiShapes) && spec.aiShapes.length > 0) {
    const inner = renderLogoShapesInner(spec.aiShapes, spec.accent, spec.textColor, bgColor)
    if (inner) return `<svg ${common}>${inner}</svg>`
  }

  switch (spec.mark) {
    case 'alpine':
      return `<svg ${common}><path d="M2 22 10.5 7l5.2 8.2L19.5 10 26 22H2Z" stroke="${a}" stroke-width="2" stroke-linejoin="round"/><path d="M7.8 14.2 10.5 16l3.2-2.6" stroke="${t}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    case 'compass':
      return `<svg ${common}><circle cx="14" cy="14" r="10.5" stroke="${a}" stroke-width="1.9"/><path d="m14 6.5 2.6 5.6L21.5 14l-4.9 1.9L14 21.5l-2.6-5.6L6.5 14l4.9-1.9L14 6.5Z" fill="${a}"/><circle cx="14" cy="14" r="2" fill="#0f0f10"/></svg>`
    case 'hex':
      return `<svg ${common}><path d="M14 2.5 24 8.2v11.6L14 25.5 4 19.8V8.2L14 2.5Z" stroke="${a}" stroke-width="2" stroke-linejoin="round"/><path d="m9 18 5-8 5 8" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    case 'horizon':
      return `<svg ${common}><path d="M4 17.5h20" stroke="${t}" stroke-width="1.9" stroke-linecap="round"/><path d="M7 17.5a7 7 0 0 1 14 0" fill="${a}"/><path d="M8 21.5c2 1 4 1 6 0s4-1 6 0" stroke="${a}" stroke-width="1.8" stroke-linecap="round"/></svg>`
    case 'northstar':
      return `<svg ${common}><path d="M14 2c1.1 7.2 4.8 10.9 12 12-7.2 1.1-10.9 4.8-12 12-1.1-7.2-4.8-10.9-12-12 7.2-1.1 10.9-4.8 12-12Z" fill="${a}"/></svg>`
    case 'monogram':
      return `<svg ${common}><rect x="2.5" y="2.5" width="23" height="23" rx="6.5" fill="${a}"/><text x="14" y="19" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="14" fill="#09090b">${initial}</text></svg>`
    case 'ridge':
      return `<svg ${common}><path d="M3 12c3.5-4 6.5-4 10 0s6.5 4 12 0" stroke="${a}" stroke-width="2" stroke-linecap="round"/><path d="M3 17c3.5-4 6.5-4 10 0s6.5 4 12 0" stroke="${t}" stroke-width="1.8" stroke-linecap="round" opacity="0.85"/><path d="M3 22c3.5-4 6.5-4 10 0s6.5 4 12 0" stroke="${a}" stroke-width="1.6" stroke-linecap="round" opacity="0.6"/></svg>`
    case 'circle':
      return `<svg ${common}><circle cx="14" cy="14" r="9.5" stroke="${a}" stroke-width="2.2" stroke-dasharray="42 18" stroke-linecap="round"/><circle cx="14" cy="14" r="4" fill="${t}"/></svg>`
    case 'pine':
      return `<svg ${common}><path d="M14 3 7.5 13h3.2L6.5 21h15l-4.2-8h3.2L14 3Z" stroke="${a}" stroke-width="1.9" stroke-linejoin="round"/><path d="M14 21v4" stroke="${t}" stroke-width="2" stroke-linecap="round"/></svg>`
    case 'frame':
      return `<svg ${common}><rect x="3.5" y="3.5" width="21" height="21" rx="3.5" stroke="${a}" stroke-width="2"/><circle cx="14" cy="11.5" r="2.8" fill="${a}"/><path d="m7 21 5.5-5.5 3.5 3 2.5-2 3 4.5" stroke="${t}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    case 'orbit':
      return `<svg ${common}><ellipse cx="14" cy="14" rx="11" ry="5" transform="rotate(-28 14 14)" stroke="${a}" stroke-width="1.9"/><circle cx="14" cy="14" r="3.6" fill="${t}"/><circle cx="22.5" cy="9.5" r="1.8" fill="${a}"/></svg>`
    case 'chevron':
      return `<svg ${common}><path d="m6 15 8-7 8 7" stroke="${a}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="m8 21 6-5.2 6 5.2" stroke="${t}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  }
}

export function renderSiteLogoHtml(logo: SiteLogo, context: 'header' | 'footer'): string {
  if (logo.kind === 'upload') {
    const height = context === 'header' ? 28 : 22
    const alt = escapeXml(logo.text || logo.fileName || 'Brand logo')
    return `<img src="${escapeXml(logo.src)}" alt="${alt}" style="height:${height}px;width:auto;max-width:160px;object-fit:contain;display:block"/>`
  }

  const font = getLogoFont(logo.font)
  const markSize = context === 'header' ? 24 : 20
  const textSize = context === 'header' ? 16 : 14
  const mark = renderLogoMarkSvg(logo, markSize)
  const text = escapeXml(logo.text)
  const fontStyle = `font-family:${font.family};font-weight:${font.weight};letter-spacing:${font.letterSpacing};font-size:${textSize}px;line-height:1;color:${escapeXml(logo.textColor)};`

  if (logo.layout === 'badge') {
    return `<span style="display:inline-flex;align-items:center;gap:8px;padding:4px 10px 4px 6px;border-radius:999px;background:rgba(255,255,255,.07);border:1px solid ${escapeXml(logo.accent)}55;">${mark}<span style="${fontStyle}">${text}</span></span>`
  }
  if (logo.layout === 'underline') {
    return `<span style="display:inline-flex;align-items:center;gap:8px;padding-bottom:3px;border-bottom:2px solid ${escapeXml(logo.accent)};">${mark}<span style="${fontStyle}">${text}</span></span>`
  }
  if (logo.layout === 'minimal') {
    return `<span style="display:inline-flex;align-items:center;gap:7px;">${mark}<span style="${fontStyle}font-size:${textSize - 1}px;">${text}</span></span>`
  }
  return `<span style="display:inline-flex;align-items:center;gap:9px;">${mark}<span style="${fontStyle}">${text}</span></span>`
}

export function buildStandaloneLogoSvg(logo: CustomLogoSpec): string {
  const font = getLogoFont(logo.font)
  const text = escapeXml(logo.text.trim() || 'NORTHLINE')
  const markInner = renderLogoMarkSvg(logo, 36).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')
  const textWidthEst = Math.max(90, text.length * 14.5 + (logo.layout === 'badge' ? 28 : 12))
  const width = Math.ceil(68 + textWidthEst)
  const height = 64
  const padX = logo.layout === 'badge' ? 18 : 12
  const bg =
    logo.layout === 'badge'
      ? `<rect x="4" y="8" width="${width - 8}" height="${height - 16}" rx="24" fill="#151a16" stroke="${escapeXml(logo.accent)}" stroke-opacity="0.55" stroke-width="1.5"/>`
      : ''
  const underline =
    logo.layout === 'underline'
      ? `<line x1="${padX}" y1="${height - 10}" x2="${width - padX}" y2="${height - 10}" stroke="${escapeXml(logo.accent)}" stroke-width="2.5" stroke-linecap="round"/>`
      : ''
  const textX = padX + 46
  const textY = 39

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
${!OWNER_LOCAL_ONLY && logo.shapeSource !== 'local-geometry' ? `<style>@import url('https://fonts.googleapis.com/css2?family=${font.googleParam}&amp;display=swap');</style>` : ''}
  ${bg}
  <g transform="translate(${padX}, 14) scale(${36 / 28})">${markInner}</g>
  <text x="${textX}" y="${textY}" font-family="${escapeXml(font.family.replace(/'/g, ''))}" font-weight="${font.weight}" font-size="20" letter-spacing="${font.letterSpacing}" fill="${escapeXml(logo.textColor)}">${text}</text>
  ${underline}
</svg>`
}
