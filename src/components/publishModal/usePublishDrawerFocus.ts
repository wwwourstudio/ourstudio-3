import {useEffect,useRef,type KeyboardEvent} from 'react'
import type {ReleaseProgress} from '../../releaseProgress'
import type {PublishModalProps} from './publishModalTypes'

/** Accessible reusable drawer lifecycle; keeps exact original focus return and trap. */
export function usePublishDrawerFocus({open,returnFocus,exporting,startInConnections=false,phase}:Pick<PublishModalProps,'open'|'returnFocus'|'exporting'|'startInConnections'>&{phase?:ReleaseProgress['phase']}){
 const dlg=useRef<HTMLDialogElement>(null)
 const connectionsDetails=useRef<HTMLDetailsElement>(null)
  useEffect(()=>{
    if(!open)return
    const el=dlg.current,previous=document.activeElement as HTMLElement|null
    if(el&&!el.open)el.showModal()
    return ()=>{
      if(el?.open)el.close()
      // Site connections opens from a menu that closes/inerts its original gear.
      // Restoring that hidden node silently leaves focus on body. Prefer a
      // connected visible opener, otherwise restore the project switcher.
      if(previous?.isConnected&&previous!==document.body&&!previous.closest('[inert],[aria-hidden="true"]')&&previous.getClientRects().length){
        previous.focus({preventScroll:true})
        if(document.activeElement===previous)return
      }
      returnFocus?.()?.focus({preventScroll:true})
    }
  },[open])
  function focusableControls(root:HTMLDialogElement){
    return Array.from(root.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]')).filter(el=>{
      if(el.tabIndex<0||!el.getClientRects().length||el.closest('[inert],[aria-hidden="true"]'))return false
      const closed=el.closest('details:not([open])')
      if(closed&&!closed.querySelector(':scope > summary')?.contains(el))return false
      const css=getComputedStyle(el)
      return css.visibility!=='hidden'&&css.display!=='none'
    })
  }
  function keepFocus(event:KeyboardEvent<HTMLDialogElement>){
    if(event.key!=='Tab')return
    const controls=focusableControls(event.currentTarget)
    const first=controls[0],last=controls.at(-1),active=document.activeElement
    if(!first||!last){event.preventDefault();return}
    if(!controls.includes(active as HTMLElement)||(event.shiftKey&&active===first)||(!event.shiftKey&&active===last)){
      event.preventDefault();(event.shiftKey?last:first).focus()
    }
  }
  useEffect(()=>{
    const element=dlg.current
    if(open&&!exporting&&element?.open&&!element.contains(document.activeElement))focusableControls(element)[0]?.focus()
  },[open,exporting,phase])
  useEffect(()=>{if(open&&connectionsDetails.current)connectionsDetails.current.open=startInConnections},[open,startInConnections])

 return {dlg,connectionsDetails,keepFocus}
}
