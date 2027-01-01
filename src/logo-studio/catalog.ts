export type LogoFontId = 'manrope' | 'kodchasan' | 'syne' | 'playfair' | 'space' | 'mono'

export type LogoFontOption = {
  id: LogoFontId
  label: string
  family: string
  weight: string
  letterSpacing: string
  googleParam: string
}

export const LOGO_FONTS: LogoFontOption[] = [
  { id: 'manrope', label: 'Manrope', family: "'Manrope', sans-serif", weight: '800', letterSpacing: '0.13em', googleParam: 'Manrope:wght@700;800' },
  { id: 'kodchasan', label: 'Kodchasan', family: "'Kodchasan', sans-serif", weight: '700', letterSpacing: '0.04em', googleParam: 'Kodchasan:wght@600;700' },
  { id: 'syne', label: 'Syne', family: "'Syne', sans-serif", weight: '700', letterSpacing: '0.06em', googleParam: 'Syne:wght@700;800' },
  { id: 'playfair', label: 'Playfair', family: "'Playfair Display', serif", weight: '700', letterSpacing: '0.04em', googleParam: 'Playfair+Display:wght@600;700' },
  { id: 'space', label: 'Space', family: "'Space Grotesk', sans-serif", weight: '700', letterSpacing: '0.08em', googleParam: 'Space+Grotesk:wght@600;700' },
  { id: 'mono', label: 'DM Mono', family: "'DM Mono', monospace", weight: '500', letterSpacing: '0.1em', googleParam: 'DM+Mono:wght@500' },
]

export const LOGO_COLORS = [
  '#e6f66a',
  '#ffffff',
  '#dbc5ff',
  '#7dd3fc',
  '#86efac',
  '#fdba74',
  '#f87171',
  '#fde047',
]

export type LogoMarkId =
  | 'alpine'
  | 'compass'
  | 'hex'
  | 'horizon'
  | 'northstar'
  | 'monogram'
  | 'ridge'
  | 'circle'
  | 'pine'
  | 'frame'
  | 'orbit'
  | 'chevron'

export type LogoLayout = 'inline' | 'badge' | 'minimal' | 'underline'

export type LogoSvgStyle = 'geometric' | 'minimal' | 'emblem' | 'line'

export type LogoSvgColorRole = 'accent' | 'text' | 'bg' | 'none'

export type LogoSvgShape = {
  tag: 'path' | 'circle' | 'rect' | 'line' | 'polyline' | 'polygon' | 'ellipse'
  d?: string
  cx?: number
  cy?: number
  r?: number
  rx?: number
  ry?: number
  x?: number
  y?: number
  width?: number
  height?: number
  x1?: number
  y1?: number
  x2?: number
  y2?: number
  points?: string
  transform?: string
  fillRole: LogoSvgColorRole
  strokeRole: LogoSvgColorRole
  strokeWidth?: number
  strokeLinecap?: 'round' | 'butt' | 'square'
  strokeLinejoin?: 'round' | 'miter' | 'bevel'
  opacity?: number
}

export type LogoSvgConcept = {
  name: string
  subtitle: string
  layout: LogoLayout
  shapes: LogoSvgShape[]
}

export type CustomLogoSpec = {
  kind: 'custom'
  text: string
  font: LogoFontId
  accent: string
  textColor: string
  mark: LogoMarkId
  layout: LogoLayout
  name: string
  subtitle: string
  aiShapes?: LogoSvgShape[]
  aiStyle?: LogoSvgStyle
  shapeSource?: 'local-geometry'
}

export type UploadedLogoSpec = {
  kind: 'upload'
  src: string
  fileName: string
  text?: string
}

export type SiteLogo = CustomLogoSpec | UploadedLogoSpec

export type LogoPairRequest = {
  text: string
  font: LogoFontId
  accent: string
  textColor: string
}

type LogoConceptTemplate = {
  mark: LogoMarkId
  layout: LogoLayout
  name: string
  subtitle: string
}

export const LOGO_CONCEPTS: LogoConceptTemplate[] = [
  { mark: 'alpine', layout: 'inline', name: 'Alpine Crest', subtitle: 'Geometric twin-peak line mark' },
  { mark: 'compass', layout: 'inline', name: 'True North', subtitle: 'Balanced cardinal compass rose' },
  { mark: 'hex', layout: 'badge', name: 'Summit Hex', subtitle: 'Framed hexagon expedition badge' },
  { mark: 'horizon', layout: 'underline', name: 'Horizon Line', subtitle: 'Minimal wave & rising arc' },
  { mark: 'northstar', layout: 'inline', name: 'North Star', subtitle: 'Sharp four-point beacon mark' },
  { mark: 'monogram', layout: 'badge', name: 'Initial Tile', subtitle: 'Solid emblem with cutout letter' },
  { mark: 'ridge', layout: 'minimal', name: 'Contour Ridge', subtitle: 'Layered topographic elevation lines' },
  { mark: 'circle', layout: 'inline', name: 'Solar Ring', subtitle: 'Split eclipse ring & horizon' },
  { mark: 'pine', layout: 'badge', name: 'Timberline', subtitle: 'Crisp twin-pine badge lockup' },
  { mark: 'frame', layout: 'underline', name: 'Wayfinder Box', subtitle: 'Editorial framed aperture mark' },
  { mark: 'orbit', layout: 'inline', name: 'Meridian', subtitle: 'Tilted latitude orbit mark' },
  { mark: 'chevron', layout: 'minimal', name: 'Trailhead', subtitle: 'Upward stacked path chevrons' },
]

export const TOTAL_LOGO_PAIRS = Math.ceil(LOGO_CONCEPTS.length / 2)

export function getLogoFont(fontId: LogoFontId): LogoFontOption {
  return LOGO_FONTS.find(f => f.id === fontId) ?? LOGO_FONTS[0]
}

export function getLogoPair(req: LogoPairRequest, batchIndex: number): [CustomLogoSpec, CustomLogoSpec] {
  const safeBatch = ((batchIndex % TOTAL_LOGO_PAIRS) + TOTAL_LOGO_PAIRS) % TOTAL_LOGO_PAIRS
  const first = LOGO_CONCEPTS[safeBatch * 2]
  const second = LOGO_CONCEPTS[safeBatch * 2 + 1] ?? LOGO_CONCEPTS[0]
  const cleanText = req.text.trim() || 'NORTHLINE'

  const build = (tpl: LogoConceptTemplate): CustomLogoSpec => ({
    kind: 'custom',
    text: cleanText,
    font: req.font,
    accent: req.accent,
    textColor: req.textColor,
    mark: tpl.mark,
    layout: tpl.layout,
    name: tpl.name,
    subtitle: tpl.subtitle,
  })

  return [build(first), build(second)]
}
