import {useLayoutEffect,useRef,useState,type FocusEvent,type ReactNode} from 'react'
/** Native single-row scrolling; the mask reveals the composer surface only at actual overflow edges. */
export function ComposerSuggestionRail({label,children,className=''}:{label:string;children:ReactNode;className?:string}){
 const rail=useRef<HTMLDivElement>(null)
 const [edges,setEdges]=useState({left:false,right:false})
 function measure(){
  const el=rail.current;if(!el)return
  const max=Math.max(0,el.scrollWidth-el.clientWidth)
  const next={left:el.scrollLeft>1,right:max-el.scrollLeft>1}
  setEdges(old=>old.left===next.left&&old.right===next.right?old:next)
 }
 useLayoutEffect(()=>{
  const el=rail.current;if(!el)return
  measure()
  if(typeof ResizeObserver==='undefined')return
  const observer=new ResizeObserver(measure);observer.observe(el);for(const child of el.children)observer.observe(child)
  return()=>observer.disconnect()
 },[children])
 function focus(event:FocusEvent<HTMLDivElement>){
  const el=rail.current,target=event.target;if(!el||!(target instanceof HTMLButtonElement))return
  const r=el.getBoundingClientRect(),b=target.getBoundingClientRect(),inset=12,max=el.scrollWidth-el.clientWidth
  // Scroll this rail only, protecting the focused pill from the active mask.
  if(b.left<r.left+inset&&el.scrollLeft>0)el.scrollLeft=Math.max(0,el.scrollLeft+b.left-r.left-inset)
  else if(b.right>r.right-inset&&el.scrollLeft<max)el.scrollLeft=Math.min(max,el.scrollLeft+b.right-r.right+inset)
  measure()
 }
 return <div ref={rail} role="group" aria-label={label} className={'os-composer-suggestions flex min-w-0 gap-1.5 '+className} data-overflow-left={edges.left?'true':'false'} data-overflow-right={edges.right?'true':'false'} onScroll={measure} onFocusCapture={focus}>{children}</div>
}
