import {OWNER_LOCAL_ONLY} from './localOnlyMode'
export type FontCategory = 'sans' | 'serif' | 'display' | 'mono' | 'script'

export type GoogleFontEntry = {
  family: string
  category: FontCategory
  weights?: string
  italic?: boolean
}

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
  // Sans-serif (popular, UI, editorial, geometric, neo-grotesque)
  { family: 'Inter', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Manrope', category: 'sans', weights: '400;500;600;700;800' },
  { family: 'Plus Jakarta Sans', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'DM Sans', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Geist', category: 'sans', weights: '400;500;600;700;800' },
  { family: 'Outfit', category: 'sans', weights: '400;500;600;700;800' },
  { family: 'Space Grotesk', category: 'sans', weights: '400;500;600;700' },
  { family: 'Sora', category: 'sans', weights: '400;500;600;700;800' },
  { family: 'Work Sans', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Roboto', category: 'sans', weights: '400;500;700', italic: true },
  { family: 'Open Sans', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Lato', category: 'sans', weights: '400;700;900', italic: true },
  { family: 'Montserrat', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Poppins', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Nunito', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Nunito Sans', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Raleway', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Rubik', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Urbanist', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Figtree', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Instrument Sans', category: 'sans', weights: '400;500;600;700', italic: true },
  { family: 'Bricolage Grotesque', category: 'sans', weights: '400;500;600;700;800' },
  { family: 'Onest', category: 'sans', weights: '400;500;600;700;800' },
  { family: 'Schibsted Grotesk', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Hanken Grotesk', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Epilogue', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Red Hat Display', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Lexend', category: 'sans', weights: '400;500;600;700;800' },
  { family: 'Albert Sans', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Karla', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Mulish', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Quicksand', category: 'sans', weights: '400;500;600;700' },
  { family: 'Josefin Sans', category: 'sans', weights: '400;500;600;700', italic: true },
  { family: 'Barlow', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Archivo', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Cabin', category: 'sans', weights: '400;500;600;700', italic: true },
  { family: 'Jost', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Source Sans 3', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'IBM Plex Sans', category: 'sans', weights: '400;500;600;700', italic: true },
  { family: 'Noto Sans', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'PT Sans', category: 'sans', weights: '400;700', italic: true },
  { family: 'Exo 2', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Titillium Web', category: 'sans', weights: '400;600;700', italic: true },
  { family: 'Hind', category: 'sans', weights: '400;500;600;700' },
  { family: 'Assistant', category: 'sans', weights: '400;500;600;700;800' },
  { family: 'Public Sans', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Overpass', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Be Vietnam Pro', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Readex Pro', category: 'sans', weights: '400;500;600;700' },
  { family: 'Golos Text', category: 'sans', weights: '400;500;600;700;800' },
  { family: 'Atkinson Hyperlegible', category: 'sans', weights: '400;700', italic: true },
  { family: 'Commissioner', category: 'sans', weights: '400;500;600;700;800' },
  { family: 'Varela Round', category: 'sans', weights: '400' },
  { family: 'Comfortaa', category: 'sans', weights: '400;500;600;700' },
  { family: 'Chivo', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Kanit', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Prompt', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Questrial', category: 'sans', weights: '400' },
  { family: 'Sen', category: 'sans', weights: '400;500;600;700;800' },
  { family: 'Mona Sans', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Host Grotesk', category: 'sans', weights: '400;500;600;700;800', italic: true },
  { family: 'Geologica', category: 'sans', weights: '400;500;600;700;800' },
  { family: 'M PLUS Rounded 1c', category: 'sans', weights: '400;500;700;800' },
  { family: 'Fustat', category: 'sans', weights: '400;500;600;700;800' },
  { family: 'Parkinsans', category: 'sans', weights: '400;500;600;700;800' },
  { family: 'Gabarito', category: 'sans', weights: '400;500;600;700;800' },
  { family: 'Wix Madefor Display', category: 'sans', weights: '400;500;600;700;800' },
  { family: 'Spline Sans', category: 'sans', weights: '400;500;600;700' },
  { family: 'Familjen Grotesk', category: 'sans', weights: '400;500;600;700', italic: true },
  { family: 'Darker Grotesque', category: 'sans', weights: '400;500;600;700;800' },

  // Serif (editorial, classic, modern luxury, literary)
  { family: 'Playfair Display', category: 'serif', weights: '400;500;600;700;800', italic: true },
  { family: 'Fraunces', category: 'serif', weights: '400;500;600;700;800', italic: true },
  { family: 'Instrument Serif', category: 'serif', weights: '400', italic: true },
  { family: 'Cormorant Garamond', category: 'serif', weights: '400;500;600;700', italic: true },
  { family: 'DM Serif Display', category: 'serif', weights: '400', italic: true },
  { family: 'Newsreader', category: 'serif', weights: '400;500;600;700', italic: true },
  { family: 'Lora', category: 'serif', weights: '400;500;600;700', italic: true },
  { family: 'Merriweather', category: 'serif', weights: '400;700;900', italic: true },
  { family: 'EB Garamond', category: 'serif', weights: '400;500;600;700;800', italic: true },
  { family: 'Libre Baskerville', category: 'serif', weights: '400;700', italic: true },
  { family: 'Source Serif 4', category: 'serif', weights: '400;500;600;700;800', italic: true },
  { family: 'Crimson Pro', category: 'serif', weights: '400;500;600;700;800', italic: true },
  { family: 'Bodoni Moda', category: 'serif', weights: '400;500;600;700;800', italic: true },
  { family: 'Spectral', category: 'serif', weights: '400;500;600;700;800', italic: true },
  { family: 'Bitter', category: 'serif', weights: '400;500;600;700;800', italic: true },
  { family: 'IBM Plex Serif', category: 'serif', weights: '400;500;600;700', italic: true },
  { family: 'PT Serif', category: 'serif', weights: '400;700', italic: true },
  { family: 'Noto Serif', category: 'serif', weights: '400;500;600;700;800', italic: true },
  { family: 'Vollkorn', category: 'serif', weights: '400;500;600;700;800', italic: true },
  { family: 'Cardo', category: 'serif', weights: '400;700', italic: true },
  { family: 'Alegreya', category: 'serif', weights: '400;500;600;700;800', italic: true },
  { family: 'Zilla Slab', category: 'serif', weights: '400;500;600;700', italic: true },
  { family: 'Arvo', category: 'serif', weights: '400;700', italic: true },
  { family: 'Roboto Slab', category: 'serif', weights: '400;500;600;700;800' },
  { family: 'Cormorant', category: 'serif', weights: '400;500;600;700', italic: true },
  { family: 'Cinzel', category: 'serif', weights: '400;500;600;700;800' },
  { family: 'Prata', category: 'serif', weights: '400' },
  { family: 'Marcellus', category: 'serif', weights: '400' },
  { family: 'Italiana', category: 'serif', weights: '400' },
  { family: 'Rufina', category: 'serif', weights: '400;700' },
  { family: 'Castoro', category: 'serif', weights: '400', italic: true },
  { family: 'Gelasio', category: 'serif', weights: '400;500;600;700', italic: true },
  { family: 'Literata', category: 'serif', weights: '400;500;600;700', italic: true },
  { family: 'Domine', category: 'serif', weights: '400;500;600;700' },
  { family: 'Young Serif', category: 'serif', weights: '400' },
  { family: 'Gloock', category: 'serif', weights: '400' },
  { family: 'Bona Nova', category: 'serif', weights: '400;700', italic: true },
  { family: 'Old Standard TT', category: 'serif', weights: '400;700', italic: true },
  { family: 'Shippori Mincho', category: 'serif', weights: '400;500;600;700;800' },
  { family: 'Baskervville', category: 'serif', weights: '400', italic: true },
  { family: 'Brygada 1918', category: 'serif', weights: '400;500;600;700', italic: true },
  { family: 'Frank Ruhl Libre', category: 'serif', weights: '400;500;700' },
  { family: 'STIX Two Text', category: 'serif', weights: '400;500;600;700', italic: true },
  { family: 'Sorts Mill Goudy', category: 'serif', weights: '400', italic: true },

  // Display (bold headlines, posters, expressive branding)
  { family: 'Syne', category: 'display', weights: '400;500;600;700;800' },
  { family: 'Bebas Neue', category: 'display', weights: '400' },
  { family: 'Anton', category: 'display', weights: '400' },
  { family: 'Oswald', category: 'display', weights: '400;500;600;700' },
  { family: 'Archivo Black', category: 'display', weights: '400' },
  { family: 'Unbounded', category: 'display', weights: '400;500;600;700;800' },
  { family: 'Clash Display', category: 'display', weights: '400;500;600;700' },
  { family: 'Kodchasan', category: 'display', weights: '400;500;600;700', italic: true },
  { family: 'Righteous', category: 'display', weights: '400' },
  { family: 'Abril Fatface', category: 'display', weights: '400' },
  { family: 'Alfa Slab One', category: 'display', weights: '400' },
  { family: 'Fjalla One', category: 'display', weights: '400' },
  { family: 'Staatliches', category: 'display', weights: '400' },
  { family: 'Black Ops One', category: 'display', weights: '400' },
  { family: 'Bungee', category: 'display', weights: '400' },
  { family: 'Titan One', category: 'display', weights: '400' },
  { family: 'Russo One', category: 'display', weights: '400' },
  { family: 'Lilita One', category: 'display', weights: '400' },
  { family: 'Passion One', category: 'display', weights: '400;700' },
  { family: 'Barlow Condensed', category: 'display', weights: '400;500;600;700;800', italic: true },
  { family: 'Big Shoulders Display', category: 'display', weights: '400;500;600;700;800' },
  { family: 'Chakra Petch', category: 'display', weights: '400;500;600;700', italic: true },
  { family: 'Oxanium', category: 'display', weights: '400;500;600;700;800' },
  { family: 'Syncopate', category: 'display', weights: '400;700' },
  { family: 'Michroma', category: 'display', weights: '400' },
  { family: 'Audiowide', category: 'display', weights: '400' },
  { family: 'Orbitron', category: 'display', weights: '400;500;600;700;800' },
  { family: 'Poiret One', category: 'display', weights: '400' },
  { family: 'Yeseva One', category: 'display', weights: '400' },
  { family: 'Shrikhand', category: 'display', weights: '400' },
  { family: 'Climate Crisis', category: 'display', weights: '400' },
  { family: 'Dela Gothic One', category: 'display', weights: '400' },
  { family: 'Bowlby One', category: 'display', weights: '400' },
  { family: 'Changa One', category: 'display', weights: '400', italic: true },
  { family: 'Press Start 2P', category: 'display', weights: '400' },
  { family: 'Silkscreen', category: 'display', weights: '400;700' },

  // Monospace (editorial accents, technical, studio labels)
  { family: 'JetBrains Mono', category: 'mono', weights: '400;500;600;700;800', italic: true },
  { family: 'DM Mono', category: 'mono', weights: '400;500', italic: true },
  { family: 'IBM Plex Mono', category: 'mono', weights: '400;500;600;700', italic: true },
  { family: 'Space Mono', category: 'mono', weights: '400;700', italic: true },
  { family: 'Fira Code', category: 'mono', weights: '400;500;600;700' },
  { family: 'Source Code Pro', category: 'mono', weights: '400;500;600;700;800', italic: true },
  { family: 'Roboto Mono', category: 'mono', weights: '400;500;600;700', italic: true },
  { family: 'Inconsolata', category: 'mono', weights: '400;500;600;700;800' },
  { family: 'Courier Prime', category: 'mono', weights: '400;700', italic: true },
  { family: 'Martian Mono', category: 'mono', weights: '400;500;600;700;800' },
  { family: 'Azeret Mono', category: 'mono', weights: '400;500;600;700;800', italic: true },
  { family: 'Overpass Mono', category: 'mono', weights: '400;500;600;700' },
  { family: 'Geist Mono', category: 'mono', weights: '400;500;600;700' },
  { family: 'Red Hat Mono', category: 'mono', weights: '400;500;600;700', italic: true },
  { family: 'Syne Mono', category: 'mono', weights: '400' },
  { family: 'Ubuntu Mono', category: 'mono', weights: '400;700', italic: true },

  // Handwriting / Script (signatures, expressive notes, editorial flourishes)
  { family: 'Caveat', category: 'script', weights: '400;500;600;700' },
  { family: 'Dancing Script', category: 'script', weights: '400;500;600;700' },
  { family: 'Pacifico', category: 'script', weights: '400' },
  { family: 'Satisfy', category: 'script', weights: '400' },
  { family: 'Great Vibes', category: 'script', weights: '400' },
  { family: 'Allura', category: 'script', weights: '400' },
  { family: 'Sacramento', category: 'script', weights: '400' },
  { family: 'Shadows Into Light', category: 'script', weights: '400' },
  { family: 'Kalam', category: 'script', weights: '400;700' },
  { family: 'Patrick Hand', category: 'script', weights: '400' },
  { family: 'Permanent Marker', category: 'script', weights: '400' },
  { family: 'Indie Flower', category: 'script', weights: '400' },
  { family: 'Kaushan Script', category: 'script', weights: '400' },
  { family: 'Courgette', category: 'script', weights: '400' },
  { family: 'Yellowtail', category: 'script', weights: '400' },
  { family: 'Pinyon Script', category: 'script', weights: '400' },
  { family: 'Alex Brush', category: 'script', weights: '400' },
  { family: 'Homemade Apple', category: 'script', weights: '400' },
  { family: 'Reenie Beanie', category: 'script', weights: '400' },
  { family: 'Amatic SC', category: 'script', weights: '400;700' },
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
