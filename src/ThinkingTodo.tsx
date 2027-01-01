import { useEffect, useState, type ReactNode } from 'react'
import { AlertCircle, Check, ChevronDown, Clock, RotateCcw } from 'lucide-react'
import type { TodoStepItem, TodoStepStatus } from './builderData'

export type { TodoStepStatus }

export type TodoRunState = {
  phaseLabel: string
  elapsedMs?: number
  startedAt?: number
  running: boolean
  failed?: boolean
  stopped?: boolean
  steps: TodoStepItem[]
  thoughts: string[]
}

function formatSeconds(ms: number) {
  return `${(Math.max(0, ms) / 1000).toFixed(1)}s`
}

export function ThinkingTodo({
  run,
  onRetry,
  retryDisabled = false,
  stepDetails,
}: {
  run: TodoRunState
  onRetry?: () => void
  retryDisabled?: boolean
  stepDetails?: (step:TodoStepItem,index:number) => ReactNode
}) {
  const [expanded, setExpanded] = useState(Boolean(run.failed))
  const [liveElapsed, setLiveElapsed] = useState<number|undefined>(run.elapsedMs)
  const doneCount = run.steps.filter(s => s.status === 'done').length
  const totalCount = run.steps.length
  const hasFailure = Boolean(run.failed || run.steps.some(s => s.status === 'failed'))
  const hasWaiting = !run.running && !hasFailure && !run.stopped && run.steps.some(s => s.status === 'waiting')

  useEffect(() => {
    if (!run.running || typeof run.startedAt!=='number'||!Number.isFinite(run.startedAt)||run.startedAt<0||run.startedAt>performance.now()) {
      setLiveElapsed(run.elapsedMs)
      return
    }
    const base=run.startedAt
    setLiveElapsed(performance.now() - base)
    const timer = window.setInterval(() => {
      setLiveElapsed(performance.now() - base)
    }, 250)
    return () => window.clearInterval(timer)
  }, [run.running, run.startedAt, run.elapsedMs])

  useEffect(() => {
    if (hasFailure) {
      setExpanded(true)
    }
  }, [hasFailure])

  const elapsed=run.running?liveElapsed:run.elapsedMs
  const seconds=typeof elapsed==='number'&&Number.isFinite(elapsed)?formatSeconds(elapsed)+' · ':''
  const hasDetails = run.thoughts.length > 0 || run.steps.some(s => Boolean(s.detail || s.error))

  const statusText = run.running
    ? `${seconds}${doneCount}/${totalCount} · ${run.phaseLabel}`
    : run.stopped
      ? `${seconds}Stopped`
      : hasFailure
        ? `${seconds}Failed`
        : hasWaiting
          ? `${seconds}Waiting for input`
          : `${seconds}${doneCount}/${totalCount} done`

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => hasDetails && setExpanded(open => !open)}
        aria-expanded={expanded}
        className="group flex w-full items-center justify-between gap-2 rounded-lg px-0.5 py-0.5 text-left text-[11px] text-muted/80 transition-colors duration-150 hover:text-white"
      >
        <span className="inline-flex min-w-0 items-center gap-1.5 tabular-nums">
          {hasFailure ? (
            <AlertCircle className="size-3.5 shrink-0 text-red-400" aria-hidden="true" />
          ) : (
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
          )}
          <span className="font-medium text-muted/85 group-hover:text-white">OurStudio</span>
          <span aria-hidden="true" className="text-muted/40">·</span>
          <span
            className={`truncate ${
              hasFailure
                ? 'font-medium text-red-300'
                : run.running
                  ? 'font-medium text-white'
                  : 'text-muted/70'
            }`}
          >
            {statusText}
          </span>
        </span>
        {hasDetails && (
          <ChevronDown
            aria-hidden="true"
            className={`size-3.5 shrink-0 text-muted/55 transition-transform duration-150 group-hover:text-muted ${expanded ? 'rotate-180' : ''}`}
          />
        )}
      </button>

      {hasDetails && (
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
            expanded ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="space-y-1.5 pb-1 pl-5 text-[11px] leading-relaxed text-muted/75">
              {run.thoughts.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className={`relative overflow-hidden rounded-2xl bg-white/[0.03] ring-1 ${hasFailure ? 'ring-red-400/25' : 'ring-white/[0.09]'}`}>
        <ul className="divide-y divide-white/[0.05] px-3.5 py-1" aria-label="Task progress">
          {run.steps.map((step, index) => {
            const details=stepDetails?.(step,index)
            const row=<div className="flex items-start gap-2.5">
                {step.status === 'in_progress' && (
                  <span aria-hidden="true" className="relative mt-0.5 inline-flex size-4 shrink-0 items-center justify-center">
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
                    className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-white/[0.12] text-white"
                  >
                    <Check className="size-2.5 stroke-[2.8]" />
                  </span>
                )}
                {step.status === 'waiting' && (
                  <span
                    aria-hidden="true"
                    className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full text-muted ring-1 ring-white/25"
                  >
                    <Clock className="size-2.5" />
                  </span>
                )}
                {step.status === 'failed' && (
                  <span
                    aria-hidden="true"
                    className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-red-500/15 text-red-400 ring-1 ring-red-400/35"
                  >
                    <AlertCircle className="size-2.5" />
                  </span>
                )}
                {step.status === 'pending' && (
                  <span
                    aria-hidden="true"
                    className="mt-0.5 inline-flex size-4 shrink-0 rounded-full ring-1 ring-white/20"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={`min-w-0 leading-snug transition-colors duration-150 ${
                        step.status === 'in_progress'
                          ? 'font-medium text-white'
                          : step.status === 'failed'
                            ? 'font-medium text-red-200'
                            : step.status === 'done'
                              ? 'text-muted/85'
                              : step.status === 'waiting'
                                ? 'text-white/80'
                                : 'text-muted/50'
                      }`}
                    >
                      {step.label}
                    </span>
                    <span className="shrink-0 text-[10px] text-muted/50 tabular-nums">
                      {step.status === 'failed'
                        ? 'Failed'
                        : step.status === 'waiting'
                          ? 'Waiting'
                          : typeof step.durationMs === 'number'
                            ? formatSeconds(step.durationMs)
                            : step.status === 'in_progress'
                              ? 'Running'
                              : ''}
                    </span>
                  </div>
                  {(step.error || ((details || expanded || step.status === 'in_progress' || step.status === 'waiting') && step.detail)) && (
                    <p
                      className={`mt-1 text-[11px] leading-relaxed ${
                        step.error ? 'text-red-300/90' : 'text-muted/65'
                      }`}
                    >
                      {step.error || step.detail}
                    </p>
                  )}
                </div>
                {details&&<ChevronDown aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none"/>}
              </div>
            return <li key={index} className="py-2 text-[12px]">{details?<details className="group min-w-0"><summary className="list-none cursor-pointer rounded focus-visible:outline focus-visible:outline-white [&::-webkit-details-marker]:hidden">{row}</summary><div className="min-w-0 pt-2">{details}</div></details>:row}</li>
          })}
        </ul>

        {(hasFailure || run.stopped) && onRetry && (
          <div className={`flex items-center justify-between gap-2 border-t border-white/[0.06] px-3.5 py-2 ${hasFailure ? 'bg-red-500/[0.05]' : 'bg-white/[0.02]'}`}>
            <span className={`text-[11px] ${hasFailure ? 'text-red-200/85' : 'text-muted/80'}`}>
              {hasFailure ? 'Step failed — retry without losing your context' : 'Stopped before finishing — retry anytime'}
            </span>
            <button
              type="button"
              disabled={retryDisabled}
              onClick={onRetry}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-black transition-opacity hover:bg-white/90 disabled:opacity-50"
            >
              <RotateCcw className="size-3" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {run.running && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -bottom-3 h-6 opacity-40 blur-md"
            style={{
              background:
                'linear-gradient(90deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.36) 50%, rgba(255,255,255,0.06) 100%)',
            }}
          />
        )}
      </div>
    </div>
  )
}
