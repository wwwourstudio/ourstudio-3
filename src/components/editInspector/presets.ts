import type {HoverEffectType,ScrollAnimationType,ShaderType} from '../../builderData'

export const SWATCHES = [
  '#ffffff',
  '#f3f3eb',
  '#e6f66a',
  '#dbc5ff',
  '#7dd3fc',
  '#f87171',
  '#fdba74',
  '#151a16',
  '#141414',
  '#09090b',
]

export const PADDING_PRESETS = [
  { label: '0', value: '0px' },
  { label: 'S', value: '12px 16px' },
  { label: 'M', value: '28px 40px' },
  { label: 'L', value: '48px 64px' },
]

export const MARGIN_PRESETS = [
  { label: '0', value: '0px' },
  { label: 'S', value: '12px' },
  { label: 'M', value: '24px' },
  { label: 'L', value: '48px' },
]

export const HEIGHT_PRESETS = [
  { label: 'Auto', value: '' },
  { label: 'S', value: '360px' },
  { label: 'M', value: '520px' },
  { label: 'L', value: '680px' },
  { label: 'Full', value: '100vh' },
]

export const FONT_WEIGHTS = [
  { label: 'Reg', value: '400' },
  { label: 'Med', value: '500' },
  { label: 'Semi', value: '600' },
  { label: 'Bold', value: '800' },
]

export const FILTER_PRESETS = [
  { label: 'None', value: 'none' },
  { label: 'Vivid', value: 'contrast(1.12) saturate(1.25)' },
  { label: 'Mono', value: 'grayscale(1) contrast(1.08)' },
  { label: 'Warm', value: 'sepia(0.28) saturate(1.15)' },
  { label: 'Moody', value: 'brightness(0.84) contrast(1.18)' },
]

export const ASPECT_PRESETS = [
  { label: 'Auto', value: '' },
  { label: '16:9', value: '16 / 9' },
  { label: '4:3', value: '4 / 3' },
  { label: '1:1', value: '1 / 1' },
]

export const SCROLL_OPTIONS: Array<{ label: string; value: ScrollAnimationType }> = [
  { label: 'Off', value: 'none' },
  { label: 'Fade up', value: 'fade-up' },
  { label: 'Fade in', value: 'fade-in' },
  { label: 'Zoom in', value: 'zoom-in' },
  { label: 'Slide', value: 'slide-left' },
  { label: 'Parallax', value: 'parallax' },
  { label: 'Genie scroll', value: 'genie-scroll' },
  { label: 'Scroll video', value: 'scroll-video' },
]

export const HOVER_OPTIONS: Array<{ label: string; value: HoverEffectType }> = [
  { label: 'Off', value: 'none' },
  { label: 'Lift', value: 'lift' },
  { label: 'Scale', value: 'scale' },
  { label: 'Glow', value: 'glow' },
  { label: 'Tilt', value: 'tilt' },
  { label: 'Shimmer', value: 'shimmer' },
]

export const SHADER_OPTIONS: Array<{ label: string; value: ShaderType }> = [
  { label: 'Off', value: 'none' },
  { label: 'Wave', value: 'wave' },
  { label: 'Water', value: 'water' },
  { label: 'Ripple', value: 'ripple' },
  { label: 'Aurora', value: 'aurora' },
]

export const chipClass = (active: boolean) =>
  `shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors duration-150 ${
    active ? 'bg-white text-black' : 'bg-white/[0.04] text-muted/80 hover:bg-white/[0.09] hover:text-white'
  }`
