import type {BrandingTabId} from './types'
import type {LogoSvgStyle} from '../../logoStudio'

export const TABS: Array<{ id: BrandingTabId; label: string }> = [
  { id: 'parameters', label: 'DNA' },
  { id: 'identity', label: 'Site' },
  { id: 'logo', label: 'Logo' },
  { id: 'colors', label: 'Colors' },
  { id: 'fonts', label: 'Fonts' },
  { id: 'buttons', label: 'Buttons' },
  { id: 'layout', label: 'Style' },
]

export const SVG_STYLES: Array<{ id: LogoSvgStyle; label: string }> = [
  { id: 'geometric', label: 'Geometric' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'emblem', label: 'Emblem' },
  { id: 'line', label: 'Line' },
]
