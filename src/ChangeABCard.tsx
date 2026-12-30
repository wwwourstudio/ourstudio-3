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
  mode?: 'edit' | 'homepage' | 'local-preview' | 'local-edit'
  locked?: boolean
  scopeLabel?: string
  a: ChangeOption
  b: ChangeOption
  onSelect: (choice: 'A' | 'B') => void
  previewChoice?:'A'|'B'
  cancelled?:boolean
  onCancel?:()=>void
  onPreview?: (choice: 'A' | 'B' | null) => void
}

export function ChangeABCard({
  selected,
  mode = 'edit',
  locked=false,
  cancelled=false,onCancel,previewChoice,
  a,
  b,
  onSelect,
  onPreview,
}: ChangeABCardProps) {
  const [hovered, setHovered] = useState<'A' | 'B' | null>(null)
  const [localPreviewed,setPreviewed]=useState<'A'|'B'>(selected)
  const previewed=previewChoice??localPreviewed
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

  if(mode==='local-preview'||mode==='local-edit')return <ABCardShell title={mode==='local-edit'?'Compare verified edits':'Choose your first draft'} ariaLabel={mode==='local-edit'?'Compare verified graph edits':'Preview draft direction'} headerAction={locked?<span>{cancelled?'Comparison closed':'Selected '+selected}</span>:<div className="flex gap-1">{onCancel&&<button type="button" onClick={onCancel} className="rounded-md border border-white/10 px-2 py-1 text-[10px]">Cancel</button>}<button type="button" onClick={()=>onSelect(previewed)} className="rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-black">Use {previewed}</button></div>}>
    {options.map(({key,opt})=>locked?<div key={key} className="py-2 text-xs text-muted">{!cancelled&&key===selected?'Selected · ':''}{opt.title}</div>:<ABMiniCardRow key={key} choice={key} title={opt.title} active={previewed===key} previewing={false} onSelect={()=>{setPreviewed(key);onPreview?.(key)}} onHoverStart={()=>{}} onHoverEnd={()=>{}}/>)}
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
