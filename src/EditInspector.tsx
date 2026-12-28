import { useEffect, useRef, useState } from 'react'
import {
  getReadableTextColor,
  type ElementAnimation,
  type ElementStyle,
  type HoverEffectType,
  type ScrollAnimationType,
  type SectionId,
  type SelectedElement,
  type ShaderSpeed,
  type ShaderTrigger,
  type ShaderType,
  type Site,
} from './builderData'

const SWATCHES = [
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

const PADDING_PRESETS = [
  { label: '0', value: '0px' },
  { label: 'S', value: '12px 16px' },
  { label: 'M', value: '28px 5%' },
  { label: 'L', value: '48px 6%' },
]

const FONT_WEIGHTS = [
  { label: 'Reg', value: '400' },
  { label: 'Med', value: '500' },
  { label: 'Semi', value: '600' },
  { label: 'Bold', value: '800' },
]

const FILTER_PRESETS = [
  { label: 'None', value: 'none' },
  { label: 'Vivid', value: 'contrast(1.12) saturate(1.25)' },
  { label: 'Mono', value: 'grayscale(1) contrast(1.08)' },
  { label: 'Warm', value: 'sepia(0.28) saturate(1.15)' },
  { label: 'Moody', value: 'brightness(0.84) contrast(1.18)' },
]

const ASPECT_PRESETS = [
  { label: 'Auto', value: '' },
  { label: '16:9', value: '16 / 9' },
  { label: '4:3', value: '4 / 3' },
  { label: '1:1', value: '1 / 1' },
]

const SCROLL_OPTIONS: Array<{ label: string; value: ScrollAnimationType }> = [
  { label: 'Off', value: 'none' },
  { label: 'Fade up', value: 'fade-up' },
  { label: 'Fade in', value: 'fade-in' },
  { label: 'Zoom in', value: 'zoom-in' },
  { label: 'Slide', value: 'slide-left' },
  { label: 'Parallax', value: 'parallax' },
]

const HOVER_OPTIONS: Array<{ label: string; value: HoverEffectType }> = [
  { label: 'Off', value: 'none' },
  { label: 'Lift', value: 'lift' },
  { label: 'Scale', value: 'scale' },
  { label: 'Glow', value: 'glow' },
  { label: 'Tilt', value: 'tilt' },
  { label: 'Shimmer', value: 'shimmer' },
]

const SHADER_OPTIONS: Array<{ label: string; value: ShaderType }> = [
  { label: 'Off', value: 'none' },
  { label: 'Wave', value: 'wave' },
  { label: 'Water', value: 'water' },
  { label: 'Ripple', value: 'ripple' },
  { label: 'Aurora', value: 'aurora' },
]

function toHexColor(value: string, fallback: string): string {
  if (/^#[\da-f]{6}$/i.test(value)) return value
  const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  if (!match) return fallback
  const hex = (n: string) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0')
  return `#${hex(match[1])}${hex(match[2])}${hex(match[3])}`
}

function parseNum(value: string | undefined, fallback: number): number {
  if (!value) return fallback
  const match = value.match(/-?\d+(?:\.\d+)?/)
  return match ? Number(match[0]) : fallback
}

type EditInspectorProps = {
  selected: SelectedElement
  site: Site
  imageUrls: string[]
  parentLabel: string | null
  hasOverrides: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  onSelectParent: () => void
  onMove: (delta: -1 | 1) => void
  onClearSelection: () => void
  onResetElement: () => void
  onPreviewStyle: (id: string, patch: Partial<ElementStyle>) => void
  onCommitStyle: (id: string, patch: Partial<ElementStyle>, label: string) => void
  onPreviewAnimation: (id: string, anim: ElementAnimation) => void
  onReplayAnimation: (id: string) => void
  onPreviewText: (id: string, text: string) => void
  onCommitText: (id: string, text: string) => void
  onMediaFile: (id: string, file: File) => void
  onMediaUrl: (id: string, url: string) => void
  onToggleAbout: () => void
  onAddCard?: () => void
  onDuplicateCard?: (tripId: string) => void
  onDeleteCard?: (tripId: string) => void
}

type Tab = 'style' | 'layout' | 'content' | 'motion'

const chipClass = (active: boolean) =>
  `shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors duration-150 ${
    active ? 'bg-white text-black' : 'bg-white/[0.04] text-muted/80 hover:bg-white/[0.09] hover:text-white'
  }`

export function EditInspector({
  selected,
  site,
  imageUrls,
  parentLabel,
  hasOverrides,
  canMoveUp,
  canMoveDown,
  onSelectParent,
  onMove,
  onClearSelection,
  onResetElement,
  onPreviewStyle,
  onCommitStyle,
  onPreviewAnimation,
  onReplayAnimation,
  onPreviewText,
  onCommitText,
  onMediaFile,
  onMediaUrl,
  onToggleAbout,
  onAddCard,
  onDuplicateCard,
  onDeleteCard,
}: EditInspectorProps) {
  const isMedia = selected.kind === 'media'
  const isContainer = selected.kind === 'container'
  const isButton = selected.id.includes('cta') || selected.tag === 'button'
  const isPlainText = selected.kind === 'text' && !isButton
  const isSection = selected.id.startsWith('section-')
  const showContentTab = isPlainText || isButton || isMedia || selected.id === 'section-hero'

  const [tab, setTab] = useState<Tab>(showContentTab ? 'content' : 'layout')
  const [draftText, setDraftText] = useState(selected.text)
  const [urlDraft, setUrlDraft] = useState('')
  const styleState = site.styles[selected.id] ?? {}
  const animState: ElementAnimation = styleState.animation ?? {}
  const mediaTargetId = selected.id === 'section-hero' ? 'hero-img' : selected.id
  const fileRef = useRef<HTMLInputElement>(null)
  const colorTimerRef = useRef<number | null>(null)
  const bgTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (colorTimerRef.current) window.clearTimeout(colorTimerRef.current)
      if (bgTimerRef.current) window.clearTimeout(bgTimerRef.current)
    }
  }, [])

  const [draftColor, setDraftColor] = useState(toHexColor(styleState.color || selected.color, '#ffffff'))
  const [draftBg, setDraftBg] = useState(toHexColor(styleState.backgroundColor || selected.backgroundColor, '#151a16'))
  const [draftRadius, setDraftRadius] = useState(Math.round(parseNum(styleState.borderRadius, isContainer ? 8 : 6)))
  const [draftSize, setDraftSize] = useState(Math.round(parseNum(styleState.fontSize, selected.tag === 'h1' ? 56 : selected.tag === 'h2' ? 32 : 14)))
  const [draftTracking, setDraftTracking] = useState(parseNum(styleState.letterSpacing, 0))
  const [draftLineHeight, setDraftLineHeight] = useState(parseNum(styleState.lineHeight, selected.tag === 'h1' ? 1.0 : 1.5))
  const [draftOpacity, setDraftOpacity] = useState(Math.round(parseNum(styleState.opacity, 1) * 100))
  const [draftShaderIntensity, setDraftShaderIntensity] = useState(Math.round((animState.shaderIntensity ?? 0.65) * 100))

  useEffect(() => {
    const cs = site.styles[selected.id] ?? {}
    const ca = cs.animation ?? {}
    setDraftText(selected.text)
    setUrlDraft('')
    setDraftColor(toHexColor(cs.color || selected.color, '#ffffff'))
    setDraftBg(toHexColor(cs.backgroundColor || selected.backgroundColor, '#151a16'))
    setDraftRadius(Math.round(parseNum(cs.borderRadius, selected.kind === 'container' ? 8 : 6)))
    setDraftSize(Math.round(parseNum(cs.fontSize, selected.tag === 'h1' ? 56 : selected.tag === 'h2' ? 32 : 14)))
    setDraftTracking(parseNum(cs.letterSpacing, 0))
    setDraftLineHeight(parseNum(cs.lineHeight, selected.tag === 'h1' ? 1.0 : 1.5))
    setDraftOpacity(Math.round(parseNum(cs.opacity, 1) * 100))
    setDraftShaderIntensity(Math.round((ca.shaderIntensity ?? 0.65) * 100))
    const nextHasContent = selected.kind === 'text' || selected.kind === 'media' || selected.id === 'section-hero'
    setTab(nextHasContent ? 'content' : 'layout')
  }, [selected.id, selected.kind])

  const selectedGridCols = selected.id === 'journeys-grid' ? styleState.gridColumns || '3' : null
  const hasAbout = site.sections.includes('about' as SectionId) && site.about
  const availableTabs: Tab[] = ['motion', 'style', 'layout', ...(showContentTab ? (['content'] as Tab[]) : [])]

  function updateAnim(patch: Partial<ElementAnimation>, replay = false) {
    const nextAnim: ElementAnimation = { ...animState, ...patch }
    onPreviewAnimation(selected.id, nextAnim)
    onCommitStyle(selected.id, { animation: nextAnim }, selected.label)
    if (replay) {
      window.setTimeout(() => onReplayAnimation(selected.id), 40)
    }
  }

  const hasMotion =
    (animState.scroll && animState.scroll !== 'none') ||
    (animState.hover && animState.hover !== 'none') ||
    (animState.shader && animState.shader !== 'none')

  const typeBadge = isMedia ? 'media' : isButton ? 'button' : selected.id === 'body' ? 'page' : isContainer ? 'section' : 'text'

  return (
    <div className="mb-2.5 overflow-hidden rounded-2xl bg-white/[0.04]">
      {/* Header row */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 rounded-md bg-white/[0.1] px-1.5 py-0.5 font-mono text-[10px] font-medium text-white/90">
            &lt;{selected.tag}&gt;
          </span>
          <span className="truncate text-[12px] font-medium text-white">{selected.label}</span>
          <span className="hidden shrink-0 text-[10px] text-muted/55 sm:inline">· {typeBadge}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {parentLabel && (
            <button
              type="button"
              onClick={onSelectParent}
              title={`Select parent (${parentLabel})`}
              aria-label={`Select parent ${parentLabel}`}
              className="inline-flex size-7 items-center justify-center rounded-lg text-muted/80 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white"
            >
              <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 19V5m-6 6 6-6 6 6" />
              </svg>
            </button>
          )}
          {(canMoveUp || canMoveDown) && (
            <>
              <button
                type="button"
                disabled={!canMoveUp}
                onClick={() => onMove(-1)}
                title="Move earlier"
                aria-label={`Move ${selected.label} earlier`}
                className="inline-flex size-7 items-center justify-center rounded-lg text-muted/80 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-muted/80"
              >
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m7 14 5-5 5 5" />
                </svg>
              </button>
              <button
                type="button"
                disabled={!canMoveDown}
                onClick={() => onMove(1)}
                title="Move later"
                aria-label={`Move ${selected.label} later`}
                className="inline-flex size-7 items-center justify-center rounded-lg text-muted/80 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-muted/80"
              >
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m7 10 5 5 5-5" />
                </svg>
              </button>
            </>
          )}
          {hasOverrides && (
            <button
              type="button"
              onClick={onResetElement}
              title="Reset element overrides"
              aria-label={`Reset ${selected.label}`}
              className="inline-flex size-7 items-center justify-center rounded-lg text-muted/80 transition-colors duration-150 hover:bg-white/[0.08] hover:text-amber-300"
            >
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5" />
              </svg>
            </button>
          )}
          <button
            type="button"
            onClick={onClearSelection}
            aria-label="Clear selected element"
            title="Edit entire page instead (Esc)"
            className="inline-flex size-7 items-center justify-center rounded-lg text-muted/80 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white"
          >
            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-1.5">
        <div role="tablist" aria-label="Element inspector" className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
          {availableTabs.map(item => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={tab === item}
              onClick={() => setTab(item)}
              className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors duration-150 ${tab === item ? 'bg-white/[0.12] text-white' : 'text-muted/75 hover:text-white'}`}
            >
              {item}
            </button>
          ))}
        </div>
        {tab === 'motion' && hasMotion && (
          <button
            type="button"
            onClick={() => onReplayAnimation(selected.id)}
            className="shrink-0 whitespace-nowrap rounded-md bg-white/[0.07] px-2 py-1 text-[10px] font-medium text-white transition-colors duration-150 hover:bg-white/[0.14]"
          >
            Replay
          </button>
        )}
      </div>

      {/* Tab Body */}
      <div className="space-y-3 p-3 text-[11px]">
        {/* STYLE TAB — dynamic per element type */}
        {tab === 'style' && isPlainText && (
          <>
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-white/[0.04] px-2.5 py-2 transition-colors duration-150 hover:bg-white/[0.07]">
              <input
                type="color"
                aria-label="Text color"
                value={draftColor}
                onChange={e => {
                  const value = e.target.value
                  setDraftColor(value)
                  onPreviewStyle(selected.id, { color: value })
                  if (colorTimerRef.current) window.clearTimeout(colorTimerRef.current)
                  colorTimerRef.current = window.setTimeout(() => {
                    onCommitStyle(selected.id, { color: value }, selected.label)
                  }, 350)
                }}
                className="size-4 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[10px] text-muted/75">Text color</div>
                <div className="truncate font-mono text-[11px] tabular-nums text-ink">{draftColor}</div>
              </div>
            </label>
            <div className="flex items-center gap-1.5">
              {SWATCHES.map(hex => (
                <button
                  key={hex}
                  type="button"
                  title={`Apply ${hex} to text`}
                  aria-label={`Set text color to ${hex}`}
                  onClick={() => {
                    setDraftColor(hex)
                    onCommitStyle(selected.id, { color: hex }, selected.label)
                  }}
                  style={{ backgroundColor: hex }}
                  className="h-5 flex-1 rounded-md ring-1 ring-white/10 transition-transform duration-150 hover:scale-110 hover:ring-white/60"
                />
              ))}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted/80">Weight</span>
              <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
                {FONT_WEIGHTS.map(w => (
                  <button
                    key={w.value}
                    type="button"
                    aria-pressed={styleState.fontWeight === w.value}
                    onClick={() => onCommitStyle(selected.id, { fontWeight: w.value }, selected.label)}
                    className={chipClass(styleState.fontWeight === w.value)}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-[11px] text-muted/80">Tracking</span>
              <input
                type="range"
                min={-0.08}
                max={0.28}
                step={0.01}
                value={draftTracking}
                onInput={e => {
                  const val = Number((e.target as HTMLInputElement).value)
                  setDraftTracking(val)
                  onPreviewStyle(selected.id, { letterSpacing: `${val}em` })
                }}
                onMouseUp={() => onCommitStyle(selected.id, { letterSpacing: `${draftTracking}em` }, selected.label)}
                onTouchEnd={() => onCommitStyle(selected.id, { letterSpacing: `${draftTracking}em` }, selected.label)}
                onKeyUp={() => onCommitStyle(selected.id, { letterSpacing: `${draftTracking}em` }, selected.label)}
                className="h-1 flex-1 cursor-pointer accent-white"
              />
              <span className="w-11 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">{draftTracking.toFixed(2)}em</span>
            </label>
          </>
        )}

        {tab === 'style' && (isContainer || isButton) && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-white/[0.04] px-2.5 py-2 transition-colors duration-150 hover:bg-white/[0.07]">
                <input
                  type="color"
                  aria-label="Text color"
                  value={draftColor}
                  onChange={e => {
                    const value = e.target.value
                    setDraftColor(value)
                    onPreviewStyle(selected.id, { color: value })
                    if (colorTimerRef.current) window.clearTimeout(colorTimerRef.current)
                    colorTimerRef.current = window.setTimeout(() => {
                      onCommitStyle(selected.id, { color: value }, selected.label)
                    }, 350)
                  }}
                  className="size-4 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] text-muted/75">Text</div>
                  <div className="truncate font-mono text-[11px] tabular-nums text-ink">{draftColor}</div>
                </div>
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-white/[0.04] px-2.5 py-2 transition-colors duration-150 hover:bg-white/[0.07]">
                <input
                  type="color"
                  aria-label="Fill color"
                  value={draftBg}
                  onChange={e => {
                    const value = e.target.value
                    const autoColor = getReadableTextColor(value)
                    setDraftBg(value)
                    setDraftColor(autoColor)
                    onPreviewStyle(selected.id, { backgroundColor: value, color: autoColor })
                    if (bgTimerRef.current) window.clearTimeout(bgTimerRef.current)
                    bgTimerRef.current = window.setTimeout(() => {
                      onCommitStyle(selected.id, { backgroundColor: value, color: autoColor }, selected.label)
                    }, 350)
                  }}
                  className="size-4 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] text-muted/75">Fill</div>
                  <div className="truncate font-mono text-[11px] tabular-nums text-ink">{draftBg}</div>
                </div>
              </label>
            </div>
            <div className="flex items-center gap-1.5">
              {SWATCHES.map(hex => (
                <button
                  key={hex}
                  type="button"
                  title={`Apply ${hex} fill (auto contrast)`}
                  aria-label={`Set fill to ${hex}`}
                  onClick={() => {
                    const autoColor = getReadableTextColor(hex)
                    setDraftBg(hex)
                    setDraftColor(autoColor)
                    onCommitStyle(selected.id, { backgroundColor: hex, color: autoColor }, selected.label)
                  }}
                  style={{ backgroundColor: hex }}
                  className="h-5 flex-1 rounded-md ring-1 ring-white/10 transition-transform duration-150 hover:scale-110 hover:ring-white/60"
                />
              ))}
            </div>
            <label className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-[11px] text-muted/80">Radius</span>
              <input
                type="range"
                min={0}
                max={isButton ? 48 : 36}
                value={draftRadius}
                onInput={e => {
                  const val = Number((e.target as HTMLInputElement).value)
                  setDraftRadius(val)
                  onPreviewStyle(selected.id, { borderRadius: `${val}px` })
                }}
                onMouseUp={() => onCommitStyle(selected.id, { borderRadius: `${draftRadius}px` }, selected.label)}
                onTouchEnd={() => onCommitStyle(selected.id, { borderRadius: `${draftRadius}px` }, selected.label)}
                onKeyUp={() => onCommitStyle(selected.id, { borderRadius: `${draftRadius}px` }, selected.label)}
                className="h-1 flex-1 cursor-pointer accent-white"
              />
              <span className="w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">{draftRadius}px</span>
            </label>
          </>
        )}

        {tab === 'style' && isMedia && (
          <>
            <div className="space-y-1.5">
              <div className="text-[11px] text-muted/80">Filter</div>
              <div className="flex flex-wrap gap-1">
                {FILTER_PRESETS.map(preset => (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={(styleState.filter || 'none') === preset.value}
                    onClick={() => onCommitStyle(selected.id, { filter: preset.value }, selected.label)}
                    className={chipClass((styleState.filter || 'none') === preset.value)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-[11px] text-muted/80">Radius</span>
              <input
                type="range"
                min={0}
                max={36}
                value={draftRadius}
                onInput={e => {
                  const val = Number((e.target as HTMLInputElement).value)
                  setDraftRadius(val)
                  onPreviewStyle(selected.id, { borderRadius: `${val}px` })
                }}
                onMouseUp={() => onCommitStyle(selected.id, { borderRadius: `${draftRadius}px` }, selected.label)}
                onTouchEnd={() => onCommitStyle(selected.id, { borderRadius: `${draftRadius}px` }, selected.label)}
                onKeyUp={() => onCommitStyle(selected.id, { borderRadius: `${draftRadius}px` }, selected.label)}
                className="h-1 flex-1 cursor-pointer accent-white"
              />
              <span className="w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">{draftRadius}px</span>
            </label>
            <label className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-[11px] text-muted/80">Opacity</span>
              <input
                type="range"
                min={15}
                max={100}
                value={draftOpacity}
                onInput={e => {
                  const val = Number((e.target as HTMLInputElement).value)
                  setDraftOpacity(val)
                  onPreviewStyle(selected.id, { opacity: String(val / 100) })
                }}
                onMouseUp={() => onCommitStyle(selected.id, { opacity: String(draftOpacity / 100) }, selected.label)}
                onTouchEnd={() => onCommitStyle(selected.id, { opacity: String(draftOpacity / 100) }, selected.label)}
                onKeyUp={() => onCommitStyle(selected.id, { opacity: String(draftOpacity / 100) }, selected.label)}
                className="h-1 flex-1 cursor-pointer accent-white"
              />
              <span className="w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">{draftOpacity}%</span>
            </label>
          </>
        )}

        {/* LAYOUT TAB — dynamic per element type */}
        {tab === 'layout' && isMedia && (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted/80">Ratio</span>
              <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
                {ASPECT_PRESETS.map(p => (
                  <button
                    key={p.label}
                    type="button"
                    aria-pressed={(styleState.aspectRatio || '') === p.value}
                    onClick={() => onCommitStyle(selected.id, { aspectRatio: p.value || undefined }, selected.label)}
                    className={chipClass((styleState.aspectRatio || '') === p.value)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted/80">Fit</span>
              <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
                {(['cover', 'contain'] as const).map(fit => (
                  <button
                    key={fit}
                    type="button"
                    aria-pressed={(styleState.objectFit || 'cover') === fit}
                    onClick={() => onCommitStyle(selected.id, { objectFit: fit }, selected.label)}
                    className={`capitalize ${chipClass((styleState.objectFit || 'cover') === fit)}`}
                  >
                    {fit}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'layout' && isPlainText && (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted/80">Align</span>
              <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5" role="group" aria-label="Text alignment">
                {(['left', 'center', 'right'] as const).map(align => (
                  <button
                    key={align}
                    type="button"
                    aria-pressed={styleState.textAlign === align}
                    onClick={() => onCommitStyle(selected.id, { textAlign: align }, selected.label)}
                    className={`capitalize ${chipClass(styleState.textAlign === align)}`}
                  >
                    {align}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-[11px] text-muted/80">Size</span>
              <input
                type="range"
                min={10}
                max={96}
                value={draftSize}
                onInput={e => {
                  const val = Number((e.target as HTMLInputElement).value)
                  setDraftSize(val)
                  onPreviewStyle(selected.id, { fontSize: `${val}px` })
                }}
                onMouseUp={() => onCommitStyle(selected.id, { fontSize: `${draftSize}px` }, selected.label)}
                onTouchEnd={() => onCommitStyle(selected.id, { fontSize: `${draftSize}px` }, selected.label)}
                onKeyUp={() => onCommitStyle(selected.id, { fontSize: `${draftSize}px` }, selected.label)}
                className="h-1 flex-1 cursor-pointer accent-white"
              />
              <span className="w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">{draftSize}px</span>
            </label>
            <label className="flex items-center gap-3">
              <span className="w-12 shrink-0 text-[11px] text-muted/80">Leading</span>
              <input
                type="range"
                min={0.85}
                max={2.1}
                step={0.05}
                value={draftLineHeight}
                onInput={e => {
                  const val = Number((e.target as HTMLInputElement).value)
                  setDraftLineHeight(val)
                  onPreviewStyle(selected.id, { lineHeight: String(val) })
                }}
                onMouseUp={() => onCommitStyle(selected.id, { lineHeight: String(draftLineHeight) }, selected.label)}
                onTouchEnd={() => onCommitStyle(selected.id, { lineHeight: String(draftLineHeight) }, selected.label)}
                onKeyUp={() => onCommitStyle(selected.id, { lineHeight: String(draftLineHeight) }, selected.label)}
                className="h-1 flex-1 cursor-pointer accent-white"
              />
              <span className="w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">{draftLineHeight.toFixed(2)}</span>
            </label>
          </>
        )}

        {tab === 'layout' && (isContainer || isButton) && (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted/80">Align</span>
              <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5" role="group" aria-label="Text alignment">
                {(['left', 'center', 'right'] as const).map(align => (
                  <button
                    key={align}
                    type="button"
                    aria-pressed={styleState.textAlign === align}
                    onClick={() => onCommitStyle(selected.id, { textAlign: align }, selected.label)}
                    className={`capitalize ${chipClass(styleState.textAlign === align)}`}
                  >
                    {align}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted/80">Padding</span>
              <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5" role="group" aria-label="Padding presets">
                {PADDING_PRESETS.map(preset => (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={styleState.padding === preset.value}
                    onClick={() => onCommitStyle(selected.id, { padding: preset.value }, selected.label)}
                    className={chipClass(styleState.padding === preset.value)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            {isButton && (
              <label className="flex items-center gap-3">
                <span className="w-12 shrink-0 text-[11px] text-muted/80">Size</span>
                <input
                  type="range"
                  min={11}
                  max={28}
                  value={draftSize}
                  onInput={e => {
                    const val = Number((e.target as HTMLInputElement).value)
                    setDraftSize(val)
                    onPreviewStyle(selected.id, { fontSize: `${val}px` })
                  }}
                  onMouseUp={() => onCommitStyle(selected.id, { fontSize: `${draftSize}px` }, selected.label)}
                  onTouchEnd={() => onCommitStyle(selected.id, { fontSize: `${draftSize}px` }, selected.label)}
                  onKeyUp={() => onCommitStyle(selected.id, { fontSize: `${draftSize}px` }, selected.label)}
                  className="h-1 flex-1 cursor-pointer accent-white"
                />
                <span className="w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">{draftSize}px</span>
              </label>
            )}
            {selectedGridCols && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted/80">Columns</span>
                <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5" role="group" aria-label="Container layout">
                  {(['1', '2', '3'] as const).map(cols => (
                    <button
                      key={cols}
                      type="button"
                      aria-pressed={selectedGridCols === cols}
                      onClick={() => onCommitStyle('journeys-grid', { gridColumns: cols }, selected.label)}
                      className={chipClass(selectedGridCols === cols)}
                    >
                      {cols === '1' ? 'Rows' : `${cols} col`}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {selected.id.match(/^card-([a-z0-9-]+)$/) && (onDuplicateCard || onDeleteCard) && (() => {
              const tripId = selected.id.replace(/^card-/, '')
              const canDelete = site.journeys.length > 1
              return (
                <div className="flex items-center gap-1.5 border-t border-white/[0.06] pt-2.5">
                  {onDuplicateCard && (
                    <button
                      type="button"
                      onClick={() => onDuplicateCard(tripId)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.06] px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-white/[0.12]"
                    >
                      Duplicate card
                    </button>
                  )}
                  {onDeleteCard && (
                    <button
                      type="button"
                      disabled={!canDelete}
                      onClick={() => onDeleteCard(tripId)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-red-500/12 px-2.5 text-[11px] font-medium text-red-300 transition-colors hover:bg-red-500/20 disabled:opacity-35"
                    >
                      Delete card
                    </button>
                  )}
                </div>
              )
            })()}
            {(selected.id === 'journeys-grid' || selected.id === 'section-journeys') && onAddCard && (
              <button
                type="button"
                onClick={onAddCard}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/[0.06] px-3 py-2 text-[11px] font-medium text-white transition-colors duration-150 hover:bg-white/[0.12]"
              >
                + Add journey card
              </button>
            )}
            {isSection && (
              <button
                type="button"
                onClick={onToggleAbout}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/[0.05] px-3 py-2 text-[11px] font-medium text-ink transition-colors duration-150 hover:bg-white/[0.1] hover:text-white"
              >
                {hasAbout ? 'Remove Our story section' : 'Add Our story section'}
              </button>
            )}
          </>
        )}

        {/* CONTENT TAB */}
        {tab === 'content' && (isPlainText || isButton) && (
          <textarea
            aria-label={`Edit text for ${selected.label}`}
            value={draftText}
            rows={selected.tag === 'h1' || selected.tag === 'p' ? 2 : 1}
            onChange={e => {
              setDraftText(e.target.value)
              onPreviewText(selected.id, e.target.value)
            }}
            onBlur={() => {
              if (draftText !== selected.text) onCommitText(selected.id, draftText)
            }}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey && selected.tag !== 'h1') {
                e.preventDefault()
                if (draftText !== selected.text) onCommitText(selected.id, draftText)
              }
            }}
            placeholder="Edit text…"
            className="w-full resize-none rounded-xl bg-white/[0.04] px-3 py-2 text-[12px] leading-relaxed text-white outline-none transition-colors duration-150 placeholder:text-muted/50 focus-visible:bg-white/[0.06] focus-visible:ring-1 focus-visible:ring-white/30"
          />
        )}

        {tab === 'content' && (isMedia || selected.id === 'section-hero') && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-white/[0.07] px-3 text-[11px] font-medium text-white transition-colors duration-150 hover:bg-white/[0.12]"
              >
                Upload media
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={e => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (file) onMediaFile(mediaTargetId, file)
                }}
              />
              <input
                type="url"
                value={urlDraft}
                onChange={e => setUrlDraft(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && urlDraft.trim()) {
                    e.preventDefault()
                    onMediaUrl(mediaTargetId, urlDraft.trim())
                    setUrlDraft('')
                  }
                }}
                placeholder="Paste URL and press Enter…"
                aria-label="Image or video URL"
                className="h-8 min-w-0 flex-1 rounded-lg bg-white/[0.04] px-2.5 text-[11px] text-white outline-none transition-colors duration-150 placeholder:text-muted/50 focus-visible:bg-white/[0.06] focus-visible:ring-1 focus-visible:ring-white/30"
              />
            </div>
            <div className="grid grid-cols-4 gap-2">
              {imageUrls.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  title={`Use studio photo ${idx + 1}`}
                  onClick={() => onMediaUrl(mediaTargetId, url)}
                  className="aspect-square overflow-hidden rounded-lg bg-white/[0.04] ring-1 ring-white/10 transition-transform duration-150 hover:scale-[1.03] hover:ring-white/60"
                >
                  <img src={url} alt={`Preset ${idx + 1}`} referrerPolicy="no-referrer" className="size-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* MOTION TAB — Scroll, Hover & WGSL Shader Animations */}
        {tab === 'motion' && (
          <div className="space-y-3">
            {/* Scroll animations */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-muted/80">Scroll animation</span>
                {animState.scroll && animState.scroll !== 'none' && animState.scroll !== 'parallax' && (
                  <div className="inline-flex items-center gap-0.5 rounded-md bg-white/[0.04] p-0.5">
                    {(['in-out', 'once'] as const).map(mode => (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={(animState.scrollMode || 'in-out') === mode}
                        onClick={() => updateAnim({ scrollMode: mode }, true)}
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors duration-150 ${
                          (animState.scrollMode || 'in-out') === mode ? 'bg-white text-black' : 'text-muted/75 hover:text-white'
                        }`}
                      >
                        {mode === 'in-out' ? 'In / Out' : 'Once'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {SCROLL_OPTIONS.map(opt => {
                  const active = (animState.scroll || 'none') === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateAnim({ scroll: opt.value, scrollMode: animState.scrollMode || 'in-out' }, opt.value !== 'none')}
                      className={chipClass(active)}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Hover effects */}
            <div className="space-y-1.5">
              <div className="text-[11px] text-muted/80">Hover effect</div>
              <div className="flex flex-wrap gap-1">
                {HOVER_OPTIONS.map(opt => {
                  const active = (animState.hover || 'none') === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateAnim({ hover: opt.value })}
                      className={chipClass(active)}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* WGSL Shader animations */}
            <div className="space-y-2 border-t border-white/[0.06] pt-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted/80">WGSL shader</span>
                {animState.shader && animState.shader !== 'none' && (
                  <div className="inline-flex items-center gap-0.5 rounded-md bg-white/[0.04] p-0.5">
                    {(['always', 'hover'] as ShaderTrigger[]).map(trigger => (
                      <button
                        key={trigger}
                        type="button"
                        aria-pressed={(animState.shaderTrigger || 'always') === trigger}
                        onClick={() => updateAnim({ shaderTrigger: trigger })}
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium capitalize transition-colors duration-150 ${
                          (animState.shaderTrigger || 'always') === trigger ? 'bg-white text-black' : 'text-muted/75 hover:text-white'
                        }`}
                      >
                        {trigger}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {SHADER_OPTIONS.map(opt => {
                  const active = (animState.shader || 'none') === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        updateAnim({
                          shader: opt.value,
                          shaderTrigger: animState.shaderTrigger || (opt.value === 'ripple' || opt.value === 'water' ? 'hover' : 'always'),
                          shaderIntensity: animState.shaderIntensity ?? 0.65,
                          shaderSpeed: animState.shaderSpeed || 'medium',
                        })
                      }
                      className={chipClass(active)}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
              {animState.shader && animState.shader !== 'none' && (
                <>
                  <label className="flex items-center gap-3">
                    <span className="w-12 shrink-0 text-[11px] text-muted/80">Strength</span>
                    <input
                      type="range"
                      min={15}
                      max={100}
                      value={draftShaderIntensity}
                      onInput={e => {
                        const val = Number((e.target as HTMLInputElement).value)
                        setDraftShaderIntensity(val)
                        onPreviewAnimation(selected.id, { ...animState, shaderIntensity: val / 100 })
                      }}
                      onMouseUp={() => updateAnim({ shaderIntensity: draftShaderIntensity / 100 })}
                      onTouchEnd={() => updateAnim({ shaderIntensity: draftShaderIntensity / 100 })}
                      onKeyUp={() => updateAnim({ shaderIntensity: draftShaderIntensity / 100 })}
                      className="h-1 flex-1 cursor-pointer accent-white"
                    />
                    <span className="w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">{draftShaderIntensity}%</span>
                  </label>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-muted/80">Speed</span>
                    <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
                      {(['slow', 'medium', 'fast'] as ShaderSpeed[]).map(speed => (
                        <button
                          key={speed}
                          type="button"
                          aria-pressed={(animState.shaderSpeed || 'medium') === speed}
                          onClick={() => updateAnim({ shaderSpeed: speed })}
                          className={`capitalize ${chipClass((animState.shaderSpeed || 'medium') === speed)}`}
                        >
                          {speed}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
