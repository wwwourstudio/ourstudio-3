import { useState } from 'react'

export type AssumptionItem = {
  question: string
  options: string[]
  answered?: string
  depNodeId?: string
  detail?: string
}

export function AssumptionChecklist({
  items,
  disabled,
  onAnswer,
  onShowMap,
}: {
  items: AssumptionItem[]
  disabled?: boolean
  onAnswer: (qIndex: number, option: string) => void
  onShowMap?: (depNodeId?: string) => void
}) {
  const [detailsOpen, setDetailsOpen] = useState(false)
  if (!items.length) return null

  const resolvedCount = items.filter(item => Boolean(item.answered)).length
  const allResolved = resolvedCount === items.length

  return (
    <div className="os-fade-up mt-3 space-y-2">
      <button
        type="button"
        onClick={() => setDetailsOpen(open => !open)}
        aria-expanded={detailsOpen}
        className="group flex w-full items-center justify-between gap-2 rounded-lg px-0.5 py-0.5 text-left text-[12px] text-muted/85 transition-colors duration-150 hover:text-white"
      >
        <span className="inline-flex min-w-0 items-center gap-2">
          <svg
            aria-hidden="true"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`shrink-0 ${allResolved ? 'text-muted/65' : 'text-white/85'}`}
          >
            <path d="M6 3v12m12-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm12-12a9 9 0 0 1-9 9" />
          </svg>
          <span className="truncate font-medium">
            {allResolved
              ? `${items.length} assumption${items.length === 1 ? '' : 's'} resolved`
              : `${items.length - resolvedCount} dependency map assumption${items.length - resolvedCount === 1 ? '' : 's'}`}
          </span>
        </span>
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`shrink-0 text-muted/60 transition-transform duration-150 ${detailsOpen ? 'rotate-180' : ''}`}
        >
          <path d="m7 10 5 5 5-5" />
        </svg>
      </button>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          detailsOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-1 pb-1 pl-6 text-[11px] leading-relaxed text-muted/70">
            {items.map((item, i) => (
              <p key={i}>{item.detail || item.question}</p>
            ))}
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.09]">
        <ul className="divide-y divide-white/[0.05] px-3.5 py-1.5" aria-label="Dependency map assumptions">
          {items.map((item, qi) => {
            const done = Boolean(item.answered)
            return (
              <li key={qi} className="py-2.5">
                <div className="flex items-start gap-2.5 text-[12px]">
                  {done ? (
                    <span
                      aria-hidden="true"
                      className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-white/[0.12] text-white"
                    >
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m5 12 4 4L19 6" />
                      </svg>
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="mt-0.5 inline-flex size-4 shrink-0 rounded-full ring-1 ring-white/25"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className={`leading-snug ${done ? 'text-muted/75' : 'font-medium text-white'}`}>
                        {item.question}
                      </span>
                      {onShowMap && item.depNodeId && (
                        <button
                          type="button"
                          onClick={() => onShowMap(item.depNodeId)}
                          className="shrink-0 text-[10px] font-medium text-muted/65 transition-colors hover:text-white"
                        >
                          Show map
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {item.options.map(opt => {
                        const picked = item.answered === opt
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={disabled}
                            onClick={() => onAnswer(qi, opt)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors disabled:opacity-50 ${
                              picked
                                ? 'bg-white/[0.14] text-white ring-1 ring-white/30'
                                : 'bg-white/[0.04] text-muted ring-1 ring-white/[0.08] hover:bg-white/[0.1] hover:text-white'
                            }`}
                          >
                            {opt}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
