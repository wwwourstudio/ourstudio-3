import { useId, useRef } from 'react'
import { ChevronRight, FileText, X } from 'lucide-react'
import { readSavedImplementationPlan } from '../implementationPlanArtifact'

export function ImplementationPlanCard({ artifact, messageState, localBuildReady=false }: { artifact: unknown; messageState?: string; localBuildReady?: boolean }) {
  const plan = readSavedImplementationPlan(artifact)
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const labelId = useId()
  const docRef = useRef<HTMLDivElement>(null)
  if (!plan || (messageState !== undefined && plan.state !== messageState)) return null
  const ready = plan.state === 'plan-ready'
  const sections = [
    ['overview', 'Overview'],
    ['choices', 'Confirmed choices'],
    ['questions', 'Outstanding questions'],
    ['verification', 'Verification & next steps'],
  ] as const
  function close() {
    dialog.current?.close()
  }
  function jumpTo(id:string){
    const section=docRef.current?.querySelector<HTMLElement>(`[data-plan-section="${id}"]`)
    const heading=section?.querySelector<HTMLElement>('h1,h2')
    if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
    section?.scrollIntoView({block:'start'})
  }
  return <>
    <button type="button" ref={trigger} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()} className="flex min-h-12 w-full items-center gap-2.5 rounded-xl border border-line bg-raised px-3 py-2 text-left text-white hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-white">
      <FileText size={17} className="shrink-0 text-muted" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium">Implementation plan</span>
        <span className="block text-[10px] text-muted">{ready ? localBuildReady ? 'Ready for draft approval' : 'Advisory plan ready' : 'Needs required answers'}</span>
      </span>
      <ChevronRight className="shrink-0 text-muted" size={16} aria-hidden="true" />
    </button>
    <dialog ref={dialog} aria-labelledby={labelId} onClose={() => trigger.current?.focus()} className="fixed m-auto h-dvh w-screen max-h-dvh max-w-none overflow-hidden border-0 bg-[#181818] p-0 text-white backdrop:bg-black/70 sm:h-[min(88dvh,840px)] sm:w-[min(94vw,1020px)] sm:rounded-2xl sm:border sm:border-white/[0.14] sm:shadow-2xl">
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
          <span className="flex min-w-0 items-center gap-2 text-sm font-medium"><FileText size={16} aria-hidden="true" /> <span className="hidden sm:inline">Artifacts /</span> Implementation plan</span>
          <button type="button" autoFocus onClick={close} aria-label="Close implementation plan" className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg border border-white/10 px-3 text-xs text-white/80 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"><X size={14} aria-hidden="true" /> <span>Close</span></button>
        </div>
        <div ref={docRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto grid max-w-5xl gap-7 px-5 py-7 sm:px-7 lg:grid-cols-[minmax(0,1fr)_190px] lg:gap-12 lg:px-12 lg:py-10">
            <nav aria-label="Implementation plan contents" className="order-0 hidden min-w-0 lg:sticky lg:top-0 lg:order-2 lg:block lg:self-start">
              <h2 className="mb-2 text-xs font-semibold text-muted">Contents</h2>
              <ul className="flex flex-col gap-2">
                {sections.map(([id, text]) => <li key={id}>
                  <button type="button" onClick={()=>jumpTo(id)} className="rounded-md px-2 py-2 text-left text-xs leading-relaxed text-muted hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-white">{text}</button>
                </li>)}
              </ul>
            </nav>
            <details className="order-0 min-w-0 rounded-lg border border-white/10 px-3 py-2 lg:hidden">
              <summary className="cursor-pointer text-xs font-medium text-muted focus-visible:outline focus-visible:outline-white">Contents</summary>
              <nav aria-label="Implementation plan contents" className="mt-1">
                <ul className="flex flex-wrap gap-1">
                  {sections.map(([id,text])=><li key={id}><button type="button" onClick={event=>{const toc=event.currentTarget.closest('details');if(toc)toc.open=false;jumpTo(id)}} className="rounded-md px-2 py-2 text-left text-xs text-muted hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-white">{text}</button></li>)}
                </ul>
              </nav>
            </details>
            <article className="order-1 min-w-0 space-y-8 break-words">
              <section data-plan-section="overview" className="scroll-mt-3 space-y-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">Recorded advisory plan</p>
                <h1 id={labelId} className="text-3xl font-semibold tracking-tight sm:text-4xl">Implementation plan</h1>
                <p className="text-sm font-medium text-white/85">{ready ? localBuildReady ? 'Required inputs accepted · draft approval available' : 'Required inputs accepted · advisory only' : 'Required inputs still missing'}</p>
                <p className="whitespace-pre-wrap text-sm leading-7 text-white/75">{plan.summary}</p>
              </section>
              <section data-plan-section="choices" className="scroll-mt-3 space-y-3">
                <h2 className="text-xl font-semibold">Confirmed choices</h2>
                <p className="text-xs leading-relaxed text-muted">Your submitted choices accepted at this planning stage; business facts have not been independently verified.</p>
                {plan.decisions.length ? <dl className="divide-y divide-white/10 rounded-xl border border-white/10 bg-white/[0.025] px-4">{plan.decisions.map(decision => <div key={decision.question} className="border-l-2 border-white/15 pl-3 py-3">
                  <dt className="text-xs leading-relaxed text-muted">{decision.question}</dt>
                  <dd className="mt-1 whitespace-pre-wrap text-sm font-medium text-white">{decision.answer}</dd>
                </div>)}</dl> : <p className="text-sm text-muted">No choices accepted at this stage.</p>}
              </section>
              <section data-plan-section="questions" className="scroll-mt-3 space-y-3">
                <h2 className="text-xl font-semibold">Outstanding questions</h2>
                {plan.questions.length ? <ul className="space-y-2 rounded-xl border border-white/10 p-4 text-sm text-white/80">{plan.questions.map(question => <li key={question} className="border-l-2 border-white/25 pl-3 leading-relaxed">{question} <span className="block text-xs text-muted">Required · open in chat to answer</span></li>)}</ul> : <p className="text-sm text-muted">No unanswered required fields in this advisory response.</p>}
              </section>
              <section data-plan-section="verification" className="scroll-mt-3 space-y-3 pb-5">
                <h2 className="text-xl font-semibold">Verification &amp; next steps</h2>
                <ul className="divide-y divide-white/10 rounded-xl border border-white/10 text-sm">
                  {['Scope','Required answers','Advisory plan','General generation'].map((label,index) => <li key={label} className="flex items-center justify-between gap-3 px-4 py-3"><span>{label}</span><span className="shrink-0 text-right text-xs text-muted">{{complete:'Checked',waiting:'Needs answer',pending:'Not checked',unavailable:'Unavailable',working:'Checking'}[plan.timeline.steps[index]]}</span></li>)}
                  {localBuildReady&&<li className="flex items-center justify-between gap-3 px-4 py-3"><span>Bounded local draft</span><span className="shrink-0 text-right text-xs text-muted">Awaiting approval</span></li>}
                </ul>
                <p className="text-sm leading-relaxed text-muted">{localBuildReady?'Return to chat to approve the bounded local draft compiler. This does not verify business facts, qualify general generation, connect endpoints or authorize publication.':'Even when the advisory plan is ready, generation, responsive checks, endpoint validation and publication require separate qualification. No site has been built by this plan.'}</p>
              </section>
            </article>
          </div>
        </div>
        <div className="shrink-0 border-t border-white/10 px-4 py-3 sm:px-6">
          <button type="button" onClick={close} className="min-h-11 rounded-lg bg-white px-4 text-sm font-semibold text-black focus-visible:outline-2 focus-visible:outline-white">Back to chat</button>
        </div>
      </div>
    </dialog>
  </>
}
