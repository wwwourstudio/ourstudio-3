import type {ReactNode} from 'react'
export function OurStudioSparkle({ working = false, size = 16 }: { working?: boolean; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 overflow-visible text-white ${working ? 'os-ai-thinking-svg' : ''}`}
    >
      {working && (
        <>
          <circle
            cx="12"
            cy="12"
            r="6.2"
            fill="currentColor"
            stroke="none"
            className="os-ai-halo"
          />
          <g className="os-ai-orbit-group">
            <circle
              cx="12"
              cy="12"
              r="9.8"
              stroke="currentColor"
              strokeWidth="1.35"
              className="os-ai-orbit"
            />
          </g>
        </>
      )}
      <path
        d="M12 3.2c.7 5.1 2.7 7.1 7.8 7.8-5.1.7-7.1 2.7-7.8 7.8-.7-5.1-2.7-7.1-7.8-7.8 5.1-.7 7.1-2.7 7.8-7.8Z"
        className={working ? 'os-ai-star-main' : undefined}
        fill="currentColor"
        fillOpacity={working ? 0.28 : 0}
      />
      <path
        d="M19 14.5v5m-2.5-2.5h5"
        strokeWidth={1.65}
        className={working ? 'os-ai-star-mini' : undefined}
      />
      {working && (
        <circle
          cx="5.5"
          cy="6.5"
          r="1.3"
          fill="currentColor"
          stroke="none"
          className="os-ai-star-micro"
        />
      )}
    </svg>
  )
}

export function Assistant({ children, working = false, showLabel = false, speaker='Dojo' }: { children: ReactNode; working?: boolean; showLabel?: boolean; speaker?:string }) {
  return <div className="os-fade-up flex items-start gap-3">
    <span data-assistant-icon className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-shell/50 text-white">
      <span className="relative z-10 inline-flex items-center justify-center">
        <OurStudioSparkle working={working} size={17} />
      </span>
    </span>
    <div className="min-w-0 flex-1">
      {showLabel && <div data-assistant-label className="flex min-h-8 items-center text-[11px] font-medium text-muted/65">{speaker}</div>}
      {children}
    </div>
  </div>
}

