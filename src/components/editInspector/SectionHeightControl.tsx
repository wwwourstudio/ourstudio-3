import {useEffect,useRef,useState} from 'react'
import {RotateCcw} from 'lucide-react'
import {HEIGHT_PRESETS} from './presets'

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

export function SectionHeightControl({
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
