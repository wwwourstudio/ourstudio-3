import {automaticPreviewHero} from './previewHeroRoles'
import { Fragment, useEffect, useRef, useState } from 'react'
import { Bookmark, RefreshCw, RotateCcw, SlidersHorizontal, X } from 'lucide-react'
import {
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
import { GoogleFontPicker } from './GoogleFontPicker'
import { MediaStudioPanel, type MediaStudioTab } from './MediaStudioPanel'
import { ReviewedMotionPanel } from './components/ReviewedMotionPanel'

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
  { label: 'M', value: '28px 40px' },
  { label: 'L', value: '48px 64px' },
]

const MARGIN_PRESETS = [
  { label: '0', value: '0px' },
  { label: 'S', value: '12px' },
  { label: 'M', value: '24px' },
  { label: 'L', value: '48px' },
]

const HEIGHT_PRESETS = [
  { label: 'Auto', value: '' },
  { label: 'S', value: '360px' },
  { label: 'M', value: '520px' },
  { label: 'L', value: '680px' },
  { label: 'Full', value: '100vh' },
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
  { label: 'Genie scroll', value: 'genie-scroll' },
  { label: 'Scroll video', value: 'scroll-video' },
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

type BoxSides = [number, number, number, number]

export type SavedElementStyle = {
  id: string
  targetId: string
  title: string
  style: ElementStyle
  source: 'ab' | 'saved' | 'remix'
  createdAt: number
}

function parseBoxPx(value: string | undefined): BoxSides {
  if (!value) return [0, 0, 0, 0]
  const tokens = value.trim().split(/\s+/).filter(Boolean)
  const nums = tokens.map(t => {
    const m = t.match(/-?\d+(?:\.\d+)?/)
    if (!m) return 0
    const raw = Math.round(Number(m[0]))
    return Math.max(0, Math.min(96, raw))
  })
  if (nums.length === 1) return [nums[0], nums[0], nums[0], nums[0]]
  if (nums.length === 2) return [nums[0], nums[1], nums[0], nums[1]]
  if (nums.length === 3) return [nums[0], nums[1], nums[2], nums[1]]
  if (nums.length >= 4) return [nums[0], nums[1], nums[2], nums[3]]
  return [0, 0, 0, 0]
}

function formatBoxPx([t, r, b, l]: BoxSides): string {
  if (t === r && r === b && b === l) return `${t}px`
  if (t === b && r === l) return `${t}px ${r}px`
  return `${t}px ${r}px ${b}px ${l}px`
}

function SpacingControl({
  label,
  value,
  presets,
  elementId,
  onPreview,
  onCommit,
  onReset,
}: {
  label: string
  value: string | undefined
  presets: Array<{ label: string; value: string }>
  elementId: string
  onPreview: (cssValue: string) => void
  onCommit: (cssValue: string) => void
  onReset: () => void
}) {
  const [showSides, setShowSides] = useState(false)
  const [sides, setSides] = useState<BoxSides>(() => parseBoxPx(value))
  const latestRef = useRef<string>(value ?? formatBoxPx(parseBoxPx(value)))

  useEffect(() => {
    const parsed = parseBoxPx(value)
    setSides(parsed)
    latestRef.current = value ?? formatBoxPx(parsed)
    setShowSides(false)
  }, [elementId])

  useEffect(() => {
    const parsed = parseBoxPx(value)
    setSides(parsed)
    latestRef.current = value ?? formatBoxPx(parsed)
  }, [value])

  const applySides = (next: BoxSides, commit = false) => {
    setSides(next)
    const css = formatBoxPx(next)
    latestRef.current = css
    onPreview(css)
    if (commit) onCommit(css)
  }

  const commitLatest = () => {
    onCommit(latestRef.current)
  }

  const allEqual = sides[0] === sides[1] && sides[1] === sides[2] && sides[2] === sides[3]

  return (
    <div className="space-y-1.5 border-t border-white/[0.06] pt-2">
      <div className="flex items-center gap-2">
        <span className="w-12 shrink-0 text-[11px] text-muted/85">{label}</span>
        <input
          type="range"
          aria-label={label}
          min={0}
          max={96}
          value={sides[0]}
          onInput={e => {
            const v = Number((e.target as HTMLInputElement).value)
            applySides([v, v, v, v])
          }}
          onMouseUp={commitLatest}
          onTouchEnd={commitLatest}
          onKeyUp={commitLatest}
          className="h-1 flex-1 cursor-pointer accent-white"
        />
        <span className="w-9 shrink-0 text-right font-mono text-[10.5px] tabular-nums text-muted">
          {allEqual ? `${sides[0]}px` : 'mix'}
        </span>
        <button
          type="button"
          title={`Edit individual ${label.toLowerCase()} sides`}
          aria-label={`Edit individual ${label.toLowerCase()} sides`}
          aria-pressed={showSides}
          onClick={() => setShowSides(s => !s)}
          className={`inline-flex size-5 shrink-0 items-center justify-center rounded transition-colors ${
            showSides ? 'bg-white text-black' : 'text-muted/65 hover:bg-white/[0.08] hover:text-white'
          }`}
        >
          <SlidersHorizontal className="size-2.5" />
        </button>
        {value !== undefined && (
          <button
            type="button"
            onClick={onReset}
            title={`Reset ${label.toLowerCase()}`}
            aria-label={`Reset ${label.toLowerCase()}`}
            className="inline-flex size-5 shrink-0 items-center justify-center rounded text-muted/60 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <RotateCcw className="size-2.5" />
          </button>
        )}
      </div>

      {showSides && (
        <div className="space-y-1.5 pl-1">
          <div className="flex items-center gap-1 pb-0.5">
            {presets.map(preset => (
              <button
                key={preset.label}
                type="button"
                aria-pressed={value === preset.value}
                onClick={() => {
                  const parsed = parseBoxPx(preset.value)
                  setSides(parsed)
                  latestRef.current = preset.value
                  onPreview(preset.value)
                  onCommit(preset.value)
                }}
                className={`rounded px-2 py-0.5 text-[10px] font-medium transition-colors ${
                  value === preset.value ? 'bg-white text-black' : 'bg-white/[0.05] text-muted/75 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
          {([
            { label: 'Top', idx: 0 as const },
            { label: 'Right', idx: 1 as const },
            { label: 'Bottom', idx: 2 as const },
            { label: 'Left', idx: 3 as const },
          ]).map(row => (
            <label key={row.label} className="flex items-center gap-3">
              <span className="w-10 shrink-0 text-[10px] text-muted/65">{row.label}</span>
              <input
                type="range"
                min={0}
                max={96}
                value={sides[row.idx]}
                onInput={e => {
                  const v = Number((e.target as HTMLInputElement).value)
                  const next: BoxSides = [...sides] as BoxSides
                  next[row.idx] = v
                  applySides(next)
                }}
                onMouseUp={commitLatest}
                onTouchEnd={commitLatest}
                onKeyUp={commitLatest}
                className="h-1 flex-1 cursor-pointer accent-white"
              />
              <span className="w-9 shrink-0 text-right font-mono text-[10px] tabular-nums text-muted">
                {sides[row.idx]}px
              </span>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

type HeightUnit = 'px' | 'vh'

function parseMinHeight(value: string | undefined): { num: number; unit: HeightUnit } {
  if (!value) return { num: 520, unit: 'px' }
  const match = value.trim().match(/^(\d+(?:\.\d+)?)(vh|px)$/i)
  if (!match) return { num: 520, unit: 'px' }
  const unit: HeightUnit = match[2].toLowerCase() === 'vh' ? 'vh' : 'px'
  const raw = Math.round(Number(match[1]))
  const clamped = unit === 'vh'
    ? Math.max(25, Math.min(100, raw))
    : Math.max(160, Math.min(1200, raw))
  return { num: clamped, unit }
}

function SectionHeightControl({
  value,
  elementId,
  onPreview,
  onCommit,
  onReset,
}: {
  value?: string
  elementId: string
  onPreview: (css: string | undefined) => void
  onCommit: (css: string | undefined) => void
  onReset: () => void
}) {
  const initial = parseMinHeight(value)
  const [unit, setUnit] = useState<HeightUnit>(initial.unit)
  const [num, setNum] = useState<number>(initial.num)
  const [inputText, setInputText] = useState<string>(value ? String(initial.num) : '')
  const latestRef = useRef<string | undefined>(value)

  useEffect(() => {
    const parsed = parseMinHeight(value)
    setUnit(parsed.unit)
    setNum(parsed.num)
    setInputText(value ? String(parsed.num) : '')
    latestRef.current = value
  }, [elementId, value])

  const minVal = unit === 'vh' ? 25 : 160
  const maxVal = unit === 'vh' ? 100 : 1200
  const stepVal = unit === 'vh' ? 5 : 10

  const applyValue = (nextNum: number, nextUnit: HeightUnit, commit = false) => {
    const lo = nextUnit === 'vh' ? 25 : 160
    const hi = nextUnit === 'vh' ? 100 : 1200
    const clamped = Math.max(lo, Math.min(hi, Math.round(nextNum)))
    const css = `${clamped}${nextUnit}`
    setUnit(nextUnit)
    setNum(clamped)
    setInputText(String(clamped))
    latestRef.current = css
    onPreview(css)
    if (commit) onCommit(css)
  }

  const switchUnit = (nextUnit: HeightUnit) => {
    if (nextUnit === unit) return
    const converted = nextUnit === 'vh'
      ? Math.max(25, Math.min(100, Math.round((num / 900) * 100 / 5) * 5))
      : Math.max(160, Math.min(1200, Math.round((num / 100) * 900 / 10) * 10))
    if (value !== undefined) {
      applyValue(converted, nextUnit, true)
    } else {
      setUnit(nextUnit)
      setNum(converted)
      setInputText('')
    }
  }

  const commitInput = () => {
    const trimmed = inputText.trim()
    if (!trimmed) {
      if (value !== undefined) {
        latestRef.current = undefined
        onPreview(undefined)
        onReset()
      }
      return
    }
    const parsed = Number(trimmed)
    if (Number.isFinite(parsed)) {
      applyValue(parsed, unit, true)
    } else {
      setInputText(value ? String(num) : '')
    }
  }

  return (
    <div className="space-y-1.5 border-t border-white/[0.06] pt-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-medium text-muted/90">Height</span>
          {value !== undefined && (
            <button
              type="button"
              onClick={() => {
                latestRef.current = undefined
                onPreview(undefined)
                onReset()
              }}
              title="Reset section height"
              aria-label="Reset section height"
              className="inline-flex size-4 items-center justify-center rounded text-muted/60 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <RotateCcw className="size-2.5" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-1">
          <div className="inline-flex items-center gap-0.5 rounded-md bg-white/[0.04] p-0.5" role="group" aria-label="Height presets">
            {HEIGHT_PRESETS.map(preset => {
              const isActive = preset.value === '' ? !value : value === preset.value
              return (
                <button
                  key={preset.label}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    if (preset.value === '') {
                      latestRef.current = undefined
                      setInputText('')
                      onPreview(undefined)
                      onReset()
                    } else {
                      const parsed = parseMinHeight(preset.value)
                      applyValue(parsed.num, parsed.unit, true)
                    }
                  }}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-white text-black'
                      : 'text-muted/75 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>
          <div className="inline-flex items-center gap-0.5 rounded-md bg-white/[0.04] p-0.5" role="group" aria-label="Height unit">
            {(['px', 'vh'] as const).map(opt => (
              <button
                key={opt}
                type="button"
                aria-pressed={unit === opt}
                onClick={() => switchUnit(opt)}
                className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors duration-150 ${
                  unit === opt
                    ? 'bg-white/[0.15] text-white'
                    : 'text-muted/65 hover:text-white'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <input
          type="range"
          aria-label="Section height"
          min={minVal}
          max={maxVal}
          step={stepVal}
          value={num}
          onInput={e => {
            const val = Number((e.target as HTMLInputElement).value)
            applyValue(val, unit, false)
          }}
          onMouseUp={() => {
            if (latestRef.current !== undefined) onCommit(latestRef.current)
          }}
          onTouchEnd={() => {
            if (latestRef.current !== undefined) onCommit(latestRef.current)
          }}
          onKeyUp={() => {
            if (latestRef.current !== undefined) onCommit(latestRef.current)
          }}
          className="h-1 flex-1 cursor-pointer accent-white"
        />
        <div className="flex items-center gap-0.5 rounded-md bg-white/[0.04] px-1.5 py-0.5 focus-within:ring-1 focus-within:ring-white/30">
          <input
            type="text"
            inputMode="numeric"
            aria-label="Exact section height"
            placeholder="auto"
            value={inputText}
            onChange={e => setInputText(e.target.value.replace(/[^\d]/g, ''))}
            onBlur={commitInput}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault()
                commitInput()
              }
            }}
            className="w-9 bg-transparent text-right font-mono text-[10.5px] tabular-nums text-white outline-none placeholder:text-muted/50"
          />
          <span className="font-mono text-[10px] text-muted/60">{inputText ? unit : ''}</span>
        </div>
      </div>
    </div>
  )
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
  onResetGeometry?: () => void
  onPreviewStyle: (id: string, patch: Partial<ElementStyle>) => void
  onCommitStyle: (id: string, patch: Partial<ElementStyle>, label: string) => void
  onPreviewAnimation: (id: string, anim: ElementAnimation) => void
  onReplayAnimation: (id: string) => void
  onPreviewText: (id: string, text: string) => void
  onCommitText: (id: string, text: string) => void
  onCommitLink?: (id: string, linkValue: string | undefined) => void
  onNavigatePage?: (pageId: string) => void
  onMediaFile: (id: string, file: File) => void
  onMediaUrl: (id: string, url: string) => void
  onToggleAbout: () => void
  onAddCard?: () => void
  onDuplicateCard?: (tripId: string) => void
  onDeleteCard?: (tripId: string) => void
  onAddPlan?: () => void
  onDuplicatePlan?: (planId: string) => void
  onDeletePlan?: (planId: string) => void
  onAddTestimonial?: () => void
  onDuplicateTestimonial?: (testimonialId: string) => void
  onDeleteTestimonial?: (testimonialId: string) => void
  onAddFaq?: () => void
  onDuplicateFaq?: (faqId: string) => void
  onDeleteFaq?: (faqId: string) => void
  onRequestImageEdit?: (targetId:string,prompt:string)=>Promise<{ok:boolean;message:string}>
  onRequestImagePair?: (targetId: string, prompt: string, aspectRatio: '16:9' | '4:3' | '1:1') => void
  savedStyles?: SavedElementStyle[]
  onSaveCurrentStyle?: (targetId: string, label: string, style: ElementStyle) => void
  onApplySavedStyle?: (targetId: string, style: ElementStyle, title: string) => void
  onDeleteSavedStyle?: (savedId: string) => void
  onRemixAB?: (targetId: string, label: string) => void
  requestedTab?: Tab
  requestedMediaTab?: MediaStudioTab
  requestedTabToken?: number
  motionScope?: { ownerScope: string; projectId: string; revision: number }
  sourceEdit?: {text?:string;classValue?:string;selector?:string;path:string;disabled:boolean;onDraft?:(prompt:string)=>void;onPrepareClass:(value:string)=>void;canPrepare:(value:string)=>boolean}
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
  onResetGeometry,
  onPreviewStyle,
  onCommitStyle,
  onPreviewAnimation,
  onReplayAnimation,
  onPreviewText,
  onCommitText,
  onCommitLink,
  onNavigatePage,
  onMediaFile,
  onMediaUrl,
  onToggleAbout,
  onAddCard,
  onDuplicateCard,
  onDeleteCard,
  onAddPlan,
  onDuplicatePlan,
  onDeletePlan,
  onAddTestimonial,
  onDuplicateTestimonial,
  onDeleteTestimonial,
  onAddFaq,
  onDuplicateFaq,
  onDeleteFaq,
  onRequestImagePair,
  onRequestImageEdit,
  savedStyles = [],
  onSaveCurrentStyle,
  onApplySavedStyle,
  onDeleteSavedStyle,
  onRemixAB,
  requestedTab,
  requestedMediaTab,
  requestedTabToken,
  motionScope,
  sourceEdit,
}: EditInspectorProps) {
  const isMedia = selected.kind === 'media'
  const isContainer = selected.kind === 'container'
  const isButton = selected.id.includes('cta') || selected.tag === 'button'
  const isLink =
    isButton ||
    selected.tag === 'a' ||
    selected.id === 'brand' ||
    selected.id.startsWith('nav-page-') ||
    selected.id === 'journeys-all' ||
    selected.id === 'footer-top'
  const isPlainText = selected.kind === 'text' && !isButton
  const isSection = selected.id.startsWith('section-') || selected.tag === 'section'
  const showContentTab = Boolean(sourceEdit) || isPlainText || isButton || isLink || isMedia || selected.id === 'section-hero'

  const sitePages = site.pages ?? []
  const defaultLinkFor = (id: string): string => {
    if (id.startsWith('nav-page-')) return `page:${id.slice('nav-page-'.length)}`
    if (id === 'brand') return `page:${sitePages[0]?.id ?? 'home'}`
    if (id === 'header-cta' || id.endsWith('-cta') && id.startsWith('plan-')) return '#contact'
    if (id === 'hero-cta') return '#journeys'
    if (id === 'journeys-all') return '#trip-list'
    if (id === 'footer-top') return '#top'
    return '#top'
  }
  const activeLinkOverride = site.linkOverrides?.[selected.id]
  const effectiveLink = (activeLinkOverride ?? defaultLinkFor(selected.id)).trim()
  const parseLinkMode = (val: string): 'page' | 'section' | 'url' => {
    if (val.startsWith('page:') || val.startsWith('#page-')) return 'page'
    if (val.startsWith('#')) return 'section'
    return 'url'
  }
  const parsePageTarget = (val: string): string => {
    if (val.startsWith('page:')) return val.slice(5)
    if (val.startsWith('#page-')) {
      const slug = val.slice(6)
      return sitePages.find(p => p.slug === slug)?.id ?? sitePages[0]?.id ?? 'home'
    }
    return sitePages[0]?.id ?? 'home'
  }

  const [tab, setTab] = useState<Tab>(requestedTab ?? (showContentTab ? 'content' : 'layout'))
  const [draftText, setDraftText] = useState(sourceEdit?.text??selected.text)
  const [draftSourceClass,setDraftSourceClass]=useState(sourceEdit?.classValue??'')
  const [linkMode, setLinkMode] = useState<'page' | 'section' | 'url'>(() => parseLinkMode(effectiveLink))
  const [draftUrl, setDraftUrl] = useState(() => (parseLinkMode(effectiveLink) === 'url' ? effectiveLink : ''))
  const styleState = site.styles[selected.id] ?? {}
  const generatedHeroAuto=selected.id==='section-hero'&&automaticPreviewHero(site)
  const animState: ElementAnimation = styleState.animation ?? {}
  const mediaTargetId = selected.id === 'section-hero' ? 'hero-img' : selected.id
  const colorTimerRef = useRef<number | null>(null)
  const bgTimerRef = useRef<number | null>(null)
  const textTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (colorTimerRef.current) window.clearTimeout(colorTimerRef.current)
      if (bgTimerRef.current) window.clearTimeout(bgTimerRef.current)
      if (textTimerRef.current) window.clearTimeout(textTimerRef.current)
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
    const linkVal = (site.linkOverrides?.[selected.id] ?? defaultLinkFor(selected.id)).trim()
    const nextMode = parseLinkMode(linkVal)
    setDraftText(sourceEdit?.text??selected.text)
    setDraftSourceClass(sourceEdit?.classValue??'')
    setLinkMode(nextMode)
    setDraftUrl(nextMode === 'url' ? linkVal : '')
    setDraftColor(toHexColor(cs.color || selected.color, '#ffffff'))
    setDraftBg(toHexColor(cs.backgroundColor || selected.backgroundColor, '#151a16'))
    setDraftRadius(Math.round(parseNum(cs.borderRadius, selected.kind === 'container' ? 8 : 6)))
    setDraftSize(Math.round(parseNum(cs.fontSize, selected.tag === 'h1' ? 56 : selected.tag === 'h2' ? 32 : 14)))
    setDraftTracking(parseNum(cs.letterSpacing, 0))
    setDraftLineHeight(parseNum(cs.lineHeight, selected.tag === 'h1' ? 1.0 : 1.5))
    setDraftOpacity(Math.round(parseNum(cs.opacity, 1) * 100))
    setDraftShaderIntensity(Math.round((ca.shaderIntensity ?? 0.65) * 100))
    const nextHasContent =
      selected.kind === 'text' ||
      selected.kind === 'media' ||
      selected.tag === 'a' ||
      selected.tag === 'button' ||
      selected.id === 'brand' ||
      selected.id === 'section-hero'
    setTab(requestedTab ?? (nextHasContent ? 'content' : 'layout'))
  }, [selected.id, selected.kind])

  useEffect(() => {
    if (!requestedTab) return
    if (requestedTab === 'content' && !showContentTab) return
    setTab(requestedTab)
  }, [requestedTab, requestedTabToken, showContentTab])

  const selectedGridCols = selected.id === 'journeys-grid' ? styleState.gridColumns || '3' : null
  const hasAbout = site.sections.includes('about' as SectionId) && site.about
  const TabControls=sourceEdit?'fieldset':Fragment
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
          {Boolean(site.styles[selected.id]?.width || site.styles[selected.id]?.height || site.styles[selected.id]?.transform) && onResetGeometry && (
            <button
              type="button"
              onClick={onResetGeometry}
              title="Reset size and position"
              aria-label={`Reset size and position for ${selected.label}`}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#e6f66a]/14 px-2 text-[10px] font-semibold text-[#e6f66a] transition-colors duration-150 hover:bg-[#e6f66a]/22"
            >
              Reset size
            </button>
          )}
          {hasOverrides && (
            <button
              type="button"
              onClick={onResetElement}
              title="Reset element overrides"
              aria-label={`Reset ${selected.label}`}
              className="inline-flex size-7 items-center justify-center rounded-lg text-muted/80 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white"
            >
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5" />
              </svg>
            </button>
          )}
          <button
            type="button"
            onClick={onClearSelection}
            aria-label={sourceEdit?"Collapse element inspector":"Clear selected element"}
            title={sourceEdit?"Collapse inspector; keep selection":"Edit entire page instead (Esc)"}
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
        {sourceEdit&&<div className="space-y-1 text-[10px] text-muted"><p className="break-all">{sourceEdit.path}</p>{sourceEdit.selector&&<div className="flex flex-wrap items-center gap-1"><code className="min-w-0 flex-1 break-all">{sourceEdit.selector}</code>{sourceEdit.onDraft&&<button type="button" disabled={sourceEdit.disabled} onMouseDown={e=>e.preventDefault()} onClick={()=>sourceEdit.onDraft?.('Inspect selected element: '+sourceEdit.selector)} className="rounded border border-line px-2 py-1 disabled:opacity-40">Use in chat</button>}</div>}<p role="note">{tab==='content'&&sourceEdit.text?'Static text can be prepared as an unpublished source candidate.':tab==='style'&&sourceEdit.classValue?'Only the exact static class recipe below is qualified; other style controls are read-only.':'These controls are not yet qualified for this protected source leaf. No draft or published source changes.'}</p></div>}
        {sourceEdit&&tab==='style'&&sourceEdit.classValue&&<div className="space-y-1.5"><label className="block text-muted">Source CSS classes<input aria-label="Source CSS classes" value={draftSourceClass} onChange={e=>setDraftSourceClass(e.target.value)} disabled={sourceEdit.disabled} className="mt-1 w-full rounded-lg border border-line bg-shell px-2 py-1.5 text-white"/></label><button type="button" disabled={!sourceEdit.canPrepare(draftSourceClass)} onMouseDown={e=>e.preventDefault()} onClick={()=>sourceEdit.onPrepareClass(draftSourceClass)} className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-40">Prepare change with Dojo</button></div>}
        <TabControls {...(sourceEdit?{disabled:sourceEdit.disabled||tab!=='content'||!sourceEdit.text,className:'min-w-0 space-y-3'}:{})}>
        {/* STYLE TAB — dynamic per element type */}
        {tab === 'style' && isPlainText && (
          <>
            <GoogleFontPicker
              disabled={Boolean(sourceEdit)}
              label="Font"
              value={styleState.fontFamily}
              defaultFamily={selected.tag === 'h1' || selected.tag === 'h2' ? site.branding?.displayFontName || 'Manrope' : site.branding?.bodyFontName || 'Manrope'}
              suggestKind={selected.tag === 'h1' || selected.tag === 'h2' || selected.tag === 'h3' ? 'display' : 'body'}
              onPreviewFont={cssStack => onPreviewStyle(selected.id, { fontFamily: cssStack ?? undefined, fontSource: undefined })}
              onCommitFont={cssStack => onCommitStyle(selected.id, { fontFamily: cssStack, fontSource: 'google-selected' }, selected.label)}
              onResetFont={() => onCommitStyle(selected.id, { fontFamily: undefined, fontSource: undefined }, selected.label)}
            />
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
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted/80">Style</span>
              <div className="flex items-center gap-1.5">
                <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5" role="group" aria-label="Font style">
                  {([
                    { value: 'normal' as const, label: 'Normal', cls: '' },
                    { value: 'italic' as const, label: 'Italic', cls: 'italic' },
                  ]).map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={(styleState.fontStyle || 'normal') === opt.value}
                      onClick={() => onCommitStyle(selected.id, { fontStyle: opt.value }, selected.label)}
                      className={`${chipClass((styleState.fontStyle || 'normal') === opt.value)} ${opt.cls}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5" role="group" aria-label="Text case">
                  {([
                    { value: 'none' as const, label: 'Aa' },
                    { value: 'uppercase' as const, label: 'AA' },
                    { value: 'lowercase' as const, label: 'aa' },
                  ]).map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={(styleState.textTransform || 'none') === opt.value}
                      onClick={() => onCommitStyle(selected.id, { textTransform: opt.value }, selected.label)}
                      className={chipClass((styleState.textTransform || 'none') === opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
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
            <div className="space-y-2 border-t border-white/[0.06] pt-2.5">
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
                      onCommitStyle(selected.id, { color: value, contrastMode: undefined }, selected.label)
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
                      onCommitStyle(selected.id, { color: hex, contrastMode: undefined }, selected.label)
                    }}
                    style={{ backgroundColor: hex }}
                    className="h-5 flex-1 rounded-md ring-1 ring-white/10 transition-transform duration-150 hover:scale-110 hover:ring-white/60"
                  />
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'style' && (isContainer || isButton) && (
          <>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-muted/80"><span>Text contrast</span><span>{styleState.contrastMode ?? (generatedHeroAuto?'Auto':styleState.color ? 'Custom' : 'Brand')}</span></div>
              <div role="group" aria-label="Text contrast" className="flex gap-1 rounded-lg bg-white/[0.04] p-1">
                {(['auto','light','dark'] as const).map(mode => <button key={mode} type="button"
                  aria-pressed={styleState.contrastMode===mode||(generatedHeroAuto&&mode==='auto')}
                  onClick={() => onCommitStyle(selected.id, { contrastMode: mode, color: undefined }, selected.label)}
                  className={`min-h-8 flex-1 rounded-md text-[11px] capitalize ${styleState.contrastMode===mode?'bg-white/[0.12] text-white':'text-muted hover:text-white'}`}>{mode}</button>)}
              </div>
              <p className="text-[10px] text-muted/70">Auto adapts to solid fills and known local preview motifs. Images and other gradients or overlays need a separate check. Pick a text color for a custom override.</p>
            </div>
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
                      onCommitStyle(selected.id, { color: value, contrastMode: undefined }, selected.label)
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
                    const patch: Partial<ElementStyle> = styleState.color && !styleState.contrastMode && !generatedHeroAuto
                      ? { backgroundColor: value } : { backgroundColor: value, contrastMode: styleState.contrastMode ?? 'auto' }
                    setDraftBg(value)
                    onPreviewStyle(selected.id, patch)
                    if (bgTimerRef.current) window.clearTimeout(bgTimerRef.current)
                    bgTimerRef.current = window.setTimeout(() => {
                      onCommitStyle(selected.id, patch, selected.label)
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
                    setDraftBg(hex)
                    onCommitStyle(selected.id, styleState.color && !styleState.contrastMode && !generatedHeroAuto
                      ? { backgroundColor: hex } : { backgroundColor: hex, contrastMode: styleState.contrastMode ?? 'auto' }, selected.label)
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
            <div className="space-y-2.5 border-t border-white/[0.06] pt-2.5">
              <GoogleFontPicker
                disabled={Boolean(sourceEdit)}
                label="Font"
                value={styleState.fontFamily}
                defaultFamily={site.branding?.bodyFontName || 'Manrope'}
                suggestKind="body"
                onPreviewFont={cssStack => onPreviewStyle(selected.id, { fontFamily: cssStack ?? undefined, fontSource: undefined })}
                onCommitFont={cssStack => onCommitStyle(selected.id, { fontFamily: cssStack, fontSource: 'google-selected' }, selected.label)}
                onResetFont={() => onCommitStyle(selected.id, { fontFamily: undefined, fontSource: undefined }, selected.label)}
              />
              <label className="flex items-center gap-3">
                <span className="w-12 shrink-0 text-[11px] text-muted/80">Size</span>
                <input
                  type="range"
                  min={11}
                  max={isButton ? 28 : 48}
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
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted/80">Style</span>
                <div className="flex items-center gap-1.5">
                  <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5" role="group" aria-label="Font style">
                    {([
                      { value: 'normal' as const, label: 'Normal', cls: '' },
                      { value: 'italic' as const, label: 'Italic', cls: 'italic' },
                    ]).map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={(styleState.fontStyle || 'normal') === opt.value}
                        onClick={() => onCommitStyle(selected.id, { fontStyle: opt.value }, selected.label)}
                        className={`${chipClass((styleState.fontStyle || 'normal') === opt.value)} ${opt.cls}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5" role="group" aria-label="Text case">
                    {([
                      { value: 'none' as const, label: 'Aa' },
                      { value: 'uppercase' as const, label: 'AA' },
                      { value: 'lowercase' as const, label: 'aa' },
                    ]).map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={(styleState.textTransform || 'none') === opt.value}
                        onClick={() => onCommitStyle(selected.id, { textTransform: opt.value }, selected.label)}
                        className={chipClass((styleState.textTransform || 'none') === opt.value)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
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

        {tab === 'style' && (onSaveCurrentStyle || onRemixAB || savedStyles.length > 0) && (
          <div className="space-y-2 border-t border-white/10 pt-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-white/70">
                Saved &amp; A/B{savedStyles.length > 0 ? ` (${savedStyles.length})` : ''}
              </span>
              <div className="flex items-center gap-1">
                {onSaveCurrentStyle && (
                  <button
                    type="button"
                    onClick={() => onSaveCurrentStyle(selected.id, selected.label, { ...styleState })}
                    className="inline-flex h-6 items-center gap-1 rounded border border-white/20 bg-black px-2 text-[10px] font-medium text-white transition-colors hover:bg-white hover:text-black"
                  >
                    <Bookmark className="size-2.5" />
                    <span>Save</span>
                  </button>
                )}
                {onRemixAB && (
                  <button
                    type="button"
                    onClick={() => onRemixAB(selected.id, selected.label)}
                    className="inline-flex h-6 items-center gap-1 rounded bg-white px-2 text-[10px] font-semibold text-black transition-opacity hover:opacity-85"
                  >
                    <RefreshCw className="size-2.5" />
                    <span>Remix A/B</span>
                  </button>
                )}
              </div>
            </div>
            {savedStyles.length > 0 ? (
              <div className="grid grid-cols-2 gap-1.5" onMouseLeave={() => onPreviewStyle(selected.id, styleState)}>
                {savedStyles.map(item => (
                  <div
                    key={item.id}
                    className="group relative flex items-center gap-1 rounded border border-white/15 bg-black px-2 py-1.5 transition-colors hover:bg-white hover:text-black"
                  >
                    <button
                      type="button"
                      onMouseEnter={() => onPreviewStyle(selected.id, item.style)}
                      onClick={() => onApplySavedStyle?.(selected.id, item.style, item.title)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate text-[10.5px] font-medium text-white group-hover:text-black">
                        {item.title}
                      </div>
                      <div className="truncate text-[9px] uppercase tracking-[0.06em] text-white/50 group-hover:text-black/60">
                        {item.source === 'ab' ? 'A/B' : item.source === 'remix' ? 'Remix' : 'Saved'}
                      </div>
                    </button>
                    {onDeleteSavedStyle && (
                      <button
                        type="button"
                        aria-label={`Remove ${item.title}`}
                        onClick={() => onDeleteSavedStyle(item.id)}
                        className="shrink-0 rounded p-0.5 text-white/40 opacity-0 transition-opacity hover:bg-black/15 hover:text-black focus:opacity-100 group-hover:opacity-100"
                      >
                        <X className="size-2.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] text-white/45">
                No saved looks yet. Save this style or click Remix A/B.
              </p>
            )}
          </div>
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
            <SpacingControl
              label="Padding"
              value={styleState.padding}
              presets={PADDING_PRESETS}
              elementId={selected.id}
              onPreview={css => onPreviewStyle(selected.id, { padding: css })}
              onCommit={css => onCommitStyle(selected.id, { padding: css }, selected.label)}
              onReset={() => onCommitStyle(selected.id, { padding: undefined }, selected.label)}
            />
            <SpacingControl
              label="Margin"
              value={styleState.margin}
              presets={MARGIN_PRESETS}
              elementId={selected.id}
              onPreview={css => onPreviewStyle(selected.id, { margin: css })}
              onCommit={css => onCommitStyle(selected.id, { margin: css }, selected.label)}
              onReset={() => onCommitStyle(selected.id, { margin: undefined }, selected.label)}
            />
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
            <SpacingControl
              label="Padding"
              value={styleState.padding}
              presets={PADDING_PRESETS}
              elementId={selected.id}
              onPreview={css => onPreviewStyle(selected.id, { padding: css })}
              onCommit={css => onCommitStyle(selected.id, { padding: css }, selected.label)}
              onReset={() => onCommitStyle(selected.id, { padding: undefined }, selected.label)}
            />
            <SpacingControl
              label="Margin"
              value={styleState.margin}
              presets={MARGIN_PRESETS}
              elementId={selected.id}
              onPreview={css => onPreviewStyle(selected.id, { margin: css })}
              onCommit={css => onCommitStyle(selected.id, { margin: css }, selected.label)}
              onReset={() => onCommitStyle(selected.id, { margin: undefined }, selected.label)}
            />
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
            {isSection && (
              <SectionHeightControl
                value={styleState.minHeight}
                elementId={selected.id}
                onPreview={css => onPreviewStyle(selected.id, { minHeight: css })}
                onCommit={css => onCommitStyle(selected.id, { minHeight: css }, selected.label)}
                onReset={() => onCommitStyle(selected.id, { minHeight: undefined }, selected.label)}
              />
            )}
            <SpacingControl
              label="Padding"
              value={styleState.padding}
              presets={PADDING_PRESETS}
              elementId={selected.id}
              onPreview={css => onPreviewStyle(selected.id, { padding: css })}
              onCommit={css => onCommitStyle(selected.id, { padding: css }, selected.label)}
              onReset={() => onCommitStyle(selected.id, { padding: undefined }, selected.label)}
            />
            <SpacingControl
              label="Margin"
              value={styleState.margin}
              presets={MARGIN_PRESETS}
              elementId={selected.id}
              onPreview={css => onPreviewStyle(selected.id, { margin: css })}
              onCommit={css => onCommitStyle(selected.id, { margin: css }, selected.label)}
              onReset={() => onCommitStyle(selected.id, { margin: undefined }, selected.label)}
            />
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
                <div className="flex items-center gap-1.5 pt-1">
                  {onDuplicateCard && (
                    <button
                      type="button"
                      onClick={() => onDuplicateCard(tripId)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.07] px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-white/[0.13]"
                    >
                      Duplicate card
                    </button>
                  )}
                  {onDeleteCard && (
                    <button
                      type="button"
                      disabled={!canDelete}
                      onClick={() => onDeleteCard(tripId)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.045] px-2.5 text-[11px] font-medium text-white/75 transition-colors hover:bg-white/[0.1] hover:text-white disabled:opacity-35"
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
            {(() => {
              const plan = (site.pricing ?? []).find(p => `plan-${p.id}` === selected.id)
              if (!plan || (!onDuplicatePlan && !onDeletePlan)) return null
              const canDelete = (site.pricing ?? []).length > 1
              return (
                <div className="flex items-center gap-1.5 pt-1">
                  {onDuplicatePlan && (
                    <button
                      type="button"
                      onClick={() => onDuplicatePlan(plan.id)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.07] px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-white/[0.13]"
                    >
                      Duplicate tier
                    </button>
                  )}
                  {onDeletePlan && (
                    <button
                      type="button"
                      disabled={!canDelete}
                      onClick={() => onDeletePlan(plan.id)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.045] px-2.5 text-[11px] font-medium text-white/75 transition-colors hover:bg-white/[0.1] hover:text-white disabled:opacity-35"
                    >
                      Delete tier
                    </button>
                  )}
                </div>
              )
            })()}
            {(selected.id === 'pricing-grid' || selected.id === 'section-pricing') && onAddPlan && (
              <button
                type="button"
                onClick={onAddPlan}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/[0.06] px-3 py-2 text-[11px] font-medium text-white transition-colors duration-150 hover:bg-white/[0.12]"
              >
                + Add pricing tier
              </button>
            )}
            {(() => {
              const quote = (site.testimonials ?? []).find(t => `testimonial-${t.id}` === selected.id)
              if (!quote || (!onDuplicateTestimonial && !onDeleteTestimonial)) return null
              const canDelete = (site.testimonials ?? []).length > 1
              return (
                <div className="flex items-center gap-1.5 pt-1">
                  {onDuplicateTestimonial && (
                    <button
                      type="button"
                      onClick={() => onDuplicateTestimonial(quote.id)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.07] px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-white/[0.13]"
                    >
                      Duplicate quote
                    </button>
                  )}
                  {onDeleteTestimonial && (
                    <button
                      type="button"
                      disabled={!canDelete}
                      onClick={() => onDeleteTestimonial(quote.id)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.045] px-2.5 text-[11px] font-medium text-white/75 transition-colors hover:bg-white/[0.1] hover:text-white disabled:opacity-35"
                    >
                      Delete quote
                    </button>
                  )}
                </div>
              )
            })()}
            {(selected.id === 'testimonials-grid' || selected.id === 'section-testimonials') && onAddTestimonial && (
              <button
                type="button"
                onClick={onAddTestimonial}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/[0.06] px-3 py-2 text-[11px] font-medium text-white transition-colors duration-150 hover:bg-white/[0.12]"
              >
                + Add testimonial
              </button>
            )}
            {(() => {
              const item = (site.faq ?? []).find(f => `faq-item-${f.id}` === selected.id)
              if (!item || (!onDuplicateFaq && !onDeleteFaq)) return null
              const canDelete = (site.faq ?? []).length > 1
              return (
                <div className="flex items-center gap-1.5 pt-1">
                  {onDuplicateFaq && (
                    <button
                      type="button"
                      onClick={() => onDuplicateFaq(item.id)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.07] px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-white/[0.13]"
                    >
                      Duplicate FAQ
                    </button>
                  )}
                  {onDeleteFaq && (
                    <button
                      type="button"
                      disabled={!canDelete}
                      onClick={() => onDeleteFaq(item.id)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.045] px-2.5 text-[11px] font-medium text-white/75 transition-colors hover:bg-white/[0.1] hover:text-white disabled:opacity-35"
                    >
                      Delete FAQ
                    </button>
                  )}
                </div>
              )
            })()}
            {(selected.id === 'faq-list' || selected.id === 'section-faq') && onAddFaq && (
              <button
                type="button"
                onClick={onAddFaq}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/[0.06] px-3 py-2 text-[11px] font-medium text-white transition-colors duration-150 hover:bg-white/[0.12]"
              >
                + Add FAQ item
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
              const nextVal = e.target.value
              setDraftText(nextVal)
              if(sourceEdit)return
              onPreviewText(selected.id, nextVal)
              if (textTimerRef.current) window.clearTimeout(textTimerRef.current)
              textTimerRef.current = window.setTimeout(() => {
                onCommitText(selected.id, nextVal)
              }, 380)
            }}
            onBlur={() => {
              if(sourceEdit)return
              if (textTimerRef.current) {
                window.clearTimeout(textTimerRef.current)
                textTimerRef.current = null
              }
              if (draftText !== selected.text) onCommitText(selected.id, draftText)
            }}
            onKeyDown={e => {
              if(sourceEdit)return
              if (e.key === 'Enter' && !e.shiftKey && selected.tag !== 'h1') {
                e.preventDefault()
                if (textTimerRef.current) {
                  window.clearTimeout(textTimerRef.current)
                  textTimerRef.current = null
                }
                if (draftText !== selected.text) onCommitText(selected.id, draftText)
              }
            }}
            placeholder="Edit text…"
            className="w-full resize-none rounded-xl bg-white/[0.04] px-3 py-2 text-[12px] leading-relaxed text-white outline-none transition-colors duration-150 placeholder:text-muted/50 focus-visible:bg-white/[0.06] "
          />
        )}

        {sourceEdit&&tab==='content'&&sourceEdit.text&&<button type="button" disabled={!sourceEdit.canPrepare(draftText)} onMouseDown={e=>e.preventDefault()} onClick={()=>onCommitText(selected.id,draftText)} className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-40">Prepare change with Dojo</button>}
        {tab === 'content' && isLink && onCommitLink && (
          <div className="space-y-2 rounded-xl border border-white/[0.06] bg-white/[0.025] p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold tracking-wider text-muted/80 uppercase">Link destination</span>
              {activeLinkOverride && (
                <button
                  type="button"
                  onClick={() => {
                    onCommitLink(selected.id, undefined)
                    const fallback = defaultLinkFor(selected.id)
                    const nextMode = parseLinkMode(fallback)
                    setLinkMode(nextMode)
                    setDraftUrl(nextMode === 'url' ? fallback : '')
                  }}
                  className="text-[10px] text-muted/70 transition-colors hover:text-amber-300"
                >
                  Reset
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-white/[0.04] p-0.5">
              {([
                { id: 'page', label: 'Page' },
                { id: 'section', label: 'Section' },
                { id: 'url', label: 'URL' },
              ] as const).map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={linkMode === opt.id}
                  onClick={() => {
                    setLinkMode(opt.id)
                    if (opt.id === 'page') {
                      const targetId = parsePageTarget(effectiveLink)
                      onCommitLink(selected.id, `page:${targetId}`)
                    } else if (opt.id === 'section') {
                      const anchor = effectiveLink.startsWith('#') && !effectiveLink.startsWith('#page-') ? effectiveLink : '#contact'
                      onCommitLink(selected.id, anchor)
                    }
                  }}
                  className={`rounded-md py-1 text-[10px] font-medium transition-colors ${
                    linkMode === opt.id ? 'bg-white text-black' : 'text-muted/75 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {linkMode === 'page' && (
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Choose site page"
                  value={parsePageTarget(effectiveLink)}
                  onChange={e => onCommitLink(selected.id, `page:${e.target.value}`)}
                  className="h-8 min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-shell px-2 text-[11px] text-white outline-none "
                >
                  {sitePages.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} (/{p.slug})
                    </option>
                  ))}
                </select>
                {onNavigatePage && (
                  <button
                    type="button"
                    onClick={() => onNavigatePage(parsePageTarget(effectiveLink))}
                    title="Open this page in preview"
                    className="h-8 shrink-0 rounded-lg bg-white/[0.08] px-2.5 text-[10.5px] font-medium text-white transition-colors hover:bg-white/[0.15]"
                  >
                    Go →
                  </button>
                )}
              </div>
            )}

            {linkMode === 'section' && (
              <select
                aria-label="Choose section anchor"
                value={effectiveLink.startsWith('#') && !effectiveLink.startsWith('#page-') ? effectiveLink : '#contact'}
                onChange={e => onCommitLink(selected.id, e.target.value)}
                className="h-8 w-full rounded-lg border border-white/[0.08] bg-shell px-2 text-[11px] text-white outline-none "
              >
                <option value="#top">Top of page (#top)</option>
                <option value="#journeys">Journeys (#journeys)</option>
                <option value="#trip-list">Trip cards (#trip-list)</option>
                <option value="#pricing">Pricing (#pricing)</option>
                <option value="#about">Our story (#about)</option>
                <option value="#testimonials">Testimonials (#testimonials)</option>
                <option value="#faq">FAQ (#faq)</option>
                <option value="#contact">Footer / Contact (#contact)</option>
              </select>
            )}

            {linkMode === 'url' && (
              <form
                onSubmit={e => {
                  e.preventDefault()
                  const trimmed = draftUrl.trim()
                  if (trimmed) onCommitLink(selected.id, trimmed)
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  aria-label="Custom URL"
                  value={draftUrl}
                  onChange={e => setDraftUrl(e.target.value)}
                  onBlur={() => {
                    const trimmed = draftUrl.trim()
                    if (trimmed && trimmed !== (activeLinkOverride ?? '')) {
                      onCommitLink(selected.id, trimmed)
                    }
                  }}
                  placeholder="https://example.com or mailto:..."
                  className="h-8 min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-shell px-2.5 text-[11px] text-white outline-none placeholder:text-muted/45 "
                />
                <button
                  type="submit"
                  className="h-8 shrink-0 rounded-lg bg-white px-2.5 text-[10.5px] font-semibold text-black transition-colors hover:bg-white/90"
                >
                  Apply
                </button>
              </form>
            )}
          </div>
        )}

        {!sourceEdit&&tab === 'content' && (isMedia || selected.id === 'section-hero') && (
          <MediaStudioPanel
            mediaTargetId={mediaTargetId}
            currentSrc={site.mediaOverrides[mediaTargetId]?.src || selected.src || imageUrls[0] || ''}
            currentKind={site.mediaOverrides[mediaTargetId]?.kind || selected.mediaKind || 'image'}
            imageUrls={imageUrls}
            requestedTab={requestedMediaTab}
            requestedTabToken={requestedTabToken}
            onMediaFile={onMediaFile}
            onMediaUrl={onMediaUrl}
            onRequestImageEdit={onRequestImageEdit?(prompt)=>onRequestImageEdit(mediaTargetId,prompt):undefined}
            onRequestImagePair={
              onRequestImagePair
                ? (prompt, aspectRatio) => onRequestImagePair(mediaTargetId, prompt, aspectRatio)
                : undefined
            }
            onApplyMotionLoop={(id, animPatch) => {
              const prevAnim = site.styles[id]?.animation ?? {}
              const nextAnim: ElementAnimation = { ...prevAnim, ...animPatch }
              onPreviewAnimation(id, nextAnim)
              onCommitStyle(id, { animation: nextAnim }, selected.label)
            }}
          />
        )}

        {/* MOTION TAB — Scroll, Hover & WGSL Shader Animations */}
        {tab === 'motion' && (
          <div className="space-y-3">
            {/* Scroll animations */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-muted/80">Scroll animation</span>
                {animState.scroll && animState.scroll !== 'none' && animState.scroll !== 'parallax' && animState.scroll !== 'genie-scroll' && animState.scroll !== 'scroll-video' && (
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
                {SCROLL_OPTIONS.filter(opt=>opt.value==='genie-scroll'?((selected.kind==='media'&&selected.mediaKind!=='video')||(selected.id==='section-hero'&&site.mediaOverrides['hero-img']?.kind!=='video')):opt.value==='scroll-video'?((selected.kind==='media'&&selected.mediaKind==='video')||(selected.id==='section-hero'&&site.mediaOverrides['hero-img']?.kind==='video')):true).map(opt => {
                  const active = (animState.scroll || 'none') === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateAnim({ scroll: opt.value, scrollMode: (opt.value==='genie-scroll'||opt.value==='scroll-video')?'in-out':animState.scrollMode || 'in-out' }, opt.value !== 'none'&&opt.value!=='genie-scroll'&&opt.value!=='scroll-video')}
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
            {motionScope && (
              <ReviewedMotionPanel
                ownerScope={motionScope.ownerScope}
                projectId={motionScope.projectId}
                revision={motionScope.revision}
                accent={site.accent}
                title={site.title}
              />
            )}
          </div>
        )}
        </TabControls>
      </div>
    </div>
  )
}
