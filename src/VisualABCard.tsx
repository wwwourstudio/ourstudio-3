import { useState, type ChangeEvent } from 'react'
import { ABCardShell, ABMiniCardRow } from './ABCardShell'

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
  onPreview?: (preset: VisualPreset | null) => void
  onUploadFile: (file: File) => void
}) {
  const [hovered, setHovered] = useState<'A' | 'B' | null>(null)
  const { a, b } = getVisualPair(batch)

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) onUploadFile(file)
  }

  function enter(key: 'A' | 'B', preset: VisualPreset) {
    setHovered(key)
    onPreview?.(preset)
  }

  function leave() {
    setHovered(null)
    onPreview?.(null)
  }

  return (
    <ABCardShell
      title="Grades · A / B"
      ariaLabel={`Choose visual look for ${targetLabel}`}
      onLeavePreview={leave}
      headerAction={
        <label className="cursor-pointer rounded-md px-1.5 py-0.5 text-[10px] text-muted/75 transition-colors hover:bg-white/[0.08] hover:text-white">
          Upload
          <input type="file" accept="image/*" onChange={handleFile} className="sr-only" />
        </label>
      }
      footerActions={
        <button
          type="button"
          onClick={() => {
            leave()
            onShowMore()
          }}
          className="rounded-md px-1.5 py-0.5 text-[10px] text-muted/75 transition-colors hover:bg-white/[0.08] hover:text-white"
        >
          Next
        </button>
      }
    >
      {([
        { key: 'A' as const, preset: a },
        { key: 'B' as const, preset: b },
      ]).map(({ key, preset }) => {
        const src = imageUrls[preset.assetIndex] ?? imageUrls[0]
        return (
          <ABMiniCardRow
            key={preset.id}
            choice={key}
            title={preset.title}
            active={selected === key}
            previewing={hovered === key}
            visual={
              <div className="h-8 w-full overflow-hidden">
                {src ? (
                  <img
                    src={src}
                    alt={preset.title}
                    className="size-full object-cover"
                    style={{ filter: preset.filter }}
                  />
                ) : (
                  <div className="flex size-full items-center justify-center text-[9px] text-muted/40">
                    —
                  </div>
                )}
              </div>
            }
            onHoverStart={() => enter(key, preset)}
            onHoverEnd={leave}
            onSelect={() => {
              leave()
              onChoose(key, preset)
            }}
          />
        )
      })}
    </ABCardShell>
  )
}
