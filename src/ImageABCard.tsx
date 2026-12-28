import { Check, RefreshCw, Sparkles, Upload } from 'lucide-react'
import type { ChangeEvent } from 'react'

export type AiImageOption = {
  title: string
  prompt: string
  src: string
}

export type AiImageTestState = {
  targetId: string
  targetLabel: string
  prompt: string
  aspectRatio: '16:9' | '4:3' | '1:1'
  batch: number
  loading?: boolean
  error?: string
  selected?: 'A' | 'B'
  a?: AiImageOption
  b?: AiImageOption
}

export function ImageABCard({
  state,
  onChoose,
  onShowMore,
  onRetry,
  onFallbackCurated,
  onPreview,
  onUploadFile,
}: {
  state: AiImageTestState
  onChoose: (choice: 'A' | 'B', option: AiImageOption) => void
  onShowMore: () => void
  onRetry: () => void
  onFallbackCurated: () => void
  onPreview: (option: AiImageOption | null) => void
  onUploadFile: (file: File) => void
}) {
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
          <div className="flex items-center gap-1.5 truncate text-[11px] font-semibold text-white">
            <Sparkles className="size-3 shrink-0 text-white" />
            <span className="truncate">AI Image A/B · {state.targetLabel}</span>
          </div>
          <div className="truncate text-[10px] text-muted/70">
            Batch {state.batch + 1} · {state.aspectRatio}
          </div>
        </div>
        <label className="inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-md border border-line bg-panel px-2 text-[10px] font-medium text-muted transition-colors hover:border-white/30 hover:text-white">
          <Upload className="size-3" />
          <span>Upload</span>
          <input type="file" accept="image/*" onChange={handleFile} className="sr-only" />
        </label>
      </div>

      {state.loading ? (
        <div className="grid grid-cols-2 gap-2">
          {['A', 'B'].map(key => (
            <div key={key} className="overflow-hidden rounded-lg border border-line bg-panel">
              <div className="flex aspect-[16/10] w-full animate-pulse items-center justify-center bg-white/[0.04] text-[10px] text-muted/70">
                Generating {key}…
              </div>
              <div className="space-y-1.5 p-2">
                <div className="h-2.5 w-2/3 animate-pulse rounded bg-white/[0.08]" />
                <div className="h-2 w-1/2 animate-pulse rounded bg-white/[0.05]" />
              </div>
            </div>
          ))}
        </div>
      ) : state.error ? (
        <div className="rounded-lg border border-amber-400/30 bg-amber-400/[0.08] p-2.5 text-[11px] leading-relaxed text-amber-100">
          <p>{state.error}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={onRetry}
              className="rounded-md bg-white px-2.5 py-1 text-[10px] font-semibold text-black hover:bg-white/90"
            >
              Retry AI generation
            </button>
            <button
              type="button"
              onClick={onFallbackCurated}
              className="rounded-md border border-line bg-panel px-2.5 py-1 text-[10px] font-medium text-white hover:border-white/35"
            >
              Use curated visual A/B
            </button>
          </div>
        </div>
      ) : state.a && state.b ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            {([
              { key: 'A' as const, opt: state.a },
              { key: 'B' as const, opt: state.b },
            ]).map(({ key, opt }) => {
              const isSelected = state.selected === key
              return (
                <button
                  key={`${state.batch}-${key}`}
                  type="button"
                  onClick={() => onChoose(key, opt)}
                  className={`group flex flex-col overflow-hidden rounded-lg border text-left transition-colors ${
                    isSelected
                      ? 'border-white bg-white/[0.08]'
                      : 'border-line bg-panel hover:border-white/35'
                  }`}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-black">
                    <img
                      src={opt.src}
                      alt={opt.title}
                      className="size-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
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
                    <div className="truncate text-[11px] font-semibold text-white">{opt.title}</div>
                    <div className="mt-0.5 line-clamp-1 text-[10px] text-muted/75">{opt.prompt}</div>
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
            <span>Show more (generate 2 new)</span>
          </button>
        </>
      ) : null}
    </div>
  )
}
