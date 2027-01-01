import type {ElementStyle} from './site-types'

export function getReadableTextColor(bgColor: string): '#09090b' | '#f5f5f5' {
  const normalized = bgColor.trim().toLowerCase()
  let r = 20
  let g = 20
  let b = 20
  const hexMatch = normalized.match(/^#([\da-f]{3}|[\da-f]{6})$/)
  if (hexMatch) {
    const raw = hexMatch[1]
    const full = raw.length === 3 ? raw.split('').map(c => c + c).join('') : raw
    r = parseInt(full.slice(0, 2), 16)
    g = parseInt(full.slice(2, 4), 16)
    b = parseInt(full.slice(4, 6), 16)
  } else {
    const rgbMatch = normalized.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
    if (!rgbMatch) return '#f5f5f5'
    r = Number(rgbMatch[1])
    g = Number(rgbMatch[2])
    b = Number(rgbMatch[3])
  }
  const linearize = (v: number) => {
    const s = Math.max(0, Math.min(255, v)) / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  const lum = 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
  const contrastLight = (0.913 + 0.05) / (lum + 0.05)
  const contrastDark = (lum + 0.05) / (0.0027 + 0.05)
  return contrastDark >= contrastLight ? '#09090b' : '#f5f5f5'
}

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}

function hasNonZeroSpacing(value?: string): boolean {
  if (!value) return false
  const matches = value.match(/-?\d+(?:\.\d+)?/g)
  if (!matches) return false
  return matches.some(n => Number(n) !== 0)
}

export function renderStyleAttr(style?: ElementStyle, extra = '', contextual = false): string {
  const parts: string[] = []
  if (extra) parts.push(extra)
  const resolvedColor = style?.contrastMode ? undefined : style?.color ?? (style?.backgroundColor ? getReadableTextColor(style.backgroundColor) : undefined)
  if (resolvedColor) parts.push(`color:${resolvedColor}`)
  if (style?.backgroundColor) parts.push(`background:${style.backgroundColor}`)
  if (style?.fontFamily) parts.push(`font-family:${style.fontFamily}`)
  if (style?.fontSize) parts.push(`font-size:${style.fontSize}`)
  if (style?.fontWeight) parts.push(`font-weight:${style.fontWeight}`)
  if (style?.fontStyle) parts.push(`font-style:${style.fontStyle}`)
  if (style?.textTransform) parts.push(`text-transform:${style.textTransform}`)
  if (style?.letterSpacing) parts.push(`letter-spacing:${style.letterSpacing}`)
  if (style?.lineHeight) parts.push(`line-height:${style.lineHeight}`)
  if (style?.opacity) parts.push(`opacity:${style.opacity}`)
  if (style?.filter) parts.push(`filter:${style.filter}`)
  if (style?.aspectRatio) parts.push(`aspect-ratio:${style.aspectRatio}`)
  if (style?.objectFit) parts.push(`object-fit:${style.objectFit}`)
  if (style?.padding) parts.push(`padding:${style.padding}`)
  if (style?.margin) parts.push(`margin:${style.margin}`)
  if (style?.minHeight) parts.push(`min-height:${style.minHeight}`)
  if (style?.borderRadius) parts.push(`border-radius:${style.borderRadius}`)
  if (style?.textAlign) parts.push(`text-align:${style.textAlign}`)
  if (style?.gridColumns) {
    parts.push(`--os-grid-cols:${style.gridColumns}`)
  }
  if (style?.width) parts.push(`width:${style.width};max-width:100%;flex-shrink:0`)
  if (style?.height) parts.push(`height:${style.height}`)
  if (style?.transform) parts.push(`transform:${style.transform}`)
  const styleText = parts.length ? ` style="${escapeHtml(parts.join(';'))}"` : ''
  const insetAttr = (hasNonZeroSpacing(style?.margin) ? ' data-inset="1"' : '') + ((style?.width||style?.height)?' data-os-sized="1"':'')
  const anim = style?.animation
  const animParts: string[] = []
  if (anim?.scroll && anim.scroll !== 'none') {
    animParts.push(`data-anim-scroll="${escapeHtml(anim.scroll)}"`)
    animParts.push(`data-anim-scroll-mode="${escapeHtml(anim.scrollMode || 'in-out')}"`)
  }
  if (anim?.hover && anim.hover !== 'none') {
    animParts.push(`data-anim-hover="${escapeHtml(anim.hover)}"`)
  }
  if (anim?.shader && anim.shader !== 'none') {
    animParts.push(`data-anim-shader="${escapeHtml(anim.shader)}"`)
    animParts.push(`data-anim-shader-trigger="${escapeHtml(anim.shaderTrigger || 'always')}"`)
    animParts.push(`data-anim-shader-intensity="${String(anim.shaderIntensity ?? 0.65)}"`)
    animParts.push(`data-anim-shader-speed="${escapeHtml(anim.shaderSpeed || 'medium')}"`)
  }
  const contrastAttr = contextual && style?.contrastMode && ['auto','light','dark'].includes(style.contrastMode)
    ? ' data-os-contrast-mode="'+style.contrastMode+'"' : contextual && style?.color && style.colorSource!=='preview-role' ? ' data-os-explicit-color=""' : ''
  return styleText + insetAttr + contrastAttr + (animParts.length ? ' ' + animParts.join(' ') : '')
}
