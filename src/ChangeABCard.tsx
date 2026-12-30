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
  mode?: 'edit' | 'homepage' | 'local-preview'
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
  locked=false,
  a,
  b,
  onSelect,
  onPreview,
}: ChangeABCardProps) {
  const [hovered, setHovered] = useState<'A' | 'B' | null>(null)
  const [previewed,setPreviewed]=useState<'A'|'B'>(selected)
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

  if(mode==='local-preview')return <ABCardShell title="Choose your first draft" ariaLabel="Preview draft direction" headerAction={locked?<span>Selected {selected}</span>:<button type="button" onClick={()=>onSelect(previewed)} className="rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-black">Use {previewed}</button>}>
    {options.map(({key,opt})=>locked?<div key={key} className="py-2 text-xs text-muted">{key===selected?'Selected · ':''}{opt.title}</div>:<ABMiniCardRow key={key} choice={key} title={opt.title} active={previewed===key} previewing={false} onSelect={()=>{setPreviewed(key);onPreview?.(key)}} onHoverStart={()=>{}} onHoverEnd={()=>{}}/>)}
  </ABCardShell>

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
