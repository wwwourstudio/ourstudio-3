import {checkedImageAppearance} from './localImageAppearance'
import type { ParameterInstance } from './elementGraph'
import type { ElementStyle } from './builderData'

export const writableCssProperties = {
  color: 'color',
  backgroundColor: 'background-color',
  fontSize: 'font-size',
  fontWeight: 'font-weight',
  fontStyle: 'font-style',
  textTransform: 'text-transform',
  letterSpacing: 'letter-spacing',
  lineHeight: 'line-height',
  opacity: 'opacity',
  filter: 'filter',
  padding: 'padding',
  margin: 'margin',
  borderRadius: 'border-radius',
  textAlign: 'text-align',
} as const satisfies Partial<Record<keyof ElementStyle, string>>

export type WritableCssKey = keyof typeof writableCssProperties
export type CssValue = { property: string; value: string }
export function isWritableCssKey(key: string): key is WritableCssKey {
  return Object.hasOwn(writableCssProperties, key)
}

export function cssProperty(key: string): string {
  if (isWritableCssKey(key)) return writableCssProperties[key]
  if (key === 'gridColumns') return '--os-grid-cols'
  return key.replace(/[A-Z]/g, c => '-' + c.toLowerCase())
}

/** Presentation only. Never expose opaque asset URLs or embed declaration text as markup. */
export function displayCssValue(value: string): string {
  return /url\s*\(|(?:data|blob):/i.test(value) ? '[asset reference]' : value
}

export function parseCssDeclarations(css: string): CssValue[] {
  // Detached style object: parse declarations without applying them to a rendered node.
  if (typeof document === 'undefined') return []
  const style = document.createElement('div').style
  style.cssText = css
  return Array.from(style).map(property => ({
    property,
    value: displayCssValue(style.getPropertyValue(property).trim() + (style.getPropertyPriority(property) ? ' !important' : '')),
  }))
}

/** Deliberately small bounded UI contract. No free-form CSS, functions, URLs, or delimiters. */
export function checkedCssValue(key: WritableCssKey, input: string): string | null {
  const value = input.trim()
  if (!value || value.length > 60 || /[{};\\<>"']/.test(value)) return null
  const numberRange = (min: number, max: number, unit = '') => {
    const match = value.match(unit === 'px' ? /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))px$/ : /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))$/)
    return Boolean(match && Number(match[1]) >= min && Number(match[1]) <= max)
  }
  switch (key) {
    case 'color': case 'backgroundColor': return /^#[a-f\d]{6}$/i.test(value) ? value : null
    case 'fontSize': return numberRange(8, 128, 'px') ? value : null
    case 'fontWeight': return /^(?:normal|bold|[1-9]00)$/.test(value) ? value : null
    case 'fontStyle': return /^(?:normal|italic)$/.test(value) ? value : null
    case 'textTransform': return /^(?:none|uppercase|lowercase|capitalize)$/.test(value) ? value : null
    case 'textAlign': return /^(?:left|center|right)$/.test(value) ? value : null
    case 'lineHeight': return numberRange(0.8, 3) ? value : null
    case 'opacity': return numberRange(0, 1) ? value : null
    case 'filter': return checkedImageAppearance(value)
    case 'letterSpacing': return numberRange(-2, 10, 'px') || /^-?(?:0(?:\.\d+)?|1(?:\.0+)?)em$/.test(value) && Number.parseFloat(value) >= -.2 ? value : null
    case 'padding': case 'margin': case 'borderRadius': {
      const parts = value.split(/\s+/)
      return parts.length <= 4 && parts.every(part => /^(?:0|\d{1,3}(?:\.\d+)?px)$/.test(part) && Number.parseFloat(part) <= 96) ? parts.join(' ') : null
    }
  }
}

export function canEditDeclaredStyle(instance: ParameterInstance, key: string): key is WritableCssKey {
  if (!instance.elementId || !isWritableCssKey(key) || !Object.hasOwn(instance.declaredStyle, key) || typeof instance.declaredStyle[key] !== 'string') return false
  // The element must emit the saved value through the actual renderer mapping.
  const property = writableCssProperties[key]
  if (typeof document === 'undefined') return false
  const safe = checkedCssValue(key, instance.declaredStyle[key])
  if (!safe) return false
  const rendered = document.createElement('div').style
  rendered.cssText = instance.inlineCss
  const expected = document.createElement('div').style
  expected.setProperty(property, safe)
  const actual = rendered.getPropertyValue(property)
  // CSSOM expands shorthands (padding, margin, border-radius), but querying the
  // original property reconstructs the canonical value. Compare both parsed values.
  return Boolean(actual && actual === expected.getPropertyValue(property))
}
