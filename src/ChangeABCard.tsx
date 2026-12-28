import { Check } from 'lucide-react'

type ChangeOption = {
  title: string
  summary: string
  swatch?: string
}

type ChangeABCardProps = {
  selected: 'A' | 'B'
  a: ChangeOption
  b: ChangeOption
  onSelect: (choice: 'A' | 'B') => void
}

export function ChangeABCard({ selected, a, b, onSelect }: ChangeABCardProps) {
  const options: Array<{ key: 'A' | 'B'; opt: ChangeOption }> = [
    { key: 'A', opt: a },
    { key: 'B', opt: b },
  ]

  return (
    <div className="os-fade-up mt-3 overflow-hidden rounded-2xl bg-white/[0.03] ring-1 ring-white/[0.09]">
      <div className="divide-y divide-white/[0.06]" role="radiogroup" aria-label="Compare variations">
        {options.map(({ key, opt }) => {
          const active = selected === key
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelect(key)}
              className={`group flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-all duration-200 ${
                active
                  ? 'bg-white/[0.08] text-white'
                  : 'bg-transparent text-muted hover:bg-white/[0.045] hover:text-white'
              }`}
            >
              <span
                aria-hidden="true"
                className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold transition-all duration-200 ${
                  active
                    ? 'bg-white text-black'
                    : 'bg-transparent text-muted/80 ring-1 ring-white/20 group-hover:ring-white/45 group-hover:text-white'
                }`}
              >
                {active ? <Check className="size-3 stroke-[2.75]" /> : key}
              </span>

              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-[12px] font-medium text-white">
                    {opt.title}
                  </span>
                  {opt.swatch && (
                    <span
                      aria-hidden="true"
                      className="size-2.5 shrink-0 rounded-full ring-1 ring-white/25"
                      style={{ backgroundColor: opt.swatch }}
                    />
                  )}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-muted/70">
                  {opt.summary}
                </span>
              </span>

              <span
                className={`shrink-0 text-[10px] font-medium transition-opacity duration-200 ${
                  active ? 'text-white/90' : 'text-muted/50 group-hover:text-white/80'
                }`}
              >
                {active ? 'Active' : 'Select'}
              </span>
            </button>
          )
        })}
      </div>
      <div className="border-t border-white/[0.05] px-3.5 py-1.5 text-[10px] text-muted/50">
        Click an option to preview and spotlight changes
      </div>
    </div>
  )
}
