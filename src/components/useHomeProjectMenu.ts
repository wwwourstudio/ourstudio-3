import {useEffect,useLayoutEffect,type RefObject,type Dispatch,type SetStateAction,type FormEvent} from 'react'
import type {ProjectRecord} from '../projectStorage'
type Setter<T>=Dispatch<SetStateAction<T>>
type MenuRef=RefObject<HTMLDivElement|null>
export function useHomeProjectOpenFocus(pendingOpenId:string|null,menu:MenuRef){
  useEffect(()=>{
    if(!pendingOpenId)return
    const confirmation=menu.current?.querySelector<HTMLButtonElement>('[data-open-cancel]')
    confirmation?.focus()
  },[pendingOpenId])
}
type MenuScope={
 menuOpen:boolean;menu:MenuRef;menuTrigger:RefObject<HTMLButtonElement|null>;renaming:boolean;closeMenu:()=>void;rename:{id:string;name:string}|null;selected:ProjectRecord|undefined;setRenaming:Setter<boolean>;setRenameError:Setter<string>;onRenameProject:(id:string,name:string)=>Promise<void>;setRename:Setter<{id:string;name:string}|null>
}
export function useHomeProjectMenu({menuOpen,menu,menuTrigger,renaming,closeMenu,rename,selected,setRenaming,setRenameError,onRenameProject,setRename}:MenuScope){
  useLayoutEffect(()=>{
    if(!menuOpen||!menu.current||!menuTrigger.current)return
    const holder=menu.current,trigger=menuTrigger.current
    const place=()=>{
      const rect=trigger.getBoundingClientRect(),viewport=window.visualViewport
      const top=viewport?.offsetTop??0,height=viewport?.height??window.innerHeight
      const above=Math.max(0,rect.top-top-15),below=Math.max(0,top+height-rect.bottom-15)
      holder.dataset.menuSide=below>=280||below>=above?'below':'above'
      holder.style.setProperty('--os-menu-height',Math.min(320,holder.dataset.menuSide==='above'?above:below)+'px')
    }
    place()
    const observer=new ResizeObserver(place)
    const layout=holder.closest('.os-home-layout')
    if(layout)observer.observe(layout)
    window.addEventListener('resize',place)
    window.visualViewport?.addEventListener('resize',place)
    window.visualViewport?.addEventListener('scroll',place)
    return()=>{observer.disconnect();window.removeEventListener('resize',place);window.visualViewport?.removeEventListener('resize',place);window.visualViewport?.removeEventListener('scroll',place)}
  },[menuOpen])
  useEffect(()=>{
    if(!menuOpen)return
    const outside=(event:PointerEvent)=>{if(!menu.current?.contains(event.target as Node))closeMenu()}
    const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();closeMenu();menuTrigger.current?.focus()}}
    document.addEventListener('pointerdown',outside)
    document.addEventListener('keydown',key)
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key)}
  },[menuOpen,renaming])
  async function saveRename(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(renaming||!rename||rename.id!==selected?.id)return
    setRenaming(true);setRenameError('')
    try{await onRenameProject(rename.id,rename.name);setRename(null);requestAnimationFrame(()=>menu.current?.querySelector<HTMLButtonElement>('[aria-label="Rename active site"]')?.focus())}
    catch(error){setRenameError(error instanceof Error?error.message:'Site name could not be saved.')}
    finally{setRenaming(false)}
  }
  return {saveRename}
}
