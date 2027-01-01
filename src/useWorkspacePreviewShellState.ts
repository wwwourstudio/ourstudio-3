import {useEffect,useRef,useState} from 'react'
import type {ProjectRecord} from './projectStorage'
import {mobilePlanningPanel} from './mobilePlanningPanel'

/** Session-local preview shell and feedback; read the exact current planning panel only in the existing resize effect. */
export function useWorkspacePreviewShellState(activeProject:ProjectRecord,readPlanningPanel:()=> 'chat'|'preview'){
  const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop')
  const [mobilePanel, setMobilePanel] = useState<'chat' | 'preview'>(() => mobilePlanningPanel(activeProject.versions[activeProject.current]?.site,activeProject.messages,activeProject.id,activeProject.current))
  const [expanded, setExpanded] = useState(false)
  const mobileChatToggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const small = window.matchMedia('(max-width:1023px)')
    const update = () => { if (small.matches) { setExpanded(false); if(readPlanningPanel()==='chat')setMobilePanel('chat') } }
    update(); small.addEventListener('change', update)
    return () => small.removeEventListener('change', update)
  }, [])
  const [revision, setRevision] = useState(0)
  const [wavePulse, setWavePulse] = useState(0)
  const [notice, setNotice] = useState('')
  const [backupError,setBackupError] = useState('')
  const [exporting, setExporting] = useState(false)
  return {device,setDevice,mobilePanel,setMobilePanel,expanded,setExpanded,mobileChatToggle,revision,setRevision,wavePulse,setWavePulse,notice,setNotice,backupError,setBackupError,exporting,setExporting}
}
