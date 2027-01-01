import {useEffect,useRef,useState} from 'react'
import {RotateCcw,SlidersHorizontal} from 'lucide-react'

type BoxSides = [number, number, number, number]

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

export function SpacingControl({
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
