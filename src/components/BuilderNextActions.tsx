import { Icon } from './Icon'
import type { ChecklistItem, ProjectChecklist } from '../projectChecklist'
import { builderNextActions } from '../builderNextActions'

/** This row exposes the live checklist's exact existing actions, never arbitrary AI prompts. */
export function BuilderNextActions({checklist, onAction}:{checklist:ProjectChecklist;onAction:(item:ChecklistItem)=>void}) {
  const items=builderNextActions(checklist)
  if(!items.length)return null
  return <div key={checklist.projectId+':'+checklist.revision} role="group" aria-label="Suggested next actions"
    className="mb-2 flex min-w-0 items-center gap-1.5 overflow-x-auto overscroll-x-contain [scrollbar-width:thin]">
    {items.map(item=><button key={item.key} type="button" title={item.detail}
      aria-label={'Next: '+item.label} data-next-action-key={item.key}
      onClick={()=>{if(item.kind==='required')onAction(item.item)}}
      className="inline-flex min-h-8 max-w-[90%] shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.035] px-3 py-1 text-left text-[11px] font-medium leading-tight text-white/85 transition-colors hover:border-white/25 hover:bg-white/[0.09] hover:text-white focus-visible:outline-2 focus-visible:outline-white">
        <Icon name="chevron" size={12}/><span className="min-w-0 break-words [overflow-wrap:anywhere]">{item.label}</span>
    </button>)}
  </div>
}
