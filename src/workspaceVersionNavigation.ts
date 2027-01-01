import type {RefObject} from 'react'
import type {Site,Version,SelectedElement,LogLevel} from './builderData'
import type {Set} from './workspaceComparisonTypes'
import {exportWorkspaceSite} from './workspaceSiteExport'

type Scope={site:Site;current:number;activeProjectName:string;imageUrls:string[];setNotice:Set<string>;setExporting:Set<boolean>;addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void;versions:Version[];siteRef:RefObject<Site>;queuePixelWave:(prev:Site,next:Site)=>void;setCurrent:Set<number>;setSelectedSingle:(next:SelectedElement|null)=>void;setRevision:Set<number>;setWavePulse:Set<number>}
export function workspaceVersionNavigation({site,current,activeProjectName,imageUrls,setNotice,setExporting,addLog,versions,siteRef,queuePixelWave,setCurrent,setSelectedSingle,setRevision,setWavePulse}:Scope){
  const exportSite=(targetSite:Site=site,versionIndex:number=current)=>exportWorkspaceSite(targetSite,versionIndex,activeProjectName,imageUrls,setNotice,setExporting,addLog)

  function rollbackToVersion(index: number) {
    const target = versions[index]
    if (!target) return
    queuePixelWave(siteRef.current, target.site)
    setCurrent(index)
    setSelectedSingle(null)
    setRevision(r => r + 1)
    setWavePulse(p => p + 1)
    setNotice(`Rolled back to V${index + 1}.`)
    addLog('info', 'History', `Rolled back preview to V${index + 1} · ${target.label}`)
  }

  function undoVersion() {
    if (current <= 0) return
    rollbackToVersion(current - 1)
  }

  function redoVersion() {
    if (current >= versions.length - 1) return
    rollbackToVersion(current + 1)
  }

  return {exportSite,rollbackToVersion,undoVersion,redoVersion}
}
