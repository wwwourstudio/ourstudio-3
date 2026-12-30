import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowDown, ArrowUp, ArrowUpRight, Copy, GitBranch, Eye, EyeOff, HelpCircle, ImagePlus, LayoutGrid, Move, Palette, RotateCcw, Sparkles, Trash2, Type } from 'lucide-react'
import type { SelectedElement } from './builderData'

export type ContextMenuTab = 'content' | 'style' | 'layout' | 'motion'
export type ContextMenuMediaTab = 'library' | 'generate' | 'edit' | 'video'
type Props = {
  x: number; y: number; selected: SelectedElement; parentLabel: string | null
  hasOverrides: boolean; hasGeometryOverrides?: boolean
  canMoveUp: boolean; canMoveDown: boolean; canDuplicate: boolean; canDelete: boolean
  canHide: boolean; hidden: boolean; deleteLabel?: string; deleteDetail?: string
  hideReason?: string | null; deleteReason?: string | null
  parentDelete?: { label: string; detail: string; onDelete: () => void } | null
  aiPairAvailable?: boolean
  aiPairReason?:string
  onViewDependency?:()=>void
  onClose: () => void
  onOpenTab: (tab: ContextMenuTab, mediaTab?: ContextMenuMediaTab) => void
  onAskAiPair: () => void; onDuplicate?: () => void; onMove: (delta: -1 | 1) => void
  onSelectParent: () => void; onReset: () => void; onResetGeometry?: () => void
  onDelete?: () => void; onVisibility?: () => void
}
const row = 'flex min-h-8 w-full min-w-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] font-medium text-white/90 hover:bg-white/[0.08] disabled:opacity-40'
export function PreviewContextMenu(p: Props) {
  const menuRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef(p.onClose)
  closeRef.current = p.onClose
  const previous = useRef<HTMLElement | null>(null)
  const placed=useRef(false)
  const [confirm,setConfirm] = useState<'self' | 'parent' | null>(null)
  const [help,setHelp] = useState(false)
  const isMedia=p.selected.kind==='media'||p.selected.id==='section-hero'
  const isText=p.selected.kind==='text'
  function enabled() {
    return [...(menuRef.current?.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]:not([disabled])') ?? [])]
  }
  useLayoutEffect(()=>{previous.current=document.activeElement as HTMLElement|null},[])
  useLayoutEffect(()=>{
    const el=menuRef.current
    if(!el)return
    let frame=0,timer=0
    const place=()=>{
      const r=el.getBoundingClientRect(),pad=8
      el.style.left=Math.max(pad,Math.min(p.x,innerWidth-r.width-pad))+'px'
      el.style.top=Math.max(pad,Math.min(p.y,innerHeight-r.height-pad))+'px'
      el.style.visibility='visible'
      if(!placed.current){
        placed.current=true
        enabled()[0]?.focus({preventScroll:true})
        const focusIfOwner=()=>{if(el.isConnected&&(document.activeElement===previous.current||document.activeElement===document.body||document.activeElement?.tagName==='IFRAME'))enabled()[0]?.focus({preventScroll:true})}
        frame=requestAnimationFrame(focusIfOwner);timer=window.setTimeout(focusIfOwner,120)
      }
    }
    place();const observer=new ResizeObserver(place);observer.observe(el);return ()=>{observer.disconnect();cancelAnimationFrame(frame);window.clearTimeout(timer)}
  },[p.x,p.y,confirm,help])
  useLayoutEffect(()=>{
    function onKey(e:KeyboardEvent) {
      const buttons=enabled()
      if(e.key==='Escape'||e.key==='Tab'){
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation()}
        closeRef.current();return
      }
      if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return
      e.preventDefault()
      const idx=buttons.indexOf(document.activeElement as HTMLButtonElement)
      const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(idx+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length
      buttons[next]?.focus()
    }
    const outside=(e:PointerEvent)=>{if(!menuRef.current?.contains(e.target as Node))closeRef.current()}
    const resize=()=>closeRef.current()
    window.addEventListener('keydown',onKey,true)
    window.addEventListener('pointerdown',outside)
    window.addEventListener('resize',resize)
    return ()=>{
      window.removeEventListener('keydown',onKey,true);window.removeEventListener('pointerdown',outside);window.removeEventListener('resize',resize)
      if(!document.activeElement||document.activeElement===document.body||menuRef.current?.contains(document.activeElement))previous.current?.focus({preventScroll:true})
    }
  },[])
  useEffect(()=>{if(confirm)enabled()[0]?.focus()},[confirm])
  function action(fn:()=>void){fn();p.onClose()}
  function item(icon:ReactNode,label:string,fn:()=>void,disabled=false,title?:string){
    return <button type="button" role="menuitem" tabIndex={-1} disabled={disabled} title={title} onClick={()=>action(fn)} className={row}>{icon}<span className="min-w-0 break-words">{label}</span></button>
  }
  const ico='size-3.5 shrink-0 text-white/55'
  return createPortal(<div ref={menuRef} role="menu" aria-label={`Actions for ${p.selected.label}`} style={{left:8,top:8,visibility:'hidden'}} className="os-fade-in fixed z-[120] max-h-[calc(100dvh-16px)] w-[min(236px,calc(100vw-16px))] overflow-y-auto overscroll-contain rounded-xl border border-white/10 bg-[#1a1a1c]/95 p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.68)] backdrop-blur-xl">
    <div className="mb-1 flex items-center justify-between gap-2 border-b border-white/[0.06] px-2 pb-2 pt-1">
      <span className="min-w-0 truncate text-[11px] font-semibold text-white">{p.selected.label}</span><span className="shrink-0 font-mono text-[9px] text-white/45">&lt;{p.selected.tag}&gt;</span>
    </div>
    {confirm?<div className="space-y-2 px-2 py-2">
      <p className="text-xs font-medium text-white">{confirm==='parent'&&p.parentDelete?`${p.parentDelete.label}?`:`Delete ${p.selected.label}?`}</p>
      <p className="text-[11px] leading-relaxed text-white/65">{confirm==='parent'&&p.parentDelete?p.parentDelete.detail:(p.deleteDetail ?? 'Remove this element from the current draft. Undo is available.')}</p>
      <button type="button" role="menuitem" tabIndex={-1} className={row} onClick={()=>setConfirm(null)}>Cancel</button>
      <button type="button" role="menuitem" tabIndex={-1} className={row+' bg-white/10'} onClick={()=>{if(confirm==='parent'&&p.parentDelete)action(p.parentDelete.onDelete);else if(p.onDelete)action(p.onDelete)}}><Trash2 className={ico}/>Confirm delete</button>
    </div>:<>
      <button type="button" role="menuitem" tabIndex={-1} disabled={!p.aiPairAvailable} onClick={()=>action(p.onAskAiPair)} className={`${row} bg-white/10`} title={!p.aiPairAvailable?p.aiPairReason??'The selected graph scope is not resolved.':undefined}>
        <Sparkles className={ico}/><span className="min-w-0 flex-1">A/B AI Builder</span>{!p.aiPairAvailable&&<span className="text-[9px] text-white/65">Unavailable</span>}
      </button>
      {!p.aiPairAvailable&&p.aiPairReason&&<p className="px-2.5 pb-1 text-[10px] leading-snug text-white/55">{p.aiPairReason}</p>}
      <div className="my-1 border-t border-white/[0.06]"/>
      {(isText||isMedia)&&item(isMedia?<ImagePlus className={ico}/>:<Type className={ico}/>,isMedia?'Swap media':'Edit text',()=>p.onOpenTab('content',isMedia?'library':undefined))}
      {item(<Palette className={ico}/>,'Style & font',()=>p.onOpenTab('style'))}
      {item(<LayoutGrid className={ico}/>,'Layout & spacing',()=>p.onOpenTab('layout'))}
      {item(<Move className={ico}/>,'Motion & shader',()=>p.onOpenTab('motion'))}
      {p.onViewDependency&&item(<GitBranch className={ico}/>,'View dependency',p.onViewDependency)}
      <div className="my-1 border-t border-white/[0.06]"/>
      {item(p.hidden?<Eye className={ico}/>:<EyeOff className={ico}/>,p.hidden?'Show':'Hide',()=>p.onVisibility?.(),!p.canHide,!p.canHide?(p.hideReason??'Visibility is available for supported page-owned elements only.'):'Hidden content stays in the draft and can be restored anytime.')}
      {p.canDelete
        ?<button type="button" role="menuitem" tabIndex={-1} onClick={()=>setConfirm('self')} className={row}><Trash2 className={ico}/><span>{p.deleteLabel??'Delete'}</span></button>
        :p.parentDelete
          ?<button type="button" role="menuitem" tabIndex={-1} title={p.deleteReason??undefined} onClick={()=>setConfirm('parent')} className={row}><Trash2 className={ico}/><span>{p.parentDelete.label}</span></button>
          :<button type="button" role="menuitem" tabIndex={-1} disabled title={p.deleteReason??'Cannot safely delete this element. Hide if available.'} className={row}><Trash2 className={ico}/><span>{p.deleteLabel??'Delete'}</span></button>}
      {p.parentLabel&&item(<ArrowUpRight className={ico}/>,`Select ${p.parentLabel}`,p.onSelectParent)}
      {p.canDuplicate&&p.onDuplicate&&item(<Copy className={ico}/>,'Duplicate',p.onDuplicate)}
      {(p.canMoveUp||p.canMoveDown)&&<>{item(<ArrowUp className={ico}/>,'Move earlier',()=>p.onMove(-1),!p.canMoveUp)}{item(<ArrowDown className={ico}/>,'Move later',()=>p.onMove(1),!p.canMoveDown)}</>}
      {p.hasGeometryOverrides&&p.onResetGeometry&&item(<RotateCcw className={ico}/>,'Reset size & position',p.onResetGeometry)}
      {p.hasOverrides&&item(<RotateCcw className={ico}/>,'Reset styles',p.onReset)}
      <div className="my-1 border-t border-white/[0.06]"/>
      <button type="button" role="menuitem" tabIndex={-1} aria-expanded={help} onClick={()=>setHelp(value=>!value)} className={row}><HelpCircle className={ico}/>Help & shortcuts</button>
      {help&&<p className="px-2 py-1 text-[10px] text-white/65 leading-relaxed">Double-click text to edit inline. Drag corner dots for size or position. Shift-click selects multiple elements. Hidden elements can be shown from the Preview toolbar.</p>}
    </>}
  </div>,document.body)
}
