import {OWNER_LOCAL_ONLY} from './localOnlyMode'
import {SANS_GOOGLE_FONTS} from './google-fonts/sansCatalog'
import {SERIF_GOOGLE_FONTS} from './google-fonts/serifCatalog'
import {DISPLAY_GOOGLE_FONTS} from './google-fonts/displayCatalog'
import {MONO_GOOGLE_FONTS} from './google-fonts/monoCatalog'
import {SCRIPT_GOOGLE_FONTS} from './google-fonts/scriptCatalog'
import type {FontCategory,GoogleFontEntry} from './google-fonts/types'
export type {FontCategory,GoogleFontEntry} from './google-fonts/types'

const FALLBACK_BY_CATEGORY: Record<FontCategory, string> = {
  sans: 'Arial, sans-serif',
  serif: 'Georgia, serif',
  display: 'Arial, sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  script: 'Georgia, cursive',
}

/**
 * Curated high-quality Google Fonts catalog spanning all 5 categories.
 * Users can also search/load ANY Google Font family name directly from fonts.googleapis.com.
 */
export const GOOGLE_FONTS_CATALOG: GoogleFontEntry[] = [
  ...SANS_GOOGLE_FONTS,
  ...SERIF_GOOGLE_FONTS,
  ...DISPLAY_GOOGLE_FONTS,
  ...MONO_GOOGLE_FONTS,
  ...SCRIPT_GOOGLE_FONTS,
]

export const SUGGESTED_DISPLAY_FONTS: string[] = [
  'Playfair Display',
  'Fraunces',
  'Instrument Serif',
  'Space Grotesk',
  'Syne',
  'Plus Jakarta Sans',
  'Unbounded',
  'Bebas Neue',
  'DM Serif Display',
  'Manrope',
]

export const SUGGESTED_BODY_FONTS: string[] = [
  'Manrope',
  'Inter',
  'Plus Jakarta Sans',
  'DM Sans',
  'Geist',
  'Work Sans',
  'IBM Plex Sans',
  'Lora',
  'Newsreader',
  'DM Mono',
]

const FONT_MAP = new Map<string, GoogleFontEntry>(
  GOOGLE_FONTS_CATALOG.map(entry => [entry.family.toLowerCase(), entry]),
)

export function findGoogleFont(family?: string | null): GoogleFontEntry | undefined {
  if (!family) return undefined
  const clean = extractFontFamilyName(family)
  if (!clean) return undefined
  return FONT_MAP.get(clean.toLowerCase())
}

/** Pulls the primary font family name out of a CSS font-family stack like `'Playfair Display', Georgia, serif`. */
export function extractFontFamilyName(value?: string | null): string {
  if (!value) return ''
  const first = value.split(',')[0]?.trim() ?? ''
  return first.replace(/^['"]+|['"]+$/g, '').trim()
}

/** Builds a clean CSS `font-family` stack for any Google Font name. */
export function formatGoogleFontStack(family: string, category?: FontCategory): string {
  const clean = extractFontFamilyName(family)
  if (!clean) return ''
  const entry = FONT_MAP.get(clean.toLowerCase())
  const cat = category ?? entry?.category ?? 'sans'
  return `'${clean}', ${FALLBACK_BY_CATEGORY[cat]}`
}

/** Local/system families and CSS keywords must never cause a Google Fonts request. */
const LOCAL_FONT_NAMES = new Set([
  'arial','arial black','georgia','times new roman','times','verdana','tahoma','trebuchet ms',
  'courier','courier new','helvetica','helvetica neue','segoe ui','calibri','cambria','consolas',
  'menlo','monaco','lucida console','lucida sans','system-ui','-apple-system','blinkmacsystemfont',
  'sans-serif','serif','monospace','cursive','fantasy','ui-sans-serif','ui-serif','ui-monospace',
  'ui-rounded','emoji','math','fangsong','inherit','initial','unset','revert','revert-layer',
  'manrope','kodchasan',
])
export function isLocalOrSystemFont(family?: string | null): boolean {
  return LOCAL_FONT_NAMES.has(extractFontFamilyName(family).toLowerCase())
}

/** Only a committed explicit Google picker selection may add an element-level remote import.
 * Unknown/unmarked legacy font stacks remain declared CSS fallback, not network authorization. */
export function getElementFontImportRule(family?: string | null, source?: string): string {
  if (source !== 'google-selected' || !family || isLocalOrSystemFont(family)) return ''
  return getGoogleFontImportRule(family)
}

/** Builds the Google Fonts CSS2 stylesheet URL for a single font family. */
export function getGoogleFontStylesheetUrl(family: string, previewOnly = false): string {
  const clean = extractFontFamilyName(family)
  if (!clean || isLocalOrSystemFont(clean) || !/^[\p{L}\p{N}][\p{L}\p{N} .-]{0,79}$/u.test(clean)) return ''
  const encoded = encodeURIComponent(clean).replace(/%20/g, '+')
  if (previewOnly) {
    return `https://fonts.googleapis.com/css2?family=${encoded}&display=swap`
  }
  const entry = FONT_MAP.get(clean.toLowerCase())
  if (entry) {
    const weights = entry.weights || '400;500;600;700'
    if (entry.italic && weights.includes(';')) {
      const wList = weights.split(';')
      const tuples = [
        ...wList.map(w => `0,${w}`),
        ...wList.map(w => `1,${w}`),
      ].join(';')
      return `https://fonts.googleapis.com/css2?family=${encoded}:ital,wght@${tuples}&display=swap`
    }
    if (entry.italic) {
      return `https://fonts.googleapis.com/css2?family=${encoded}:ital,wght@0,${weights};1,${weights}&display=swap`
    }
    return `https://fonts.googleapis.com/css2?family=${encoded}:wght@${weights}&display=swap`
  }
  // Unknown / custom typed Google Font name: request flexible common weights cleanly.
  return `https://fonts.googleapis.com/css2?family=${encoded}:ital,wght@0,400;0,600;0,700;1,400&display=swap`
}

/** Builds an `@import url('...')` rule suitable for injecting into site `<style>`. */
export function getGoogleFontImportRule(family: string): string {
  const url = getGoogleFontStylesheetUrl(family, false)
  return url ? `@import url('${url}');` : ''
}

const loadedFonts = new Set<string>()

/** Deduplicated client-side loader for live font previews in the editor UI. */
export function ensureGoogleFontLoaded(family: string, previewOnly = false): void {
  if (OWNER_LOCAL_ONLY || typeof document === 'undefined') return
  const clean = extractFontFamilyName(family)
  if (!clean) return
  const key = `${clean.toLowerCase()}:${previewOnly ? 'p' : 'f'}`
  if (loadedFonts.has(key) || loadedFonts.has(`${clean.toLowerCase()}:f`)) return
  loadedFonts.add(key)

  const url = getGoogleFontStylesheetUrl(clean, previewOnly)
  if (!url) return
  const existing = document.querySelector(`link[data-gfont="${CSS.escape(key)}"]`)
  if (existing) return

  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = url
  link.setAttribute('data-gfont', key)
  document.head.appendChild(link)
}

/** Returns suggested font entries tailored for display/headings vs body/UI text. */
export function getSuggestedGoogleFonts(kind: 'display' | 'body'): GoogleFontEntry[] {
  const list = kind === 'display' ? SUGGESTED_DISPLAY_FONTS : SUGGESTED_BODY_FONTS
  return list
    .map(name => FONT_MAP.get(name.toLowerCase()))
    .filter((entry): entry is GoogleFontEntry => Boolean(entry))
}

/**
 * Normalizes a custom user-typed Google Font query into proper Title Case
 * (e.g., "cormorant garamond" -> "Cormorant Garamond") while keeping known casing.
 */
export function normalizeGoogleFontQuery(input: string): string {
  const trimmed = input.trim().replace(/\s+/g, ' ')
  if (!trimmed) return ''
  const exact = FONT_MAP.get(trimmed.toLowerCase())
  if (exact) return exact.family
  return trimmed
    .split(' ')
    .map(part => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join(' ')
}
