type BrandLogoProps = {
  size?: 'sm' | 'md' | 'lg'
  showWordmark?: boolean
  className?: string
  animated?: boolean
  departing?: boolean
}

export function BrandLogo({ size = 'md', showWordmark = true, className = '', animated = false, departing = false }: BrandLogoProps) {
  const iconSize = size === 'lg' ? 'size-11' : size === 'sm' ? 'size-7' : 'size-8 sm:size-9'
  const textSize = size === 'lg' ? 'text-[22px]' : size === 'sm' ? 'text-[14px]' : 'text-[15px]'

  return (
    <div className={`flex shrink-0 items-center gap-2.5 ${className}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 36 36"
        className={`${iconSize} shrink-0 border-none`}
        fill="none"
      >
        <rect width="36" height="36" rx="10" fill="rgb(255 255 255 / 0.06)" stroke="none" />
        {departing ? <>
          <g stroke="var(--color-white)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9.2 22.3l6.2-6.5H20" pathLength="1" className="os-depart-inner-first" />
            <path d="M26.8 13.7l-6.2 6.5H16" pathLength="1" className="os-depart-inner-second" />
            <path d="M24.7 10.9a9.8 9.8 0 0 0-15.5 11.4" pathLength="1" className="os-depart-outer-first" />
            <path d="M11.3 25.1a9.8 9.8 0 0 0 15.5-11.4" pathLength="1" className="os-depart-outer-second" />
          </g>
        </> : animated ? <>
          <path d="M24.7 10.9a9.8 9.8 0 0 0-15.5 11.4l6.2-6.5H20m-8.7 9.3a9.8 9.8 0 0 0 15.5-11.4l-6.2 6.5H16" stroke="var(--color-white)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="os-page-mark-outline" />
          <g stroke="var(--color-white)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M24.7 10.9a9.8 9.8 0 0 0-15.5 11.4" pathLength="1" className="os-page-mark-stroke os-mark-outer-first" />
            <path d="M11.3 25.1a9.8 9.8 0 0 0 15.5-11.4" pathLength="1" className="os-page-mark-stroke os-mark-outer-second" />
            <path d="M9.2 22.3l6.2-6.5H20" pathLength="1" className="os-page-mark-stroke os-mark-inner-first" />
            <path d="M26.8 13.7l-6.2 6.5H16" pathLength="1" className="os-page-mark-stroke os-mark-inner-second" />
          </g>
        </> : (
        <path
          d="M24.7 10.9a9.8 9.8 0 0 0-15.5 11.4l6.2-6.5H20m-8.7 9.3a9.8 9.8 0 0 0 15.5-11.4l-6.2 6.5H16"
          stroke="var(--color-white)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        )}
      </svg>
      {showWordmark && (
        <span data-el="source-home-brand" className={`font-kodchasan ${textSize} leading-none font-bold tracking-[-0.04em] text-white [font-synthesis:none]`}>OurStudio</span>
      )}
    </div>
  )
}
