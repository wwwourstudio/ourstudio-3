import {useState,useRef} from 'react'
import {useScopedHistory} from './useScopedHistory'
import {isSystemGraphLocation} from './workspaceRoute'

export function useWorkspaceChromeMenus(ownerUid:string|null,activeProjectId:string){
  const [historyOpen,setHistoryOpen]=useScopedHistory(isSystemGraphLocation(window.location)?'system:'+(ownerUid??'pending'):'site:'+activeProjectId)
  const [accountOpen, setAccountOpen] = useState(false)
  const [projectsOpen, setProjectsOpen] = useState(false)
  const [pagesOpen, setPagesOpen] = useState(false)
  const [deviceOpen, setDeviceOpen] = useState(false)
  const [newPageName, setNewPageName] = useState('')
  const accountRef = useRef<HTMLDivElement>(null)
  const projectsRef = useRef<HTMLDivElement>(null)
  const pagesMenuRef = useRef<HTMLDivElement>(null)
  const deviceMenuRef = useRef<HTMLDivElement>(null)
  return {historyOpen,setHistoryOpen,accountOpen,setAccountOpen,projectsOpen,setProjectsOpen,pagesOpen,setPagesOpen,deviceOpen,setDeviceOpen,newPageName,setNewPageName,accountRef,projectsRef,pagesMenuRef,deviceMenuRef}
}
