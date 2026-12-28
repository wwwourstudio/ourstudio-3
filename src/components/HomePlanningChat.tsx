import type { Message, RetryAction } from '../builderData'
import { AssumptionChecklist } from '../AssumptionChecklist'
import { graphTimelineBlocked, readSavedTimeline, type GraphTimelineSnapshot } from '../dependencyTimeline'
import { DependencyGraphTimeline } from './DependencyGraphTimeline'
import { ImplementationPlanCard } from './ImplementationPlanCard'

export function HomePlanningChat({ initialPrompt, messages, current, onAnswer, onSubmitAnswers, onEditAnswers, onRetry, onResumeRequest, onStop, onOpenEditor, onStartOver }: {
  initialPrompt: string
  messages: Message[]
  current?: GraphTimelineSnapshot
  onAnswer: (messageIndex: number, questionIndex: number, answer: string, isCustom?: boolean) => void
  onSubmitAnswers: (messageIndex: number) => void
  onEditAnswers: (messageIndex: number) => void
  onRetry: (action: RetryAction) => void
  onResumeRequest: () => void
  onStop: () => void
  onOpenEditor: () => void
  onStartOver: () => void
}) {
  const latest = messages.at(-1)
  const snapshot = current ?? readSavedTimeline(latest?.dependencyTimeline) ?? graphTimelineBlocked('stopped')
  const ready = snapshot.state === 'plan-ready'
  const canOpenManual = !current && (snapshot.state === 'blocked' || snapshot.state === 'stopped' || snapshot.state === 'unverified')
  return (
    <section aria-label="Initial project chat" className="flex max-h-[calc(100dvh-12rem)] w-full flex-col gap-3 overflow-y-auto rounded-2xl border border-white/15 bg-[#181818]/95 p-4 shadow-[0_20px_70px_#0007] sm:p-5">
      <div className="ml-auto max-w-[85%] whitespace-pre-wrap rounded-xl rounded-tr-sm bg-white/[0.08] px-3 py-2.5 text-sm leading-relaxed text-white/90 break-words">{initialPrompt}</div>
      <div className="space-y-3" aria-label="Planning conversation">
        <DependencyGraphTimeline snapshot={snapshot} />
        {messages.map((message, index) => (
          <div key={index} className="space-y-1.5 text-sm leading-relaxed text-white/80">
            {message.reply && <p>{message.reply}</p>}
            {message.implementationPlan && <ImplementationPlanCard artifact={message.implementationPlan} messageState={readSavedTimeline(message.dependencyTimeline)?.state ?? 'unverified'} />}
            {message.clarifyingQuestions && message.clarifyingQuestions.length > 0 && (
              <AssumptionChecklist
                key={index}
                items={message.clarifyingQuestions}
                disabled={Boolean(current)}
                submitted={Boolean(message.clarifySubmitted)}
                headingLabel="Clarify the required details"
                submitLabel="Continue planning"
                allowSkip={false}
                recommendFirst={false}
                onAnswer={(qi, answer, custom) => onAnswer(index, qi, answer, custom)}
                onSubmit={() => onSubmitAnswers(index)}
                onEdit={index === messages.length - 1 ? () => onEditAnswers(index) : undefined}
              />
            )}
          </div>
        ))}
        {!current && !latest && <p className="text-xs text-white/65">The original request is saved. Resume planning when you're ready.</p>}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/[0.08] pt-3">
        <button type="button" onClick={onStartOver} className="mr-auto rounded-md px-2 py-2 text-xs text-white/65 hover:text-white focus-visible:outline focus-visible:outline-white">New project</button>
        {current && <button type="button" onClick={onStop} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-white">Stop</button>}
        {!current && !latest && <button type="button" onClick={onResumeRequest} className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-black">Resume planning</button>}
        {!current && latest?.todo?.retryAction && (snapshot.state === 'blocked' || snapshot.state === 'stopped') &&
          <button type="button" onClick={() => onRetry(latest.todo!.retryAction!)} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-white">Retry planning</button>}
        {ready && <button type="button" onClick={onOpenEditor} className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-black focus-visible:outline focus-visible:outline-white">Open editor</button>}
        {canOpenManual && <button type="button" onClick={onOpenEditor} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-white">Open manual editor</button>}
      </div>
    </section>
  )
}
