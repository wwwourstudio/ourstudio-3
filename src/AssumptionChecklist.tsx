import { useEffect, useState } from 'react'
import { Check, ChevronDown, ChevronLeft, PenLine } from 'lucide-react'
import { submittedAnswerLabel } from './implementationPlanArtifact'

export type AssumptionItem = {
  question: string
  options: string[]
  answered?: string
  isCustom?: boolean
  depNodeId?: string
  detail?: string
}

export function AssumptionChecklist({
  items,
  disabled,
  submitted = false,
  allowSkip = true,
  recommendFirst = true,
  headingLabel,
  submitLabel = 'Generate Plan',
  onAnswer,
  onSubmit,
  onEdit,
  onShowMap,
}: {
  items: AssumptionItem[]
  disabled?: boolean
  submitted?: boolean
  allowSkip?: boolean
  recommendFirst?: boolean
  headingLabel?: string
  submitLabel?: string
  onAnswer: (qIndex: number, option: string, isCustom?: boolean) => void
  onSubmit: () => void
  onEdit?: () => void
  onShowMap?: (depNodeId?: string) => void
}) {
  const [summaryOpen, setSummaryOpen] = useState(false)
  const [submittedOpen, setSubmittedOpen] = useState(true)
  const [stepIdx, setStepIdx] = useState(() => {
    const firstOpen = items.findIndex(item => !item.answered?.trim())
    return firstOpen >= 0 ? firstOpen : 0
  })
  const [openCustom, setOpenCustom] = useState(false)
  const [customDraft, setCustomDraft] = useState('')

  useEffect(() => {
    setStepIdx(prev => Math.max(0, Math.min(items.length - 1, prev)))
  }, [items.length])

  useEffect(() => {
    setOpenCustom(false)
    const item = items[Math.max(0, Math.min(items.length - 1, stepIdx))]
    setCustomDraft(item && item.options.length === 0 && item.answered !== 'Skipped' ? item.answered ?? '' : '')
  }, [stepIdx, items[stepIdx]?.question])

  if (!items.length) return null

  if (submitted) return (
    <section aria-label="Submitted questionnaire" className="mt-3 rounded-xl border border-white/[0.09] bg-white/[0.025] p-3">
      <div className="flex items-center justify-between gap-2">
        <button type="button" aria-expanded={submittedOpen} onClick={() => setSubmittedOpen(value => !value)} className="flex min-h-9 min-w-0 items-center gap-1.5 text-left text-[11px] font-medium text-muted hover:text-white focus-visible:outline-2 focus-visible:outline-white">
          Asked {items.length} question{items.length === 1 ? '' : 's'} <ChevronDown aria-hidden="true" className={`size-3 shrink-0 ${submittedOpen ? 'rotate-180' : ''}`} />
        </button>
        {onEdit && <button type="button" disabled={disabled} onClick={onEdit} className="min-h-9 shrink-0 rounded-md px-2 text-[11px] font-medium text-white/85 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40">Edit answers</button>}
      </div>
      {submittedOpen && <dl className="space-y-3">
        {items.map((item, index) => <div key={index} className="border-l-2 border-white/15 pl-3 break-words">
          <dt className="text-[11px] leading-relaxed text-muted">{item.question}</dt>
          <dd className="mt-1 whitespace-pre-wrap text-[12px] font-medium text-white/90">{submittedAnswerLabel(item.answered, !allowSkip)}</dd>
        </div>)}
      </dl>}
    </section>
  )

  const safeIdx = Math.max(0, Math.min(items.length - 1, stepIdx))
  const currentItem = items[safeIdx]
  const directInput = currentItem.options.length === 0
  const resolvedCount = items.filter(item => Boolean(item.answered?.trim()) && (allowSkip || item.answered !== 'Skipped')).length
  const allResolved = resolvedCount === items.length
  const isFirst = safeIdx === 0
  const isLast = safeIdx === items.length - 1

  const isAnswered = Boolean(currentItem.answered?.trim()) && (allowSkip || currentItem.answered !== 'Skipped')
  const isSkipped = currentItem.answered === 'Skipped'
  const presetMatched = currentItem.options.includes(currentItem.answered ?? '')
  const showCustomValue = isAnswered && !isSkipped && (currentItem.isCustom || !presetMatched)

  function advanceFrom(index: number) {
    if (index < items.length - 1) {
      setStepIdx(index + 1)
    }
  }

  function handlePick(opt: string) {
    setOpenCustom(false)
    onAnswer(safeIdx, opt, false)
    if (!isLast) advanceFrom(safeIdx)
  }

  function handleSkip() {
    setOpenCustom(false)
    onAnswer(safeIdx, 'Skipped', false)
    if (!isLast) advanceFrom(safeIdx)
  }

  function saveCustom() {
    const text = customDraft.trim()
    if (!text) return
    onAnswer(safeIdx, text, true)
    setOpenCustom(false)
    setCustomDraft(directInput && isLast ? text : '')
    if (!isLast) advanceFrom(safeIdx)
  }

  return (
    <div className="os-fade-up mt-3 space-y-1.5">
      <div className="flex items-center justify-between gap-2 px-0.5 text-[11px] text-muted/80">
        <button
          type="button"
          onClick={() => setSummaryOpen(open => !open)}
          aria-expanded={summaryOpen}
          className="group inline-flex min-w-0 items-center gap-1.5 text-left transition-colors hover:text-white"
        >
          <span className="truncate font-medium">
            {submitted
              ? `${items.length} answer${items.length === 1 ? '' : 's'} submitted`
              : allResolved
                ? `All ${items.length} done`
                : `${headingLabel || 'Questions'} · ${safeIdx + 1}/${items.length}`}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`size-3 shrink-0 text-muted/55 transition-transform duration-150 ${summaryOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {!submitted && (
          <div className="flex shrink-0 items-center gap-1" aria-label={`Question ${safeIdx + 1} of ${items.length}`}>
            {items.map((item, i) => {
              const active = i === safeIdx
              const done = Boolean(item.answered?.trim())
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={`Go to question ${i + 1}`}
                  onClick={() => setStepIdx(i)}
                  aria-current={active ? 'step' : undefined}
                  className="grid size-6 shrink-0 place-items-center rounded"
                >
                  <span aria-hidden="true" className={`h-1.5 rounded-full transition-all duration-150 ${
                    active ? 'w-3.5 bg-white' : done ? 'w-1.5 bg-white/45' : 'w-1.5 bg-white/15'
                  }`} />
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          summaryOpen ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-1 pb-1 pl-0.5 text-[11px] leading-relaxed text-muted/75">
            {items.map((item, i) => (
              <p key={i}>
                <span className="text-muted/55">{i + 1}.</span>{' '}
                <span className="text-muted/65">{item.question}</span>{' '}
                <span aria-hidden="true" className="text-muted/40">→</span>{' '}
                <span className={item.answered && item.answered !== 'Skipped' ? 'font-medium text-white/90' : 'italic text-muted/50'}>
                  {item.answered || 'Pending'}
                </span>
              </p>
            ))}
          </div>
        </div>
      </div>

      {!submitted ? (
        <div className="relative overflow-hidden rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.09]">
          <div className="space-y-2.5 px-3.5 py-3">
            <div className="flex items-start gap-2.5 text-[12px]">
              {isAnswered ? (
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-white/[0.12] text-white"
                >
                  <Check className="size-2.5 stroke-[2.8]" />
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex size-4 shrink-0 rounded-full ring-1 ring-white/25"
                />
              )}
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-medium leading-snug text-white">
                    {currentItem.question}
                  </span>
                  {onShowMap && currentItem.depNodeId && (
                    <button
                      type="button"
                      onClick={() => onShowMap(currentItem.depNodeId)}
                      className="shrink-0 text-[10px] font-medium text-muted/60 transition-colors hover:text-white"
                    >
                      Map
                    </button>
                  )}
                </div>

                {!directInput && <div className="flex flex-wrap gap-1.5">
                  {currentItem.options.map((opt, optIdx) => {
                    const picked = currentItem.answered === opt && !showCustomValue
                    const isSuggested = recommendFirst && optIdx === 0
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={disabled}
                        onClick={() => handlePick(opt)}
                        className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                          picked
                            ? 'bg-white/[0.15] text-white ring-1 ring-white/25'
                            : isSuggested && !isAnswered
                              ? 'bg-white/[0.07] text-white/90 ring-1 ring-white/[0.14] hover:bg-white/[0.12] hover:text-white'
                              : 'bg-white/[0.04] text-muted ring-1 ring-white/[0.08] hover:bg-white/[0.1] hover:text-white'
                        }`}
                      >
                        <span>{opt}</span>
                        {isSuggested && (
                          <span className="text-[9.5px] font-normal text-muted/70">
                            Suggested
                          </span>
                        )}
                      </button>
                    )
                  })}
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setCustomDraft(showCustomValue ? currentItem.answered ?? '' : '')
                      setOpenCustom(prev => !prev)
                    }}
                    className={`inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                      openCustom || showCustomValue
                        ? 'bg-white/[0.14] text-white ring-1 ring-white/30'
                        : 'bg-transparent text-muted/80 ring-1 ring-white/[0.08] hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    <PenLine className="size-3" />
                    <span>{showCustomValue ? currentItem.answered : 'Other'}</span>
                  </button>
                </div>}

                {(openCustom || directInput) && (
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <input
                      type="text"
                      autoFocus={!directInput}
                      aria-label="Your answer"
                      disabled={disabled}
                      value={customDraft}
                      onChange={e => setCustomDraft(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                          e.preventDefault()
                          saveCustom()
                        } else if (e.key === 'Escape') {
                          setOpenCustom(false)
                        }
                      }}
                      placeholder="Write your own answer…"
                      className="min-w-0 min-h-10 flex-1 rounded-lg border border-line bg-shell px-2.5 py-1.5 text-[11px] text-white placeholder:text-muted/50 focus:border-white/45 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={disabled || !customDraft.trim()}
                      onClick={saveCustom}
                      className="min-h-10 shrink-0 rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold text-black transition-opacity hover:bg-white/90 disabled:opacity-40"
                    >
                      Save
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] px-3 py-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={disabled || isFirst}
                onClick={() => setStepIdx(i => Math.max(0, i - 1))}
                className="inline-flex h-6 items-center gap-0.5 rounded-md px-1.5 text-[11px] text-muted/80 transition-colors hover:bg-white/[0.07] hover:text-white disabled:opacity-30"
              >
                <ChevronLeft className="size-3" />
                <span>Back</span>
              </button>
              {allowSkip && <button
                type="button"
                disabled={disabled}
                onClick={handleSkip}
                className="inline-flex h-6 items-center rounded-md px-2 text-[11px] text-muted/70 transition-colors hover:bg-white/[0.07] hover:text-white disabled:opacity-35"
              >
                {isSkipped ? 'Skipped' : 'Skip'}
              </button>}
            </div>

            {allResolved ? (
              <button
                type="button"
                disabled={disabled}
                onClick={onSubmit}
                className="min-h-9 rounded-lg bg-white px-3 py-1 text-xs font-semibold text-black transition-opacity hover:bg-white/90 disabled:opacity-40"
              >
                {submitLabel}
              </button>
            ) : !isLast && isAnswered ? (
              <button
                type="button"
                disabled={disabled}
                onClick={() => advanceFrom(safeIdx)}
                className="rounded-lg bg-white/[0.1] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-white/[0.16] disabled:opacity-40"
              >
                Next
              </button>
            ) : (
              <span className="text-[10.5px] tabular-nums text-muted/55">
                {resolvedCount}/{items.length} done
              </span>
            )}
          </div>
        </div>
      ) : (
        onEdit && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.03] px-3.5 py-2 text-[11px] text-muted ring-1 ring-white/[0.07]">
            <span className="truncate">
              {items.map(i => i.answered).filter(Boolean).join(' · ')}
            </span>
            <button
              type="button"
              disabled={disabled}
              onClick={onEdit}
              className="shrink-0 font-medium text-white/85 transition-colors hover:text-white disabled:opacity-40"
            >
              Edit
            </button>
          </div>
        )
      )}
    </div>
  )
}
