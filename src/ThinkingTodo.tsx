import { useState } from 'react'

export type TodoStepStatus = 'pending' | 'in_progress' | 'done'

export type TodoRunState = {
  phaseLabel: string
  elapsedMs: number
  running: boolean
  steps: Array<{ label: string; status: TodoStepStatus }>
  thoughts: string[]
}

export function ThinkingTodo({ run }: { run: TodoRunState }) {
  const [expanded, setExpanded] = useState(false)
  const seconds = (run.elapsedMs / 1000).toFixed(1)

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setExpanded(open => !open)}
        aria-expanded={expanded}
        className="group flex w-full items-center justify-between gap-2 rounded-lg px-0.5 py-0.5 text-left text-[11px] text-muted/75 transition-colors duration-150 hover:text-white"
      >
        <span className="inline-flex min-w-0 items-center gap-1.5 tabular-nums">
          <svg
            aria-hidden="true"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`shrink-0 ${run.running ? 'text-white/90 animate-pulse' : 'text-muted/70'}`}
          >
            <path d="M9.5 18v2.5h5V18" />
            <path d="M12 3a6 6 0 0 0-3.8 10.6c.7.6 1.3 1.5 1.3 2.4h5c0-.9.6-1.8 1.3-2.4A6 6 0 0 0 12 3Z" />
          </svg>
          <span className="font-medium text-muted/80 group-hover:text-white">OurStudio</span>
          <span aria-hidden="true" className="text-muted/45">·</span>
          <span
            className={`truncate ${
              run.running
                ? 'bg-linear-to-r from-white/55 via-white to-white/55 bg-clip-text font-medium text-transparent'
                : 'text-muted/65'
            }`}
          >
            {run.running ? `${seconds}s · ${run.phaseLabel}` : `${seconds}s`}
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
          className={`shrink-0 text-muted/55 transition-transform duration-150 group-hover:text-muted ${expanded ? 'rotate-180' : ''}`}
        >
          <path d="m7 10 5 5 5-5" />
        </svg>
      </button>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-1.5 pb-1 pl-6 text-[11px] leading-relaxed text-muted/70">
            {run.thoughts.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.09]">
        <ul className="divide-y divide-white/[0.05] px-3.5 py-1.5" aria-label="Task progress">
          {run.steps.map((step, index) => (
            <li key={index} className="flex items-center gap-2.5 py-2 text-[12px]">
              {step.status === 'in_progress' && (
                <span aria-hidden="true" className="relative inline-flex size-4 shrink-0 items-center justify-center">
                  <svg className="size-4 animate-spin" viewBox="0 0 20 20" fill="none">
                    <defs>
                      <linearGradient id={`os-spin-${index}`} x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="rgba(255,255,255,0.2)" />
                        <stop offset="50%" stopColor="rgba(255,255,255,0.65)" />
                        <stop offset="100%" stopColor="#ffffff" />
                      </linearGradient>
                    </defs>
                    <circle cx="10" cy="10" r="7.5" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
                    <path
                      d="M10 2.5a7.5 7.5 0 0 1 7.5 7.5"
                      stroke={`url(#os-spin-${index})`}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              )}
              {step.status === 'done' && (
                <span
                  aria-hidden="true"
                  className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-white/[0.12] text-white"
                >
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 12 4 4L19 6" />
                  </svg>
                </span>
              )}
              {step.status === 'pending' && (
                <span
                  aria-hidden="true"
                  className="inline-flex size-4 shrink-0 rounded-full ring-1 ring-white/25"
                />
              )}
              <span
                className={`min-w-0 truncate transition-colors duration-150 ${
                  step.status === 'in_progress'
                    ? 'font-medium text-white'
                    : step.status === 'done'
                      ? 'text-muted/85'
                      : 'text-muted/50'
                }`}
              >
                {step.label}
              </span>
            </li>
          ))}
        </ul>

        {run.running && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -bottom-3 h-6 opacity-50 blur-md"
            style={{
              background:
                'linear-gradient(90deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.42) 50%, rgba(255,255,255,0.08) 100%)',
            }}
          />
        )}
      </div>
    </div>
  )
}
