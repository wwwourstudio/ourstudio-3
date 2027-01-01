import {useEffect,type RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Set} from './workspaceComparisonTypes'

type Props={accountOpen:boolean;accountRef:RefObject<HTMLDivElement|null>;setAccountOpen:Set<boolean>;projectsOpen:boolean;projectsRef:RefObject<HTMLDivElement|null>;setProjectsOpen:Set<boolean>;pagesOpen:boolean;pagesMenuRef:RefObject<HTMLDivElement|null>;setPagesOpen:Set<boolean>;deviceOpen:boolean;deviceMenuRef:RefObject<HTMLDivElement|null>;setDeviceOpen:Set<boolean>;setHistoryOpen:Set<boolean>;current:number;versionCount:number;systemUser:User|null;redoVersion:()=>void;undoVersion:()=>void}
/** Only the ordinary editor owns global history shortcuts. Text entry and
 * protected source workspace keyboard handlers keep their existing behavior. */
export function useWorkspaceChromeKeyboard({accountOpen,accountRef,setAccountOpen,projectsOpen,projectsRef,setProjectsOpen,pagesOpen,pagesMenuRef,setPagesOpen,deviceOpen,deviceMenuRef,setDeviceOpen,setHistoryOpen,current,versionCount,systemUser,redoVersion,undoVersion}:Props){
  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (accountOpen && accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountOpen(false)
      }
      if (projectsOpen && projectsRef.current && !projectsRef.current.contains(event.target as Node)) {
        setProjectsOpen(false)
      }
      if (pagesOpen && pagesMenuRef.current && !pagesMenuRef.current.contains(event.target as Node)) {
        setPagesOpen(false)
      }
      if (deviceOpen && deviceMenuRef.current && !deviceMenuRef.current.contains(event.target as Node)) {
        setDeviceOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAccountOpen(false)
        setProjectsOpen(false)
        setHistoryOpen(false)
        setPagesOpen(false)
        setDeviceOpen(false)
        return
      }
      if(systemUser)return
      const target = event.target as HTMLElement | null
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      if (isEditable) return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) {
          redoVersion()
        } else {
          undoVersion()
        }
      } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault()
        redoVersion()
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [accountOpen, projectsOpen, pagesOpen, deviceOpen, current, versionCount,systemUser])

}
