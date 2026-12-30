import { useEffect, useState } from 'react'

export const ONBOARDING_TOUR_STORAGE_KEY = 'ourstudio.onboarding-tour.v1'

export type TourChapter = Readonly<{
  id: string
  title: string
  summary: string
  detail: string
}>

export const TOUR_CHAPTERS: readonly TourChapter[] = Object.freeze([
  {
    id: 'composer-drafts',
    title: 'Composer & starter drafts',
    summary: 'Describe a site or tap a draft-only suggestion pill to populate the composer without auto-sending.',
    detail: 'Each generated site begins with an A/B preview pair so you can compare direction before filling public details. Drag and drop images or video onto the composer to stage media safely.',
  },
  {
    id: 'live-preview-editing',
    title: 'Live preview & version control',
    summary: 'Switch between desktop, tablet, and mobile frames, toggle Edit mode to inspect elements, and undo or redo revisions.',
    detail: 'Every saved revision keeps its own history entry and snapshot. If you ever land on an earlier planning seed while a newer draft exists, a banner lets you jump straight back.',
  },
  {
    id: 'site-dna-motion',
    title: 'Site DNA & shared motion',
    summary: 'Adjust swatches, typography, button geometry, corners, and logo mark directly inside Site DNA.',
    detail: 'No mandatory setup questionnaire blocks your workspace. Both guest and verified owner saves verify exact revision integrity, while ambient animations run on a single visibility-aware frame scheduler.',
  },
  {
    id: 'dependency-map-instances',
    title: 'Dependency map & 1:1 Dojo/Neo pairs',
    summary: 'Open the diagnostics footer to inspect the dependency map, Axiom pins, and each site’s isolated Dojo + Neo pair.',
    detail: 'Every site receives one dedicated Dojo and one dedicated Neo binding alongside the host pair. Learned WASM/WebGPU bundles and external LLMs remain honestly unavailable until installed.',
  },
])

export type TourPersistence = {
  dismissed: boolean
  completed: boolean
  lastChapter: number
}

export function readTourPersistence(): TourPersistence {
  if (typeof window === 'undefined') return { dismissed: false, completed: false, lastChapter: 0 }
  try {
    const raw = window.localStorage.getItem(ONBOARDING_TOUR_STORAGE_KEY)
    if (!raw) return { dismissed: false, completed: false, lastChapter: 0 }
    const parsed = JSON.parse(raw) as Partial<TourPersistence>
    const lastChapter = typeof parsed.lastChapter === 'number' && parsed.lastChapter >= 0 && parsed.lastChapter < TOUR_CHAPTERS.length
      ? Math.floor(parsed.lastChapter)
      : 0
    return {
      dismissed: Boolean(parsed.dismissed),
      completed: Boolean(parsed.completed),
      lastChapter,
    }
  } catch {
    return { dismissed: false, completed: false, lastChapter: 0 }
  }
}

export function writeTourPersistence(next: TourPersistence) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(ONBOARDING_TOUR_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota errors safely.
  }
}

export function OnboardingTour({
  open,
  onClose,
}: {
  open: boolean
  onClose: (completed: boolean) => void
}) {
  const [step, setStep] = useState(() => readTourPersistence().lastChapter)

  useEffect(() => {
    if (!open) return
    const saved = readTourPersistence()
    setStep(saved.completed ? 0 : saved.lastChapter)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        writeTourPersistence({ dismissed: true, completed: false, lastChapter: step })
        onClose(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, step, onClose])

  if (!open) return null
  const chapter = TOUR_CHAPTERS[step] ?? TOUR_CHAPTERS[0]
  const isFirst = step === 0
  const isLast = step === TOUR_CHAPTERS.length - 1

  const go = (nextStep: number) => {
    const bounded = Math.max(0, Math.min(TOUR_CHAPTERS.length - 1, nextStep))
    setStep(bounded)
    writeTourPersistence({ dismissed: false, completed: false, lastChapter: bounded })
  }

  const skip = () => {
    writeTourPersistence({ dismissed: true, completed: false, lastChapter: step })
    onClose(false)
  }

  const finish = () => {
    writeTourPersistence({ dismissed: true, completed: true, lastChapter: TOUR_CHAPTERS.length - 1 })
    onClose(true)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ourstudio-tour-title"
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-3 backdrop-blur-[2px] sm:items-center sm:p-6"
      onClick={skip}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/15 bg-[#151518] p-5 text-ink shadow-[0_24px_70px_rgba(0,0,0,0.72)]"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] tracking-[0.16em] text-muted uppercase">
              Chapter {step + 1} of {TOUR_CHAPTERS.length}
            </p>
            <h2 id="ourstudio-tour-title" className="mt-1 text-base font-semibold text-white">
              {chapter.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={skip}
            className="min-h-8 rounded-md px-2 text-xs text-muted hover:bg-white/10 hover:text-white"
          >
            Skip
          </button>
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-white/90">{chapter.summary}</p>
        <p className="mt-2 text-xs leading-relaxed text-muted">{chapter.detail}</p>
        <div className="mt-4 flex items-center gap-1.5" aria-label="Tour progress">
          {TOUR_CHAPTERS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Go to chapter ${idx + 1}: ${item.title}`}
              aria-current={idx === step ? 'step' : undefined}
              onClick={() => go(idx)}
              className={`h-1.5 flex-1 rounded-full transition-colors ${idx === step ? 'bg-white' : idx < step ? 'bg-white/45' : 'bg-white/15 hover:bg-white/30'}`}
            />
          ))}
        </div>
        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => go(step - 1)}
            className="min-h-9 rounded-lg border border-line px-3 text-xs font-medium text-white/85 hover:bg-white/10 disabled:opacity-40"
          >
            Back
          </button>
          <div className="flex items-center gap-2">
            {isLast ? (
              <button
                type="button"
                onClick={finish}
                className="min-h-9 rounded-lg bg-white px-4 text-xs font-semibold text-black hover:bg-white/90"
              >
                Finish tour
              </button>
            ) : (
              <button
                type="button"
                onClick={() => go(step + 1)}
                className="min-h-9 rounded-lg bg-white px-4 text-xs font-semibold text-black hover:bg-white/90"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
