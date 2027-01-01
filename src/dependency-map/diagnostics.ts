import {assets,type ElementStyle,type Site} from '../builderData'
import type {DepIssue} from './types'

function parseHexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().toLowerCase()
  const match = clean.match(/^#([\da-f]{3}|[\da-f]{6})$/)
  if (!match) return null
  const raw = match[1]
  const full = raw.length === 3 ? raw.split('').map(c => c + c).join('') : raw
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ]
}

export function isValidHex(color: string | undefined): boolean {
  if (!color) return true
  return /^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(color.trim()) || /^rgba?\(/.test(color.trim())
}

function relativeLuminance(rgb: [number, number, number]): number {
  const lin = (v: number) => {
    const s = Math.max(0, Math.min(255, v)) / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2])
}

export function contrastRatio(fgHex: string, bgHex: string): number | null {
  const fg = parseHexToRgb(fgHex)
  const bg = parseHexToRgb(bgHex)
  if (!fg || !bg) return null
  const l1 = relativeLuminance(fg)
  const l2 = relativeLuminance(bg)
  const bright = Math.max(l1, l2)
  const dark = Math.min(l1, l2)
  return (bright + 0.05) / (dark + 0.05)
}

export function checkStyleIssues(elementId: string, style?: ElementStyle, defaultBg?: string): DepIssue[] {
  const issues: DepIssue[] = []
  if (!style) return issues

  if (style.color && !isValidHex(style.color)) {
    issues.push({
      id: `${elementId}-bad-color`,
      severity: 'error',
      code: 'INVALID_COLOR',
      message: `Invalid text color "${style.color}".`,
      fixLabel: 'Reset invalid color',
    })
  }
  if (style.backgroundColor && !isValidHex(style.backgroundColor)) {
    issues.push({
      id: `${elementId}-bad-bg`,
      severity: 'error',
      code: 'INVALID_BG',
      message: `Invalid background "${style.backgroundColor}".`,
      fixLabel: 'Reset invalid background',
    })
  }

  const effectiveBg = style.backgroundColor || defaultBg
  if (style.color && effectiveBg && isValidHex(style.color) && isValidHex(effectiveBg)) {
    const ratio = contrastRatio(style.color, effectiveBg)
    if (ratio !== null && ratio < 3.0) {
      issues.push({
        id: `${elementId}-contrast`,
        severity: 'error',
        code: 'CONTRAST_FAIL',
        message: `Unreadable contrast ${ratio.toFixed(1)}:1 (${style.color} on ${effectiveBg}).`,
        fixLabel: 'Auto-fix readable contrast',
      })
    } else if (ratio !== null && ratio < 4.5) {
      issues.push({
        id: `${elementId}-contrast-warn`,
        severity: 'warning',
        code: 'CONTRAST_LOW',
        message: `Low contrast ${ratio.toFixed(1)}:1 (${style.color} on ${effectiveBg}).`,
        fixLabel: 'Boost contrast to WCAG AA',
      })
    }
  }

  if (style.fontSize) {
    const pxMatch = style.fontSize.match(/^(\d+(?:\.\d+)?)px$/i)
    if (pxMatch) {
      const size = Number(pxMatch[1])
      if (size < 10 || size > 180) {
        issues.push({
          id: `${elementId}-fontsize`,
          severity: 'warning',
          code: 'FONT_SIZE_BOUNDS',
          message: `Font size ${size}px is outside recommended 10–180px range.`,
          fixLabel: 'Clamp font size',
        })
      }
    }
  }

  return issues
}

export function checkTextLeaf(elementId: string, label: string, value: string, required = true): DepIssue[] {
  const issues: DepIssue[] = []
  if (required && !value.trim()) {
    issues.push({
      id: `${elementId}-empty`,
      severity: 'error',
      code: 'EMPTY_COPY',
      message: `${label} is empty and cannot render.`,
      fixLabel: 'Restore default copy',
    })
  }
  return issues
}

export function checkMediaLeaf(site: Site, elementId: string, label: string): DepIssue[] {
  const issues: DepIssue[] = []
  const ov = site.mediaOverrides[elementId]
  if (ov) {
    const src = (ov.src || '').trim()
    if (!src) {
      issues.push({
        id: `${elementId}-empty-src`,
        severity: 'error',
        code: 'MISSING_MEDIA',
        message: `${label} has an empty media URL.`,
        fixLabel: 'Restore bundled asset',
      })
    } else if (
      !/^(https?:\/\/|data:image\/|data:video\/|blob:|\/)/i.test(src) &&
      !assets.includes(src)
    ) {
      issues.push({
        id: `${elementId}-invalid-src`,
        severity: 'error',
        code: 'INVALID_MEDIA_URL',
        message: `${label} source "${src.slice(0, 42)}" is invalid.`,
        fixLabel: 'Restore bundled asset',
      })
    }
  }
  return issues
}
