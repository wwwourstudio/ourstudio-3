import type { ChangeEvent } from 'react'
import { Check, RefreshCw, Upload } from 'lucide-react'

export type VisualPreset = {
  id: string
  title: string
  summary: string
  assetIndex: number
  filter: string
  objectFit: 'cover' | 'contain'
}

const VISUAL_PRESETS: VisualPreset[] = [
  {
    id: 'alpine-crisp',
    title: 'Alpine Crisp',
    summary: 'High-contrast daylight peaks',
    assetIndex: 0,
    filter: 'contrast(1.08) saturate(1.06)',
    objectFit: 'cover',
  },
  {
    id: 'alpine-moody',
    title: 'Dusk Editorial',
    summary: 'Cool shadow & muted tone',
    assetIndex: 0,
    filter: 'brightness(0.84) contrast(1.16) saturate(0.75)',
    objectFit: 'cover',
  },
  {
    id: 'dolomites-warm',
    title: 'Golden Ridge',
    summary: 'Warm limestone meadow light',
    assetIndex: 1,
    filter: 'sepia(0.18) saturate(1.18) brightness(1.02)',
    objectFit: 'cover',
  },
  {
    id: 'rockies-glacier',
    title: 'Glacier Clarity',
    summary: 'Deep emerald & turquoise',
    assetIndex: 2,
    filter: 'contrast(1.1) saturate(1.22) hue-rotate(-4deg)',
    objectFit: 'cover',
  },
  {
    id: 'iceland-noir',
    title: 'Highland Film',
    summary: 'Desaturated cinematic road',
    assetIndex: 3,
    filter: 'grayscale(0.55) contrast(1.2) brightness(0.92)',
    objectFit: 'cover',
  },
  {
    id: 'dolomites-vivid',
    title: 'Sunlit Valley',
    summary: 'Bright airy expedition frame',
    assetIndex: 1,
    filter: 'brightness(1.08) contrast(1.04) saturate(1.15)',
    objectFit: 'cover',
  },
  {
    id: 'iceland-amber',
    title: 'Northern Amber',
    summary: 'Warm twilight horizon grade',
    assetIndex: 3,
    filter: 'sepia(0.28) contrast(1.08) brightness(0.95)',
    objectFit: 'cover',
  },
  {
    id: 'rockies-mono',
    title: 'Slate Monochrome',
    summary: 'Crisp black & white alpine',
    assetIndex: 2,
    filter: 'grayscale(1) contrast(1.18)',
    objectFit: 'cover',
  },
]

export function getVisualPair(batch: number): { a: VisualPreset; b: VisualPreset } {
  const totalPairs = Math.floor(VISUAL_PRESETS.length / 2)
  const pairIdx = ((batch % totalPairs) + totalPairs) % totalPairs
  return {
    a: VISUAL_PRESETS[pairIdx * 2],
    b: VISUAL_PRESETS[pairIdx * 2 + 1],
  }
}

export function VisualABCard({
  targetLabel,
  batch,
  selected,
  imageUrls,
  onChoose,
  onShowMore,
  onPreview,
  onUploadFile,
}: {
  targetLabel: string
  batch: number
  selected?: 'A' | 'B'
  imageUrls: string[]
  onChoose: (choice: 'A' | 'B', preset: VisualPreset) => void
  onShowMore: () => void
  onPreview: (preset: VisualPreset | null) => void
  onUploadFile: (file: File) => void
}) {
  const { a, b } = getVisualPair(batch)
  const pairCount = Math.floor(VISUAL_PRESETS.length / 2)
  const activePair = ((batch % pairCount) + pairCount) % pairCount + 1

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) onUploadFile(file)
  }

  return (
    <div
      className="mt-3 rounded-xl border border-line bg-shell p-2.5"
      onMouseLeave={() => onPreview(null)}
    >
      <div className="mb-2 flex items-center justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <div className="truncate text-[11px] font-semibold text-white">
            Visual A/B · {targetLabel}
          </div>
          <div className="text-[10px] text-muted/70">
            Curated photography grades (pair {activePair}/{pairCount})
          </div>
        </div>
        <label className="inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-md border border-line bg-panel px-2 text-[10px] font-medium text-muted transition-colors hover:border-white/30 hover:text-white">
          <Upload className="size-3" />
          <span>Upload</span>
          <input type="file" accept="image/*" onChange={handleFile} className="sr-only" />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {([
          { key: 'A' as const, preset: a },
          { key: 'B' as const, preset: b },
        ]).map(({ key, preset }) => {
          const isSelected = selected === key
          const src = imageUrls[preset.assetIndex] ?? imageUrls[0]
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChoose(key, preset)}
              className={`group flex flex-col overflow-hidden rounded-lg border text-left transition-colors ${
                isSelected
                  ? 'border-white bg-white/[0.08]'
                  : 'border-line bg-panel hover:border-white/35'
              }`}
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-black">
                <img
                  src={src}
                  alt={preset.title}
                  className="size-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  style={{ filter: preset.filter }}
                />
                <span
                  className={`absolute top-1.5 left-1.5 inline-flex size-5 items-center justify-center rounded text-[10px] font-bold ${
                    isSelected ? 'bg-white text-black' : 'bg-black/75 text-white'
                  }`}
                >
                  {isSelected ? <Check className="size-3" /> : key}
                </span>
              </div>
              <div className="p-2">
                <div className="truncate text-[11px] font-semibold text-white">
                  {preset.title}
                </div>
                <div className="mt-0.5 truncate text-[10px] text-muted/75">
                  {preset.summary}
                </div>
                <div className="mt-1.5 text-[10px] font-semibold text-ink/90 group-hover:text-white">
                  {isSelected ? `Applied ${key}` : `Use ${key}`}
                </div>
              </div>
            </button>
          )
        })}
      </div>

      <button
        type="button"
        onClick={onShowMore}
        className="mt-2 flex h-7 w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-panel text-[11px] font-medium text-muted transition-colors hover:border-white/30 hover:text-white"
      >
        <RefreshCw className="size-3" />
        <span>Show more options</span>
      </button>
    </div>
  )
}
