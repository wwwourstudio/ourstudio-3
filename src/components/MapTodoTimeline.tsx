import {Check, ChevronRight} from 'lucide-react'
import {useState} from 'react'
import type {MapTodoItem, projectMapTodo} from '../mapTodo'

const tone = {
  error: {dot: 'border-red-400 text-red-300', label: 'text-red-300'},
  assumption: {dot:'border-sky-400 text-sky-300',label:'text-sky-200'},
  approval: {dot:'border-violet-400 text-violet-300',label:'text-violet-200'},
  warning: {dot: 'border-amber-400 text-amber-200', label: 'text-amber-200'},
  checking: {dot: 'border-white/60 text-white', label: 'text-muted'},
  clear: {dot: 'border-white/35 text-white/80', label: 'text-muted'},
}

function Row({row, onSelect}: {row: MapTodoItem; onSelect: (id: string) => void}) {
  const colors = tone[row.state]
  const status = row.state === 'clear' ? 'Static checks clear' : [
    row.assumptions ? `${row.assumptions} ${row.assumptions===1?'assumption':'assumptions'} · owner input needed` : null,
    row.approvals ? 'Approval needed' : null,
    row.errors ? `${row.errors} ${row.errors === 1 ? 'error' : 'errors'}` : null,
    row.warnings ? `${row.warnings} ${row.warnings === 1 ? 'warning' : 'warnings'}` : null,
    row.checking ? 'Checking sync…' : null,
  ].filter(Boolean).join(' · ')
  return <li className="os-map-todo-row relative min-w-0 pl-5">
    <span aria-hidden="true" className={`absolute left-[2px] top-[15px] z-10 grid size-3.5 place-items-center rounded-full border bg-panel ${colors.dot}`}>
      {row.state === 'clear' ? <Check className="size-2.5"/> : <span className={`size-1 rounded-full bg-current ${row.checking ? 'motion-safe:animate-pulse' : ''}`}/>}
    </span>
    <button type="button" data-map-todo-node={row.nodeId} data-map-todo-state={row.state}
      onClick={()=>onSelect(row.nodeId)} aria-label={`${row.label}: ${status}. View properties`}
      className="group flex min-h-11 w-full min-w-0 items-start gap-1 rounded-md px-1.5 py-2 text-left hover:bg-white/[0.06]">
      <span className="min-w-0 flex-1">
        <span className="block break-words text-[11px] font-medium leading-snug text-white">{row.label}</span>
        <span className={`mt-0.5 block text-[10px] leading-snug ${colors.label}`}>{status}</span>
        {row.path.length > 0 && <span className="mt-0.5 block break-words text-[9px] leading-snug text-muted/80">{row.path.join(' / ')}</span>}
      </span>
      <ChevronRight aria-hidden="true" className="mt-0.5 size-3 shrink-0 text-muted/60"/>
    </button>
  </li>
}

/** The sidebar is a navigator, never a repair authority. Selecting a row opens the actual
 * properties/action panel, where the existing guarded fix/review/retry behavior still lives. */
export function MapTodoTimeline({todo, onSelect}: {todo: ReturnType<typeof projectMapTodo>; onSelect: (id: string) => void}) {
  const [showOpen, setShowOpen] = useState(30)
  const [showClear, setShowClear] = useState(30)
  const list = (rows: MapTodoItem[], limit: number, label: string) =>
    <ol aria-label={label} className="os-map-todo-timeline min-w-0">
      {rows.slice(0, limit).map(row=><Row key={row.nodeId} row={row} onSelect={onSelect}/>)}
    </ol>
  return <section aria-label="Dependency to-do" data-map-todo="true" className="min-w-0">
    <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-muted tabular-nums">
      <span className="text-white/80">{todo.open.length} {todo.open.length === 1 ? 'dependency' : 'dependencies'} to review</span>
      {todo.assumptions>0&&<span className="text-sky-200">{todo.assumptions} {todo.assumptions===1?'assumption':'assumptions'}</span>}
      {todo.approvals>0&&<span className="text-violet-200">{todo.approvals} {todo.approvals===1?'approval':'approvals'}</span>}
      {todo.errors > 0 && <span className="text-red-300">{todo.errors} {todo.errors === 1 ? 'error' : 'errors'}</span>}
      {todo.warnings > 0 && <span className="text-amber-200">{todo.warnings} {todo.warnings === 1 ? 'warning' : 'warnings'}</span>}
    </div>
    {todo.open.length ? <>
      {list(todo.open, showOpen, 'Unresolved dependencies')}
      {todo.open.length > showOpen && <button type="button" className="mt-1 rounded-md px-2 py-1.5 text-muted hover:bg-white/10" onClick={()=>setShowOpen(n=>n+30)}>Show {Math.min(30,todo.open.length-showOpen)} more · {todo.open.length-showOpen} remaining</button>}
    </> : <p className="py-2 text-muted">No owner decisions or unresolved blockers in this list.</p>}
    {todo.automatic.length>0&&<details className="group mt-3 border-t border-line pt-1"><summary className="cursor-pointer text-muted">Automatic checks / repairs · {todo.automatic.length}</summary><p className="my-1 text-[10px] text-muted">Internal diagnostics, not owner tasks. No passing receipt is implied.</p>{list(todo.automatic,showOpen,'Automatic dependency checks')}</details>}
    <details className="group mt-3 border-t border-line pt-1">
      <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-1 rounded-md px-1.5 py-1.5 text-white/75 [&::-webkit-details-marker]:hidden">
        <span>Static checks clear · {todo.clear.length}</span>
        <ChevronRight aria-hidden="true" className="size-3 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none"/>
      </summary>
      <p className="my-1 px-1.5 text-[10px] text-muted">No direct issue in these leaves. Live behavior and release evidence are separate.</p>
      {list(todo.clear,showClear,'Leaves with static checks clear')}
      {todo.clear.length>showClear&&<button type="button" className="mt-1 rounded-md px-2 py-1.5 text-muted hover:bg-white/10" onClick={()=>setShowClear(n=>n+30)}>Show {Math.min(30,todo.clear.length-showClear)} more · {todo.clear.length-showClear} remaining</button>}
    </details>
  </section>
}
