import { useEffect, useMemo, useState } from 'react'
import { VerifiedMotionPreview } from '../capabilities/verifiedMotion/VerifiedMotionPreview'
import {
  MOTION_IDS,
  prepareMotionDraft,
  relativeContrast,
  requestMotionDraft,
  type HexColor,
  type InkParameters,
  type KineticParameters,
  type LocalApproval,
  type MotionId,
  type MotionScope,
} from '../capabilities/verifiedMotion/registry'

type Props = {
  ownerScope: string
  projectId: string
  revision: number
  accent: string
  title?: string
}

const DEFAULT_INK_PALETTE: [HexColor, HexColor, HexColor, HexColor] = [
  '#111113',
  '#4f4f58',
  '#a1a1aa',
  '#f4f4f5',
]

const DEFAULT_KINETIC_WORDS: [string, string, string, string, string] = [
  'CRAFT',
  'MOTION',
  'WITH',
  'REAL',
  'CONTROL',
]

function sanitizeHex(value: unknown, fallback: HexColor): HexColor {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
    ? (value.toLowerCase() as HexColor)
    : fallback
}

function sanitizeScopeToken(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 128)
  return cleaned.length > 0 ? cleaned : fallback
}

/** Deterministic non-PII scope ID so raw account UIDs are never passed directly into preview scopes. */
function safeOwnerScopeId(ownerScope: string): string {
  if (ownerScope === 'guest') return 'guest'
  let hash = 2166136261
  for (let i = 0; i < ownerScope.length; i += 1) {
    hash ^= ownerScope.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return `owner-${(hash >>> 0).toString(16).padStart(8, '0')}`
}

function seedWords(title?: string): [string, string, string, string, string] {
  const tokens = (title ?? '')
    .split(/\s+/)
    .map(w => w.replace(/[^\p{L}\p{M}\p{N}.,!?'-]/gu, '').slice(0, 20))
    .filter(Boolean)
  if (tokens.length === 5) return tokens as [string, string, string, string, string]
  return [...DEFAULT_KINETIC_WORDS]
}

export function ReviewedMotionPanel({ ownerScope, projectId, revision, accent, title }: Props) {
  const scope = useMemo<MotionScope>(
    () => ({
      ownerId: safeOwnerScopeId(ownerScope),
      projectId: sanitizeScopeToken(projectId, 'draft'),
      revision: Number.isSafeInteger(revision) && revision >= 0 ? revision : 0,
    }),
    [ownerScope, projectId, revision],
  )

  const [choice, setChoice] = useState<MotionId | null>(null)
  const [computeApproved, setComputeApproved] = useState(false)
  const [ink, setInk] = useState<InkParameters>(() => ({
    seed: 17,
    colors: [sanitizeHex(accent, DEFAULT_INK_PALETTE[0]), DEFAULT_INK_PALETTE[1], DEFAULT_INK_PALETTE[2], DEFAULT_INK_PALETTE[3]],
    stroke: 8,
    combine: 0,
    blend: 0,
    stage: 23,
    animate: false,
  }))
  const [kinetic, setKinetic] = useState<KineticParameters>(() => ({
    words: seedWords(title),
    surface: '#141416',
    text: '#f5f5f7',
    duration: 700,
    ambient: false,
  }))
  const [wordsInput, setWordsInput] = useState(() => seedWords(title).join(' '))
  const [replayKey, setReplayKey] = useState(0)

  // Reset active preview, compute consent, and re-seed draft defaults whenever scope changes.
  useEffect(() => {
    const seeded = seedWords(title)
    setChoice(null)
    setComputeApproved(false)
    setInk(prev => ({
      ...prev,
      animate: false,
      colors: [sanitizeHex(accent, DEFAULT_INK_PALETTE[0]), DEFAULT_INK_PALETTE[1], DEFAULT_INK_PALETTE[2], DEFAULT_INK_PALETTE[3]],
    }))
    setKinetic(prev => ({ ...prev, words: seeded }))
    setWordsInput(seeded.join(' '))
  }, [scope.ownerId, scope.projectId, scope.revision, accent, title])

  const approval = useMemo<LocalApproval>(
    () => ({
      ...scope,
      permission: 'local-preview',
      approvedDeviceCompute: computeApproved && choice === MOTION_IDS[0],
    }),
    [scope, computeApproved, choice],
  )

  const parsedWords = useMemo(
    () => wordsInput.trim().split(/\s+/).filter(Boolean),
    [wordsInput],
  )

  const kineticContrast = useMemo(
    () => relativeContrast(kinetic.surface, kinetic.text),
    [kinetic.surface, kinetic.text],
  )

  const draftResult = useMemo(() => {
    if (!choice) return null
    if (choice === MOTION_IDS[1]) {
      if (parsedWords.length !== 5) {
        return { ok: false as const, reason: `Enter exactly 5 words (currently ${parsedWords.length}).` }
      }
      if (kineticContrast < 4.5) {
        return { ok: false as const, reason: `Text contrast is ${kineticContrast.toFixed(1)}:1 (requires at least 4.5:1).` }
      }
    }
    const params: InkParameters | KineticParameters =
      choice === MOTION_IDS[0]
        ? ink
        : {
            ...kinetic,
            words: parsedWords as [string, string, string, string, string],
          }
    return prepareMotionDraft(requestMotionDraft(choice, scope, params), scope, approval)
  }, [choice, ink, kinetic, parsedWords, kineticContrast, scope, approval])

  const toggleChoice = (id: MotionId) => {
    setChoice(prev => {
      const next = prev === id ? null : id
      if (next !== MOTION_IDS[0]) setComputeApproved(false)
      return next
    })
  }

  return (
    <div className="space-y-2.5 border-t border-white/[0.06] pt-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-muted/80">Reviewed local previews</span>
        <span className="font-mono text-[9.5px] text-muted/70">MIT-pinned</span>
      </div>

      <div className="flex flex-wrap gap-1">
        {MOTION_IDS.map((id, i) => {
          const active = choice === id
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => toggleChoice(id)}
              className={`shrink-0 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors duration-150 ${
                active ? 'bg-white text-black' : 'bg-white/[0.04] text-muted/80 hover:bg-white/[0.09] hover:text-white'
              }`}
            >
              {i === 0 ? 'Organic ink' : 'Kinetic type'}
            </button>
          )
        })}
      </div>

      {choice === MOTION_IDS[0] && (
        <div className="space-y-2 rounded-lg border border-white/[0.08] bg-shell/60 p-2 text-[11px]">
          <label className="flex cursor-pointer items-center gap-2 text-ink/90">
            <input
              type="checkbox"
              checked={computeApproved}
              onChange={e => setComputeApproved(e.target.checked)}
              className="accent-white"
            />
            <span>Enable local graphics compute</span>
          </label>

          <div className="grid grid-cols-2 gap-1.5">
            <label className="space-y-0.5 text-muted">
              <span>Seed</span>
              <input
                type="number"
                min={0}
                max={2147483647}
                value={ink.seed}
                onChange={e => {
                  const next = Math.max(0, Math.min(2147483647, Math.trunc(Number(e.target.value) || 0)))
                  setInk(prev => ({ ...prev, seed: next }))
                }}
                className="h-7 w-full rounded bg-black px-2 font-mono text-[11px] text-white outline-none ring-1 ring-white/10"
              />
            </label>
            <label className="space-y-0.5 text-muted">
              <span>Stage ({ink.stage})</span>
              <input
                type="range"
                min={0}
                max={23}
                value={ink.stage}
                onChange={e => setInk(prev => ({ ...prev, stage: Number(e.target.value) }))}
                className="h-7 w-full cursor-pointer accent-white"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <label className="space-y-0.5 text-muted">
              <span>Stroke ({ink.stroke}px)</span>
              <input
                type="range"
                min={5}
                max={11}
                step={0.5}
                value={ink.stroke}
                onChange={e => setInk(prev => ({ ...prev, stroke: Number(e.target.value) }))}
                className="h-7 w-full cursor-pointer accent-white"
              />
            </label>
            <label className="flex items-end gap-2 pb-1 text-ink/90">
              <input
                type="checkbox"
                checked={ink.animate}
                disabled={!computeApproved}
                onChange={e => setInk(prev => ({ ...prev, animate: e.target.checked }))}
                className="accent-white"
              />
              <span className={!computeApproved ? 'text-muted/60' : undefined}>Animate</span>
            </label>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-muted">Palette</span>
            {ink.colors.map((color, idx) => (
              <input
                key={idx}
                type="color"
                aria-label={`Ink palette stop ${idx + 1}`}
                value={color}
                onChange={e => {
                  const val = sanitizeHex(e.target.value, color)
                  setInk(prev => {
                    const next = [...prev.colors] as [HexColor, HexColor, HexColor, HexColor]
                    next[idx] = val
                    return { ...prev, colors: next }
                  })
                }}
                className="h-6 w-7 cursor-pointer rounded border border-white/15 bg-transparent p-0"
              />
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <label className="space-y-0.5 text-muted">
              <span>Combine</span>
              <select
                value={ink.combine}
                onChange={e => setInk(prev => ({ ...prev, combine: Number(e.target.value) as InkParameters['combine'] }))}
                className="h-7 w-full rounded bg-black px-1.5 text-[11px] text-white outline-none ring-1 ring-white/10"
              >
                {[0, 1, 2, 3, 4].map(mode => (
                  <option key={mode} value={mode}>Mode {mode}</option>
                ))}
              </select>
            </label>
            <label className="space-y-0.5 text-muted">
              <span>Blend</span>
              <select
                value={ink.blend}
                onChange={e => setInk(prev => ({ ...prev, blend: Number(e.target.value) as InkParameters['blend'] }))}
                className="h-7 w-full rounded bg-black px-1.5 text-[11px] text-white outline-none ring-1 ring-white/10"
              >
                {[0, 1, 2, 3, 4, 5].map(mode => (
                  <option key={mode} value={mode}>Mode {mode}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}

      {choice === MOTION_IDS[1] && (
        <div className="space-y-2 rounded-lg border border-white/[0.08] bg-shell/60 p-2 text-[11px]">
          <label className="block space-y-0.5 text-muted">
            <span>Five words</span>
            <input
              type="text"
              aria-label="Kinetic preview five words"
              value={wordsInput}
              onChange={e => setWordsInput(e.target.value)}
              placeholder="CRAFT MOTION WITH REAL CONTROL"
              className="h-7 w-full rounded bg-black px-2 text-[11px] text-white outline-none ring-1 ring-white/10"
            />
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <label className="flex items-center justify-between gap-2 text-muted">
              <span>Surface</span>
              <input
                type="color"
                aria-label="Kinetic surface color"
                value={kinetic.surface}
                onChange={e => setKinetic(prev => ({ ...prev, surface: sanitizeHex(e.target.value, prev.surface) }))}
                className="h-6 w-8 cursor-pointer rounded border border-white/15 bg-transparent p-0"
              />
            </label>
            <label className="flex items-center justify-between gap-2 text-muted">
              <span>Text</span>
              <input
                type="color"
                aria-label="Kinetic text color"
                value={kinetic.text}
                onChange={e => setKinetic(prev => ({ ...prev, text: sanitizeHex(e.target.value, prev.text) }))}
                className="h-6 w-8 cursor-pointer rounded border border-white/15 bg-transparent p-0"
              />
            </label>
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="flex flex-1 items-center gap-2 text-muted">
              <span>{kinetic.duration}ms</span>
              <input
                type="range"
                min={300}
                max={1200}
                step={50}
                value={kinetic.duration}
                onChange={e => setKinetic(prev => ({ ...prev, duration: Number(e.target.value) }))}
                className="h-1 flex-1 cursor-pointer accent-white"
              />
            </label>
            <button
              type="button"
              onClick={() => setReplayKey(k => k + 1)}
              className="rounded bg-white/10 px-2 py-0.5 text-[10.5px] font-medium text-white hover:bg-white/20"
            >
              Replay
            </button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-1.5 text-ink/90">
              <input
                type="checkbox"
                checked={kinetic.ambient}
                onChange={e => setKinetic(prev => ({ ...prev, ambient: e.target.checked }))}
                className="accent-white"
              />
              <span>Ambient</span>
            </label>
            <span className="font-mono text-[10px] text-muted">
              Contrast {kineticContrast.toFixed(1)}:1
            </span>
          </div>
        </div>
      )}

      {draftResult && !draftResult.ok && (
        <p role="status" className="text-[10.5px] text-muted">
          {draftResult.reason}
        </p>
      )}

      {draftResult && draftResult.ok && (
        <div className="overflow-hidden rounded-lg border border-white/[0.08]">
          <VerifiedMotionPreview
            key={`${choice}-${replayKey}-${scope.ownerId}-${scope.projectId}-${scope.revision}`}
            draft={draftResult.draft}
            scope={scope}
            approval={approval}
          />
        </div>
      )}

      <p className="text-[10px] leading-snug text-muted/70">
        Local visual preview · not exported, published, or Neo-executed.
      </p>
    </div>
  )
}
