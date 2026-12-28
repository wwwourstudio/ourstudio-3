import { Icon } from './Icon'
import type { ChecklistItem, ProjectChecklist } from '../projectChecklist'

const stateText={answer:'Your input',review:'Review',check:'Local check',unavailable:'Not connected'} as const
export function ProjectChecklistCard({checklist,onAction,disabled}:{checklist:ProjectChecklist;onAction:(item:ChecklistItem)=>void;disabled:boolean}) {
  if(!checklist.items.length)return null
  const primary=checklist.next[0]
  return <section aria-label="Project next steps" className="min-w-0 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-[11px]">
    <details>
      <summary className="cursor-pointer text-muted hover:text-white">Remaining work <span className="ml-1 text-white/45">· {checklist.items.length}</span></summary>
      <ul className="mt-2 space-y-2 border-t border-white/[0.07] pt-2">{checklist.items.map(item=><li key={item.key} className="min-w-0 break-words">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className="font-medium text-white">{item.label}</span><span className={item.state==='unavailable'?'text-amber-200/80':'text-muted'}>{stateText[item.state]}</span></div>
        <p className="mt-0.5 break-words text-muted">{item.detail}</p>
        {item.action&&item.key!==primary?.key&&<button type="button" disabled={disabled} className="mt-1 rounded-md border border-white/10 px-2 py-1 text-white/85 disabled:opacity-50" onClick={()=>onAction(item)}>Review</button>}
      </li>)}</ul>
    </details>
    {primary&&<button type="button" disabled={disabled} onClick={()=>onAction(primary)} className="mt-2 inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full bg-white/[0.065] px-3 py-1.5 text-left font-medium text-white hover:bg-white/[0.13] disabled:opacity-50"><Icon name="chevron" size={12}/>{primary.label}</button>}
    {!primary&&checklist.items.some(x=>x.state==='unavailable')&&<p className="mt-1 text-amber-200/75">A connection or qualified runtime is still needed.</p>}
  </section>
}
