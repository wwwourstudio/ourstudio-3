import { useState, type ChangeEvent } from 'react'
import { ABCardShell, ABMiniCardRow } from './ABCardShell'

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
  onPreview?: (option: AiImageOption | null) => void
  onUploadFile: (file: File) => void
}) {
  const [hovered, setHovered] = useState<'A' | 'B' | null>(null)

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) onUploadFile(file)
  }

  function enter(key: 'A' | 'B', opt: AiImageOption) {
    setHovered(key)
    onPreview?.(opt)
  }

  function leave() {
    setHovered(null)
    onPreview?.(null)
  }

  return (
    <ABCardShell
      title={state.loading ? 'Images · Generating…' : 'Images · A / B'}
      ariaLabel={`Choose image for ${state.targetLabel}`}
      onLeavePreview={leave}
      headerAction={
        <label className="cursor-pointer rounded-md px-1.5 py-0.5 text-[10px] text-muted/75 transition-colors hover:bg-white/[0.08] hover:text-white">
          Upload
          <input type="file" accept="image/*" onChange={handleFile} className="sr-only" />
        </label>
      }
      footerActions={
        !state.loading && state.a && state.b ? (
          <button
            type="button"
            onClick={() => {
              leave()
              onShowMore()
            }}
            className="rounded-md px-1.5 py-0.5 text-[10px] text-muted/75 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            New 2
          </button>
        ) : undefined
      }
    >
      {state.loading ? (
        <>
          {(['A', 'B'] as const).map(key => (
            <div key={key} className="flex items-center gap-2.5 py-2 text-[12px]">
              <span className="inline-flex size-4 shrink-0 animate-pulse rounded-full ring-1 ring-white/20" />
              <div className="h-8 w-12 shrink-0 animate-pulse rounded-lg bg-white/[0.06]" />
              <span className="min-w-0 flex-1 text-muted/60">Generating {key}…</span>
              <span className="shrink-0 text-[10px] text-muted/45">{key}</span>
            </div>
          ))}
        </>
      ) : state.error ? (
        <div className="py-2.5 text-[11px] text-muted/85">
          <p>{state.error}</p>
          <div className="mt-2 flex gap-1.5">
            <button
              type="button"
              onClick={onRetry}
              className="rounded-md bg-white/[0.12] px-2.5 py-1 text-[10px] font-medium text-white hover:bg-white/[0.18]"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={onFallbackCurated}
              className="rounded-md px-2.5 py-1 text-[10px] text-muted/80 ring-1 ring-white/[0.12] hover:text-white"
            >
              Grades
            </button>
          </div>
        </div>
      ) : state.a && state.b ? (
        ([
          { key: 'A' as const, opt: state.a },
          { key: 'B' as const, opt: state.b },
        ]).map(({ key, opt }) => (
          <ABMiniCardRow
            key={`${state.batch}-${key}`}
            choice={key}
            title={opt.title}
            active={state.selected === key}
            previewing={hovered === key}
            visual={
              <div className="h-8 w-full overflow-hidden">
                <img src={opt.src} alt={opt.title} className="size-full object-cover" />
              </div>
            }
            onHoverStart={() => enter(key, opt)}
            onHoverEnd={leave}
            onSelect={() => {
              leave()
              onChoose(key, opt)
            }}
          />
        ))
      ) : null}
    </ABCardShell>
  )
}
