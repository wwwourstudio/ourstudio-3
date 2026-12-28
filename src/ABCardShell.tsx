import type { ReactNode } from 'react'
import { Check } from 'lucide-react'

type ABCardShellProps = {
  title: string
  headerAction?: ReactNode
  footerActions?: ReactNode
  ariaLabel: string
  onLeavePreview?: () => void
  children: ReactNode
}

export function ABCardShell({
  title,
  headerAction,
  footerActions,
  ariaLabel,
  onLeavePreview,
  children,
}: ABCardShellProps) {
  return (
    <div className="os-fade-up mt-2.5 space-y-1.5" onMouseLeave={onLeavePreview}>
      <div className="flex items-center justify-between gap-2 px-0.5 text-[11px] text-muted/80">
        <span className="truncate font-medium text-muted/85">{title}</span>
        {(headerAction || footerActions) && (
          <div className="flex shrink-0 items-center gap-1.5">
            {headerAction}
            {footerActions}
          </div>
        )}
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.09]">
        <div
          className="divide-y divide-white/[0.05] px-3.5 py-1"
          role="radiogroup"
          aria-label={ariaLabel}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

type ABMiniCardRowProps = {
  choice: 'A' | 'B'
  title: string
  actionLabel?: string
  active: boolean
  previewing: boolean
  visual?: ReactNode
  onSelect: () => void
  onHoverStart: () => void
  onHoverEnd: () => void
}

export function ABMiniCardRow({
  choice,
  title,
  active,
  previewing,
  visual,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: ABMiniCardRowProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onMouseEnter={onHoverStart}
      onFocus={onHoverStart}
      onBlur={onHoverEnd}
      onClick={onSelect}
      className="group flex w-full items-center gap-2.5 py-2 text-left text-[12px] transition-colors duration-150"
    >
      {active ? (
        <span
          aria-hidden="true"
          className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-white/[0.12] text-white"
        >
          <Check className="size-2.5 stroke-[2.8]" />
        </span>
      ) : (
        <span
          aria-hidden="true"
          className={`inline-flex size-4 shrink-0 items-center justify-center rounded-full ring-1 transition-colors duration-150 ${
            previewing ? 'ring-white/45' : 'ring-white/20 group-hover:ring-white/35'
          }`}
        />
      )}

      {visual && (
        <div className="w-12 shrink-0 overflow-hidden rounded-lg bg-white/[0.04] ring-1 ring-white/[0.08]">
          {visual}
        </div>
      )}

      <span
        className={`min-w-0 flex-1 truncate leading-snug transition-colors duration-150 ${
          active
            ? 'font-medium text-white'
            : previewing
              ? 'text-white'
              : 'text-muted/85 group-hover:text-white'
        }`}
      >
        {title}
      </span>

      <span className="shrink-0 text-[10px] tabular-nums text-muted/50">
        {active ? 'Active' : choice}
      </span>
    </button>
  )
}
