import { useState } from 'react'
import { Check, ChevronDown, FileText, X } from 'lucide-react'
import type { PlanReviewData } from './builderData'

export function PlanReviewCard({
  plan,
  disabled = false,
  onApprove,
  onAdjustAnswers,
  onDismiss,
}: {
  plan: PlanReviewData
  disabled?: boolean
  onApprove: () => void
  onAdjustAnswers?: () => void
  onDismiss: () => void
}) {
  const [expanded, setExpanded] = useState(plan.status === 'pending')

  const isPending = plan.status === 'pending'
  const isApproved = plan.status === 'approved'

  return (
    <div className="os-fade-up mt-3 overflow-hidden rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.1]">
      <div className="flex items-start justify-between gap-3 px-3.5 py-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            aria-hidden="true"
            className={`mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-md ${
              isApproved ? 'bg-white/[0.14] text-white' : 'bg-white/[0.06] text-white/85'
            }`}
          >
            {isApproved ? (
              <Check className="size-3 stroke-[2.6]" />
            ) : plan.status === 'dismissed' ? (
              <X className="size-3" />
            ) : (
              <FileText className="size-3" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h4 className="text-[12px] font-semibold text-white">{plan.title}</h4>
              <span className="text-[10px] text-muted/60">
                {isApproved ? 'Approved' : plan.status === 'dismissed' ? 'Dismissed' : 'Review plan'}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted/85">{plan.summary}</p>
          </div>
        </div>

        {!isPending && (
          <button
            type="button"
            onClick={() => setExpanded(open => !open)}
            aria-expanded={expanded}
            aria-label={expanded ? 'Collapse plan details' : 'Expand plan details'}
            className="shrink-0 rounded-md p-1 text-muted/60 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <ChevronDown className={`size-3.5 transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          isPending || expanded ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-3 border-t border-white/[0.06] px-3.5 py-3">
            {plan.decisions.length > 0 && (
              <div className="text-[11px] leading-relaxed text-muted/75">
                <span className="font-medium text-white/75">Confirmed: </span>
                {plan.decisions.map((d, i) => (
                  <span key={i}>
                    {i > 0 && <span aria-hidden="true" className="mx-1.5 text-muted/40">·</span>}
                    <span className="text-white/90">{d.answer}</span>
                  </span>
                ))}
              </div>
            )}

            {plan.scopeItems.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-white/75">What will be built</div>
                <ul className="divide-y divide-white/[0.05] rounded-xl bg-shell/40 px-3">
                  {plan.scopeItems.map((item, idx) => (
                    <li key={idx} className="py-2 text-[11px] leading-snug">
                      <span className="font-medium text-white">{item.label}</span>
                      <span aria-hidden="true" className="mx-1.5 text-muted/40">—</span>
                      <span className="text-muted/80">{item.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {plan.plannedSteps.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-white/75">Todo steps queued next</div>
                <ol className="space-y-1 text-[11px] text-muted/80 tabular-nums">
                  {plan.plannedSteps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-3 shrink-0 text-muted/50">{idx + 1}.</span>
                      <span className="leading-snug">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      </div>

      {isPending && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5">
          <div className="flex items-center gap-3">
            {onAdjustAnswers && (
              <button
                type="button"
                disabled={disabled}
                onClick={onAdjustAnswers}
                className="text-[11px] font-medium text-muted transition-colors hover:text-white disabled:opacity-40"
              >
                Adjust answers
              </button>
            )}
            <button
              type="button"
              disabled={disabled}
              onClick={onDismiss}
              className="text-[11px] text-muted/65 transition-colors hover:text-white disabled:opacity-40"
            >
              Dismiss
            </button>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={onApprove}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold text-black transition-opacity hover:bg-white/90 disabled:opacity-40"
          >
            <Check className="size-3 stroke-[2.6]" />
            <span>Approve &amp; Build</span>
          </button>
        </div>
      )}
    </div>
  )
}
