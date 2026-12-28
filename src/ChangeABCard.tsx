import { useState } from 'react'
import { ABCardShell, ABMiniCardRow } from './ABCardShell'
import type { VariantDiffSummary } from './abDiff'
import type { VariantVisualPreview } from './abScope'

type ChangeOption = {
  title: string
  summary: string
  swatch?: string
  diff?: VariantDiffSummary
  visual?: VariantVisualPreview
}

type ChangeABCardProps = {
  selected: 'A' | 'B'
  mode?: 'edit' | 'homepage'
  locked?: boolean
  scopeLabel?: string
  a: ChangeOption
  b: ChangeOption
  onSelect: (choice: 'A' | 'B') => void
  onPreview?: (choice: 'A' | 'B' | null) => void
}

export function ChangeABCard({
  selected,
  mode = 'edit',
  a,
  b,
  onSelect,
  onPreview,
}: ChangeABCardProps) {
  const [hovered, setHovered] = useState<'A' | 'B' | null>(null)
  const options: Array<{ key: 'A' | 'B'; opt: ChangeOption }> = [
    { key: 'A', opt: a },
    { key: 'B', opt: b },
  ]

  function enter(key: 'A' | 'B') {
    setHovered(key)
    onPreview?.(key)
  }

  function leave() {
    setHovered(null)
    onPreview?.(null)
  }

  return (
    <ABCardShell
      title={mode === 'homepage' ? 'Homepage · A / B' : 'A / B'}
      ariaLabel={mode === 'homepage' ? 'Choose homepage look' : 'Compare looks'}
      onLeavePreview={leave}
    >
      {options.map(({ key, opt }) => (
        <ABMiniCardRow
          key={key}
          choice={key}
          title={opt.title}
          active={selected === key}
          previewing={hovered === key}
          onHoverStart={() => enter(key)}
          onHoverEnd={leave}
          onSelect={() => {
            leave()
            onSelect(key)
          }}
        />
      ))}
    </ABCardShell>
  )
}
