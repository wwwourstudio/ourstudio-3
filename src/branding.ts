import type { Site } from './builderData'
import {automaticPreviewHero,legacyGeneratedHeroPair} from './previewHeroRoles'
import { formatGoogleFontStack, getGoogleFontImportRule } from './googleFonts'

export type BrandFontId =
  | 'manrope'
  | 'plus-jakarta'
  | 'playfair-dm'
  | 'space-dm'
  | 'syne-manrope'
  | 'fraunces-manrope'

export type ButtonShape = 'sharp' | 'rounded' | 'pill'
export type ButtonStyle = 'solid' | 'outline' | 'contrast'
export type RadiusScale = 'sharp' | 'soft' | 'plush'

export type SiteBranding = {
  /** Explicit owner-confirmed text-only mark; prior uploaded marks stay in version history. */
  wordmarkOnly?: boolean
  displayFont?: BrandFontId
  displayFontName?: string
  bodyFontName?: string
  displayScale?: number
  displayItalic?: boolean
  displayWeight?: number
  bodyWeight?: number
  buttonShape?: ButtonShape
  buttonStyle?: ButtonStyle
  radiusScale?: RadiusScale
  paletteId?: string
}

export type BrandFontPreset = {
  id: BrandFontId
  label: string
  pairing: string
  displayFamily: string
  bodyFamily: string
  displayWeight: string
  googleImport: string
}

export type BrandPalettePreset = {
  id: string
  name: string
  summary: string
  bodyBg: string
  bodyText: string
  headerBg: string
  headerText: string
  heroBg: string
  accent: string
}

export const BRAND_FONTS: BrandFontPreset[] = [
  {
    id: 'manrope',
    label: 'Manrope',
    pairing: 'Manrope · Clean geometric',
    displayFamily: "'Manrope', Arial, sans-serif",
    bodyFamily: "'Manrope', Arial, sans-serif",
    displayWeight: '800',
    googleImport: '',
  },
  {
    id: 'plus-jakarta',
    label: 'Plus Jakarta',
    pairing: 'Plus Jakarta Sans · Modern crisp',
    displayFamily: "'Plus Jakarta Sans', Arial, sans-serif",
    bodyFamily: "'Plus Jakarta Sans', Arial, sans-serif",
    displayWeight: '800',
    googleImport:
      "@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');",
  },
  {
    id: 'playfair-dm',
    label: 'Playfair',
    pairing: 'Playfair Display + DM Sans · Editorial',
    displayFamily: "'Playfair Display', Georgia, serif",
    bodyFamily: "'DM Sans', Arial, sans-serif",
    displayWeight: '700',
    googleImport:
      "@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap');",
  },
  {
    id: 'fraunces-manrope',
    label: 'Fraunces',
    pairing: 'Fraunces + Manrope · Warm serif',
    displayFamily: "'Fraunces', Georgia, serif",
    bodyFamily: "'Manrope', Arial, sans-serif",
    displayWeight: '700',
    googleImport:
      "@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&display=swap');",
  },
  {
    id: 'space-dm',
    label: 'Grotesk',
    pairing: 'Space Grotesk + DM Sans · Studio',
    displayFamily: "'Space Grotesk', Arial, sans-serif",
    bodyFamily: "'DM Sans', Arial, sans-serif",
    displayWeight: '700',
    googleImport:
      "@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap');",
  },
  {
    id: 'syne-manrope',
    label: 'Syne',
    pairing: 'Syne + Manrope · Bold display',
    displayFamily: "'Syne', Arial, sans-serif",
    bodyFamily: "'Manrope', Arial, sans-serif",
    displayWeight: '700',
    googleImport:
      "@import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&display=swap');",
  },
]

export const BRAND_PALETTES: BrandPalettePreset[] = [
  {
    id: 'editorial-pine',
    name: 'Editorial Pine',
    summary: 'Cream canvas · Lime',
    bodyBg: '#f3f3eb',
    bodyText: '#1d221c',
    headerBg: '#111512',
    headerText: '#f6f7f2',
    heroBg: '#16201c',
    accent: '#e6f66a',
  },
  {
    id: 'obsidian-lime',
    name: 'Obsidian',
    summary: 'Dark canvas · Citrus',
    bodyBg: '#0f1210',
    bodyText: '#f2f4ef',
    headerBg: '#080a09',
    headerText: '#f6f7f2',
    heroBg: '#151c18',
    accent: '#d9f46e',
  },
  {
    id: 'alpine-slate',
    name: 'Alpine Slate',
    summary: 'Cool canvas · Sky',
    bodyBg: '#f4f6f8',
    bodyText: '#111827',
    headerBg: '#0f172a',
    headerText: '#f8fafc',
    heroBg: '#1e293b',
    accent: '#7dd3fc',
  },
  {
    id: 'warm-stone',
    name: 'Warm Stone',
    summary: 'Travertine · Amber',
    bodyBg: '#f5f1ea',
    bodyText: '#231f1a',
    headerBg: '#1d1915',
    headerText: '#f8f5ef',
    heroBg: '#2a231c',
    accent: '#fdba74',
  },
  {
    id: 'plum-studio',
    name: 'Studio Plum',
    summary: 'Soft mist · Lavender',
    bodyBg: '#f6f4f9',
    bodyText: '#1b1624',
    headerBg: '#15111c',
    headerText: '#f7f5fb',
    heroBg: '#231c30',
    accent: '#dbc5ff',
  },
  {
    id: 'monochrome',
    name: 'Monochrome',
    summary: 'Crisp paper · Ink',
    bodyBg: '#f8f8f6',
    bodyText: '#141414',
    headerBg: '#0b0b0b',
    headerText: '#ffffff',
    heroBg: '#161616',
    accent: '#ffffff',
  },
]

export function getBrandFont(id?: BrandFontId): BrandFontPreset {
  return BRAND_FONTS.find(f => f.id === id) ?? BRAND_FONTS[0]
}

export function getButtonRadiusCss(shape?: ButtonShape): string {
  if (shape === 'sharp') return '2px'
  if (shape === 'pill') return '999px'
  return '8px'
}

export function getCardRadiusCss(scale?: RadiusScale): string {
  if (scale === 'sharp') return '2px'
  if (scale === 'plush') return '20px'
  return '12px'
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '')
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map(ch => ch + ch)
          .join('')
      : clean
  if (!/^[\da-f]{6}$/i.test(full)) return null
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ]
}

function relativeLuminance(rgb: [number, number, number]): number {
  const linear = rgb.map(channel => {
    const s = channel / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}

export function contrastRatio(hexA: string, hexB: string): number {
  const rgbA = parseHexRgb(hexA)
  const rgbB = parseHexRgb(hexB)
  if (!rgbA || !rgbB) return 1
  const lA = relativeLuminance(rgbA)
  const lB = relativeLuminance(rgbB)
  return (Math.max(lA, lB) + 0.05) / (Math.min(lA, lB) + 0.05)
}

export function contrastGrade(ratio: number): 'AAA' | 'AA' | 'Low' {
  if (ratio >= 7) return 'AAA'
  if (ratio >= 4.5) return 'AA'
  return 'Low'
}

export function pickReadableText(bgHex: string): string {
  const whiteRatio = contrastRatio(bgHex, '#f8faf8')
  const darkRatio = contrastRatio(bgHex, '#111512')
  return darkRatio >= whiteRatio ? '#111512' : '#f8faf8'
}

export function applyPaletteToSite(site: Site, palette: BrandPalettePreset): Site {
  const nextStyles = { ...site.styles }
  nextStyles.body = {
    ...(nextStyles.body ?? {}),
    backgroundColor: palette.bodyBg,
    color: palette.bodyText,
  }
  nextStyles.header = {
    ...(nextStyles.header ?? {}),
    backgroundColor: palette.headerBg,
    color: palette.headerText,
  }
  nextStyles.footer = {
    ...(nextStyles.footer ?? {}),
    backgroundColor: palette.headerBg,
    color: palette.headerText,
  }
  // Existing generated sites explicitly set shared body tokens on main/about.
  // Only migrate properties that still equal their prior shared values; retain differing element overrides.
  const previousBody=site.styles.body
  if(previousBody) for(const id of ['main','section-about','section-contact']){
    const style=nextStyles[id]
    if(!style)continue
    const next={...style}
    if(style.backgroundColor!==undefined&&style.backgroundColor===previousBody.backgroundColor)next.backgroundColor=palette.bodyBg
    if(style.color!==undefined&&style.color===previousBody.color)next.color=palette.bodyText
    nextStyles[id]=next
  }
  const localHero=automaticPreviewHero(site)
  if(legacyGeneratedHeroPair(site)){delete nextStyles['hero-kicker'];delete nextStyles['hero-subtitle']}
  nextStyles['section-hero'] = {
    ...(nextStyles['section-hero'] ?? {}),
    backgroundColor: palette.heroBg,
    ...(localHero ? {color:palette.headerText,colorSource:'preview-role' as const}:{}),
    ...(site.sourceKind==='axiom.local-text-site.v1'&&site.styles['section-hero']?.color===previousBody?.color ? {color:palette.headerText}:{}),
  }
  return {
    ...site,
    accent: palette.accent,
    styles: nextStyles,
    branding: {
      ...(site.branding ?? {}),
      paletteId: palette.id,
    },
  }
}

/** Versioned renderer defaults, shared by the Brand Kit inspector and generated CSS.
 * Element-specific inline overrides still take precedence. */
export const BRAND_KIT_RECIPE = 'ourstudio.brand-kit.v1' as const
export const BRAND_LAYOUT = Object.freeze({
  contentMax: '1160px', pageGutter: 'clamp(20px,5vw,64px)', sectionPadding: 'clamp(56px,7vw,92px)',
  headerHeight: '72px', cardGap: '20px', ctaMinHeight: '46px', ctaPadding: '0 22px',
  headerCtaHeight: '40px', headerCtaPadding: '0 16px', bodySize: '15px', bodyLineHeight: '1.6',
  h1Base: 'clamp(38px,6vw,74px)', h2Base: 'clamp(28px,3.6vw,44px)',
})
export const BRAND_WEIGHTS=[100,200,300,400,500,600,700,800,900] as const
export const validBrandWeight=(value:unknown):value is number=>typeof value==='number'&&BRAND_WEIGHTS.some(weight=>value===weight)
export function resolveBrandTokens(site:Site,ctaTextColor:string) {
  const b=site.branding, font=getBrandFont(b?.displayFont)
  const scale=b?.displayScale??1
  const displayFamily=b?.displayFontName?formatGoogleFontStack(b.displayFontName):font.displayFamily
  const bodyFamily=b?.bodyFontName?formatGoogleFontStack(b.bodyFontName):font.bodyFamily
  const btnStyle=b?.buttonStyle??'solid', btnRadius=getButtonRadiusCss(b?.buttonShape), cardRadius=getCardRadiusCss(b?.radiusScale)
  const colors={bodyBg:site.styles.body?.backgroundColor??'#f3f3eb',bodyText:site.styles.body?.color??'#1d221c',headerBg:site.styles.header?.backgroundColor??'#111512',headerText:site.styles.header?.color??'#f6f7f2',heroBg:site.styles['section-hero']?.backgroundColor??'#16201c',heroText:site.styles['section-hero']?.color??'#fff',accent:site.accent}
  const cta=btnStyle==='outline'?{background:'transparent',color:site.accent,border:'1.5px solid '+site.accent}:btnStyle==='contrast'?{background:'#f5f7f0',color:'#111512',border:'1px solid rgba(255,255,255,.2)'}:{background:site.accent,color:ctaTextColor,border:'1px solid transparent'}
  const headerCta=btnStyle==='solid'?{background:site.accent,color:ctaTextColor,border:'1px solid transparent'}:btnStyle==='contrast'?{background:colors.headerText,color:colors.headerBg,border:'1px solid transparent'}:{background:'transparent',color:'inherit',border:'1px solid color-mix(in srgb,currentColor 38%,transparent)'}
  const displayWeight=validBrandWeight(b?.displayWeight)?String(b.displayWeight):font.displayWeight
  const bodyWeight=validBrandWeight(b?.bodyWeight)?String(b.bodyWeight):'400'
  return {font,displayFamily,bodyFamily,displayWeight,bodyWeight,scale,displayItalic:!!b?.displayItalic,btnStyle,btnRadius,cardRadius,colors,cta,headerCta,layout:BRAND_LAYOUT}
}
export function getBrandingPreviewCss(site: Site, ctaTextColor: string): string {
  const b = site.branding
  const {font,displayFamily,bodyFamily,displayWeight,bodyWeight,btnRadius,cardRadius,cta,headerCta}=resolveBrandTokens(site,ctaTextColor)
  const imports = new Set<string>()
  if (b?.displayFontName) {
    const imp = getGoogleFontImportRule(b.displayFontName)
    if (imp) imports.add(imp)
  } else if (font.googleImport) {
    imports.add(font.googleImport)
  }
  if (b?.bodyFontName) {
    const imp = getGoogleFontImportRule(b.bodyFontName)
    if (imp) imports.add(imp)
  }
  const scale = b?.displayScale && b.displayScale !== 1 ? b.displayScale : null
  const displayStyleRule = b?.displayItalic ? 'font-style:italic;' : ''
  const h1ScaleRule = scale
    ? `h1{font-size:clamp(${Math.round(38 * scale)}px,${(6 * scale).toFixed(2)}vw,${Math.round(74 * scale)}px)}`
    : ''
  const h2ScaleRule = scale
    ? `h2{font-size:clamp(${Math.round(28 * scale)}px,${(3.6 * scale).toFixed(2)}vw,${Math.round(44 * scale)}px)}`
    : ''

  const ctaOverride = `background:${cta.background};color:${cta.color};border:${cta.border}`
  const headerCtaOverride = `background:${headerCta.background};color:${headerCta.color};border:${headerCta.border}`
  const contextHeader = Boolean(site.styles.body?.contrastMode || site.styles.header?.contrastMode || site.styles['header-cta']?.contrastMode)
  const headerCtaHover = b?.buttonStyle==='outline' ? '' : `.header-cta:hover{background:${headerCta.background};border:${headerCta.border};${contextHeader?'box-shadow:inset 0 0 0 1px currentColor':'filter:brightness(.93)'}}`
  return `
  ${Array.from(imports).join('\n  ')}
  :root{
    --brand-display-font:${displayFamily};
    --brand-body-font:${bodyFamily};
    --brand-display-weight:${displayWeight};
    --brand-display-scale:${typeof b?.displayScale==='number'&&Number.isFinite(b.displayScale)&&b.displayScale>=.65&&b.displayScale<=1.75?b.displayScale:1};
    --brand-body-weight:${bodyWeight};
    --brand-btn-radius:${btnRadius};
    --brand-card-radius:${cardRadius};
  }
  body{font-family:var(--brand-body-font)${validBrandWeight(b?.bodyWeight)?';font-weight:var(--brand-body-weight)':''}}
  h1,h2,h3,.plan-price span{font-family:var(--brand-display-font)}
  h1,h2{font-weight:var(--brand-display-weight);${displayStyleRule}}
  ${h1ScaleRule}
  ${h2ScaleRule}
  .cta,.header-cta,.plan-cta,.mod-btn,.mod-btn-primary,.mod-btn-ghost{border-radius:var(--brand-btn-radius)}
  .cta{${ctaOverride}}
  .header-cta{${headerCtaOverride}}
  ${headerCtaHover}
  .cards details,.plan-card,.quote-card,.mod-card,.mod-detail{border-radius:var(--brand-card-radius)}
  `
}
