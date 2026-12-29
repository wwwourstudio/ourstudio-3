import { useEffect, useRef, useState } from 'react'

type Props = {
  running: boolean
  canSend: boolean
  queueMode?: boolean
  onStop: () => void
}

/**
 * Animated monochrome Send ↔ Stop composer button.
 * Pressing Send fires a crisp upward arrow launch + expanding SVG burst ring
 * that morphs smoothly into an orbiting rounded-square Stop button.
 */
export function SendStopButton({ running, canSend, queueMode=false, onStop }: Props) {
  const [burstKey, setBurstKey] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'launching' | 'stopping' | 'returning'>(
    running ? 'stopping' : 'idle',
  )
  const prevRunningRef = useRef(running)

  useEffect(() => {
    const wasRunning = prevRunningRef.current
    prevRunningRef.current = running

    if (!wasRunning && running) {
      setBurstKey(k => k + 1)
      setPhase('launching')
      const timer = window.setTimeout(() => setPhase('stopping'), 360)
      return () => window.clearTimeout(timer)
    }

    if (wasRunning && !running) {
      setPhase('returning')
      const timer = window.setTimeout(() => setPhase('idle'), 300)
      return () => window.clearTimeout(timer)
    }
  }, [running])

  const showStop = !queueMode && (running || phase === 'stopping')
  const showLaunch = !queueMode && phase === 'launching'
  const isDisabled = !queueMode && !running && !canSend

  return (
    <button
      type={running && !queueMode ? 'button' : 'submit'}
      onClick={
        queueMode ? undefined : running
          ? event => {
              event.preventDefault()
              onStop()
            }
          : () => {
              if (canSend) {
                setBurstKey(k => k + 1)
                setPhase('launching')
              }
            }
      }
      aria-label={queueMode ? 'Queue message' : running ? 'Stop generation' : 'Send prompt'}
      title={queueMode ? 'Keep as an unsent draft (Enter)' : running ? 'Stop generation' : 'Send prompt (Enter)'}
      disabled={isDisabled}
      className="group relative grid size-10 shrink-0 place-items-center rounded-xl transition-transform duration-150 enabled:active:scale-90"
    >
      <span
        className={`relative grid size-8 place-items-center overflow-visible rounded-lg transition-all duration-200 ${
          running && !queueMode
            ? 'bg-white text-black shadow-[0_0_0_1px_rgba(255,255,255,0.2)] hover:bg-white/90'
            : canSend
              ? 'bg-white text-black hover:bg-white/85'
              : 'bg-white/[0.06] text-muted/40'
        }`}
      >
        {/* Expanding burst ring played on Send → Stop */}
        {!queueMode && burstKey > 0 && (showLaunch || phase === 'stopping') && (
          <svg
            key={`burst-${burstKey}`}
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className="pointer-events-none absolute -inset-1.5 size-11 text-white"
          >
            <circle
              cx="12"
              cy="12"
              r="9"
              stroke="currentColor"
              strokeLinecap="round"
              className="os-send-ring-burst"
            />
          </svg>
        )}

        {/* Primary animated icon */}
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          className="overflow-visible"
        >
          {/* Orbiting progress arc when running */}
          {(showLaunch || showStop) && (
            <g className="os-stop-arc-spin">
              <circle
                cx="12"
                cy="12"
                r="9.25"
                stroke="currentColor"
                strokeOpacity="0.16"
                strokeWidth="1.7"
              />
              <path
                d="M12 2.75a9.25 9.25 0 0 1 8.85 6.55"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Send arrow launching up & away */}
          {!queueMode && (!showStop || showLaunch) && (
            <g
              className={
                showLaunch
                  ? 'os-send-arrow-launch'
                  : phase === 'returning'
                    ? 'os-send-arrow-return'
                    : ''
              }
            >
              <path
                d="M12 19V5.5M6.5 11 12 5.5 17.5 11"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          )}

          {queueMode && <path d="M5 7h14M5 12h14M5 17h7M16 15v5M13.5 17.5h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>}
          {/* Stop square morphing in and subtly breathing */}
          {(showLaunch || showStop) && (
            <g className={showLaunch ? 'os-stop-morph-in' : 'os-stop-core-breathe'}>
              <rect
                x="8.25"
                y="8.25"
                width="7.5"
                height="7.5"
                rx="1.8"
                fill="currentColor"
              />
            </g>
          )}
        </svg>
      </span>
    </button>
  )
}
