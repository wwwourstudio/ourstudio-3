import {OWNER_LOCAL_ONLY} from '../localOnlyMode'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { createPortal } from 'react-dom'

export function ComposerAttachmentButton({accept='image/*,video/*',onChange,label='Attach image or video',disabled=false,onMenuOpenChange,signedIn=false,onSignIn}: {
  accept?:string;onChange:(event:ChangeEvent<HTMLInputElement>)=>boolean;label?:string;disabled?:boolean;onMenuOpenChange?:(open:boolean)=>void;signedIn?:boolean;onSignIn?:()=>void
}) {
  const [open,setOpen]=useState(false)
  const [picking,setPicking]=useState(false)
  const [confirmed,setConfirmed]=useState(false)
  const [position,setPosition]=useState({left:0,top:0})
  const trigger=useRef<HTMLButtonElement>(null)
  const input=useRef<HTMLInputElement>(null)
  const menu=useRef<HTMLDivElement>(null)
  const first=useRef<HTMLButtonElement>(null)
  const timer=useRef<number|null>(null)
  useEffect(()=>{if(disabled){setOpen(false);setPicking(false)}},[disabled])
  const menuStateRef=useRef(onMenuOpenChange);menuStateRef.current=onMenuOpenChange
  useEffect(()=>{menuStateRef.current?.(open||picking);return()=>menuStateRef.current?.(false)},[open,picking])
  useEffect(()=>()=>{if(timer.current!==null)window.clearTimeout(timer.current)},[])
  const restore=()=>{requestAnimationFrame(()=>trigger.current?.focus())}
  useEffect(()=>{
    if(!open)return
    const place=()=>{const r=trigger.current?.getBoundingClientRect();if(r)setPosition({left:Math.max(8,Math.min(r.left,window.innerWidth-248)),top:Math.max(8,r.top-8)})}
    place()
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setOpen(false);restore()}}
    const outside=(e:PointerEvent)=>{if(!trigger.current?.contains(e.target as Node)&&!menu.current?.contains(e.target as Node))setOpen(false)}
    document.addEventListener('keydown',key,true)
    document.addEventListener('pointerdown',outside)
    window.addEventListener('resize',place)
    window.addEventListener('scroll',place,true)
    requestAnimationFrame(()=>first.current?.focus())
    return()=>{document.removeEventListener('keydown',key,true);document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true)}
  },[open])
  useEffect(()=>{
    const el=input.current
    if(!el)return
    const cancel=()=>{setPicking(false);restore()}
    el.addEventListener('cancel',cancel)
    return()=>el.removeEventListener('cancel',cancel)
  },[])
  function acceptFile(event:ChangeEvent<HTMLInputElement>){
    setPicking(false)
    if(disabled){event.target.value='';return}
    const accepted=onChange(event)
    setConfirmed(false)
    if(timer.current!==null)window.clearTimeout(timer.current)
    if(accepted){setConfirmed(true);timer.current=window.setTimeout(()=>{setConfirmed(false);timer.current=null},850)}
    // Do not schedule a late focus change that steals a subsequent Enter from the composer.
    trigger.current?.focus()
  }
  return <>
    <button type="button" ref={trigger} onClick={()=>{if(open)setOpen(false);else setOpen(true)}} aria-label={open?'Close attachment options':'Add attachment'} aria-expanded={open} disabled={disabled} title={label} className="relative grid size-10 shrink-0 place-items-center rounded-xl text-muted/80 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white disabled:opacity-40">
      <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={open?'os-attachment-plus os-attachment-plus-open':'os-attachment-plus'}>
        {confirmed?<path data-attachment-confirmed="true" className="os-attachment-check" d="m5 12 4 4 10-10" pathLength="1"/>:<path d="M12 5v14M5 12h14"/>}
      </svg>
      {confirmed&&<span role="status" className="sr-only">Attachment staged</span>}
    </button>
    <input ref={input} type="file" accept={accept} onChange={acceptFile} tabIndex={-1} aria-label="Attach image or video" title={label} disabled={disabled} className="sr-only" />
    {open&&createPortal(<div ref={menu} aria-label="Attachment options" role="region" className="fixed z-[100] w-60 max-w-[calc(100vw-16px)] -translate-y-full space-y-1 rounded-xl border border-white/12 bg-[#191919] p-1.5 text-xs shadow-[0_12px_32px_#0009]" style={{left:position.left,top:position.top}}>
      <button ref={first} type="button" onClick={()=>{setPicking(true);setOpen(false);input.current?.click()}} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2.5 text-left text-white/85 hover:bg-white/[0.08] ">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 12v6M9 15h6"/></svg>
        Add files
      </button>
      {import.meta.env.MODE==='staging'?null:!OWNER_LOCAL_ONLY&&signedIn?<button type="button" disabled className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2.5 text-left text-white/40" title="Repository connection unavailable">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 17h16M8 3v14M11 8h5"/></svg>
        Connect GitHub
      </button>:!OWNER_LOCAL_ONLY&&onSignIn?<button type="button" onClick={()=>{trigger.current?.focus();setOpen(false);onSignIn()}} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2.5 text-left text-white/85 hover:bg-white/[0.08] ">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 17h16M8 3v14M11 8h5"/></svg>
        Sign in with GitHub
      </button>:null}
    </div>,document.body)}
  </>
}
