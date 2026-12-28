type BrandLogoProps = {
  size?: 'sm' | 'md' | 'lg'
  showWordmark?: boolean
  className?: string
}

export function BrandLogo({ size = 'md', showWordmark = true, className = '' }: BrandLogoProps) {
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
        <path
          d="M24.7 10.9a9.8 9.8 0 0 0-15.5 11.4l6.2-6.5H20m-8.7 9.3a9.8 9.8 0 0 0 15.5-11.4l-6.2 6.5H16"
          stroke="var(--color-white)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span className={`font-kodchasan ${textSize} leading-none font-bold tracking-[-0.04em] text-white [font-synthesis:none]`}>
          OurStudio
        </span>
      )}
    </div>
  )
}
