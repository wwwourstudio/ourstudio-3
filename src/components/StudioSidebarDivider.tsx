import {useLayoutEffect,useRef,useState,type KeyboardEvent,type PointerEvent} from 'react'

const MIN_CHAT=300
const MIN_PREVIEW=480
const MAX_CHAT=720
const DESKTOP_MIN=1024
const KEY='ourstudio.ui.studioChatWidth.v1'
const CSS_WIDTH='--os-studio-chat-width'

export function studioSidebarBounds(workspaceWidth:number){
  const width=Math.max(DESKTOP_MIN,Math.floor(workspaceWidth))
  return {min:MIN_CHAT,max:Math.max(MIN_CHAT,Math.min(MAX_CHAT,Math.floor(width*.60),width-MIN_PREVIEW))}
}
function clampWidth(value:number,bounds:{min:number;max:number}){
  return Math.round(Math.min(bounds.max,Math.max(bounds.min,value)))
}
function defaultWidth(workspaceWidth:number){return clampWidth(workspaceWidth*.28,studioSidebarBounds(workspaceWidth))}
function readPreference():number|null{
  try{
    const raw=window.localStorage.getItem(KEY)
    if(raw===null)return null
    const width=Number(raw)
    return Number.isFinite(width)&&width>=MIN_CHAT&&width<=MAX_CHAT?Math.round(width):null
  }catch{return null}
}
function savePreference(value:number|null){
  try{if(value===null)window.localStorage.removeItem(KEY);else window.localStorage.setItem(KEY,String(value))}catch{/* layout still works without persistent browser storage */}
}

/** The separator owns only local editor chrome. No draft/version or route state
 * changes, and pointer moves never rerender the parent App or its content. */
export function StudioSidebarDivider({expanded}:{expanded:boolean}){
  const handle=useRef<HTMLDivElement>(null)
  const [initial]=useState(readPreference)
  const preferred=useRef<number|null>(initial)
  const [metrics,setMetrics]=useState({min:MIN_CHAT,max:MAX_CHAT,now:MIN_CHAT})
  const drag=useRef<{pointerId:number;startX:number;startWidth:number;previous:number|null}|null>(null)
  const parent=()=>handle.current?.parentElement??null
  const actualWidth=()=>parent()?.querySelector<HTMLElement>('#studio-chat-dock')?.getBoundingClientRect().width??metrics.now

  function apply(value=preferred.current){
    const workspace=parent();if(!workspace)return
    const width=workspace.clientWidth
    if(width<DESKTOP_MIN||expanded)return
    const bounds=studioSidebarBounds(width)
    const now=value===null?defaultWidth(width):clampWidth(value,bounds)
    if(value===null)workspace.style.removeProperty(CSS_WIDTH)
    else workspace.style.setProperty(CSS_WIDTH,now+'px')
    setMetrics(old=>old.min===bounds.min&&old.max===bounds.max&&old.now===now?old:{...bounds,now})
  }
  function stop(commit:boolean){
    const current=drag.current
    if(!current)return
    drag.current=null
    parent()?.removeAttribute('data-studio-sidebar-dragging')
    if(handle.current?.hasPointerCapture(current.pointerId))handle.current.releasePointerCapture(current.pointerId)
    if(!commit){preferred.current=current.previous;apply()}
    else savePreference(preferred.current)
  }

  useLayoutEffect(()=>{
    const workspace=parent();if(!workspace)return
    const measure=()=>{
      if(workspace.clientWidth<DESKTOP_MIN||expanded){stop(false);return}
      apply()
    }
    measure()
    const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure)
    observer?.observe(workspace)
    window.addEventListener('resize',measure)
    const blur=()=>stop(false)
    window.addEventListener('blur',blur)
    return()=>{
      observer?.disconnect();window.removeEventListener('resize',measure);window.removeEventListener('blur',blur)
      stop(false);workspace.removeAttribute('data-studio-sidebar-dragging')
      // CSS uses the original responsive track whenever the component unmounts.
      workspace.style.removeProperty(CSS_WIDTH)
    }
  },[expanded])

  function onStart(event:PointerEvent<HTMLDivElement>){
    const workspace=parent()
    if(!workspace||workspace.clientWidth<DESKTOP_MIN||expanded||event.button!==0||!event.isPrimary||drag.current)return
    event.preventDefault()
    event.currentTarget.focus({preventScroll:true})
    drag.current={pointerId:event.pointerId,startX:event.clientX,startWidth:actualWidth(),previous:preferred.current}
    try{event.currentTarget.setPointerCapture(event.pointerId)}catch{drag.current=null;return}
    workspace.setAttribute('data-studio-sidebar-dragging','true')
  }
  function onMove(event:PointerEvent<HTMLDivElement>){
    const current=drag.current,workspace=parent()
    if(!current||!workspace||event.pointerId!==current.pointerId)return
    const next=clampWidth(current.startWidth+event.clientX-current.startX,studioSidebarBounds(workspace.clientWidth))
    preferred.current=next;apply(next)
  }
  function reset(){
    if(drag.current)return
    preferred.current=null;savePreference(null);apply()
  }
  function onKey(event:KeyboardEvent<HTMLDivElement>){
    const workspace=parent()
    if(!workspace||workspace.clientWidth<DESKTOP_MIN||expanded||drag.current)return
    const bounds=studioSidebarBounds(workspace.clientWidth)
    let next:number
    if(event.key==='ArrowLeft'||event.key==='ArrowRight')next=actualWidth()+(event.key==='ArrowRight'?1:-1)*(event.shiftKey?48:24)
    else if(event.key==='Home')next=bounds.min
    else if(event.key==='End')next=bounds.max
    else if(event.key==='Enter'){event.preventDefault();event.stopPropagation();reset();return}
    else return
    event.preventDefault();event.stopPropagation()
    preferred.current=clampWidth(next,bounds);savePreference(preferred.current);apply(preferred.current)
  }
  return <div ref={handle} className="os-studio-sidebar-divider" role="separator"
    aria-label="Resize studio chat" aria-orientation="vertical" aria-controls="studio-chat-dock"
    aria-valuemin={metrics.min} aria-valuemax={metrics.max} aria-valuenow={metrics.now}
    aria-valuetext={metrics.now+' pixels'} tabIndex={expanded?-1:0}
    title="Drag to resize chat · Double-click to reset"
    onPointerDown={onStart} onPointerMove={onMove}
    onPointerUp={e=>{if(drag.current?.pointerId===e.pointerId)stop(true)}}
    onPointerCancel={e=>{if(drag.current?.pointerId===e.pointerId)stop(false)}}
    onLostPointerCapture={e=>{if(drag.current?.pointerId===e.pointerId)stop(false)}}
    onDoubleClick={reset} onKeyDown={onKey}/>
}
