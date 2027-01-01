import type {Dispatch,SetStateAction,RefObject} from 'react'
import {elementGraphReference} from './elementGraph'
import {saveProjectsState,type ProjectRecord} from './projectStorage'
import {auth} from './firebase'
import type {Site,Version,Message,LogLevel} from './builderData'
import type {CapabilityBindings} from './capabilityInstallFlow'
type Setter<T>=Dispatch<SetStateAction<T>>
export type WorkspaceSiteCommitScope={
 versionsRef:RefObject<Version[]>;currentRef:RefObject<number>;siteRef:RefObject<Site>;activeProjectIdRef:RefObject<string>
 guest:boolean;projects:ProjectRecord[];messages:Message[];formatTime:()=>string
 liveManualPreviewSite:RefObject<Site|null>;pendingWaveRef:RefObject<{ids:string[];accent:string;key:number;at:number}|null>;clearAiSkeleton:()=>void;queuePixelWave:(old:Site,next:Site)=>void
 setHoverPreviewSite:Setter<Site|null>;setVersions:Setter<Version[]>;setCurrent:Setter<number>;setWavePulse:Setter<number>;setNotice:Setter<string>;editModeRef:RefObject<boolean>;setEditDirty:Setter<boolean>;addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void
}
/** Shared existing site version append and preview transaction. Authenticated
 * project persistence remains the existing encrypted private-save coordinator. */
export function commitWorkspaceSite({versionsRef,currentRef,siteRef,activeProjectIdRef,guest,projects,messages,formatTime,liveManualPreviewSite,pendingWaveRef,clearAiSkeleton,queuePixelWave,setHoverPreviewSite,setVersions,setCurrent,setWavePulse,setNotice,editModeRef,setEditDirty,addLog}:WorkspaceSiteCommitScope,nextSite:Site,label:string,source='Editor',logMessage?:string,depNodeId?:string,capabilityBindings?:CapabilityBindings,keepLivePreview=false,quiet=false){
    const previousBindings = versionsRef.current[currentRef.current]?.capabilityBindings
    const nextVersions = [...versionsRef.current, { site: nextSite, label, time: formatTime(), elementGraph: elementGraphReference(), ...((capabilityBindings ?? previousBindings) ? { capabilityBindings: capabilityBindings ?? previousBindings } : {}) }]
    if(capabilityBindings){
      // Local capability previews must not copy authenticated owner data into guest storage.
      if(!guest || auth.currentUser) throw new Error('Local capability preview storage is not yet qualified for authenticated accounts. No changes were made.')
      const persisted=saveProjectsState(projects.map(p=>p.id===activeProjectIdRef.current?{...p,versions:nextVersions,current:nextVersions.length-1,messages,updatedAt:new Date().toISOString()}:p),activeProjectIdRef.current)
      if(!persisted)throw new Error('Local storage is full or unavailable. The capability has not changed; preserve the existing configuration before retrying.')
    }
    liveManualPreviewSite.current=keepLivePreview?nextSite:null
    if(keepLivePreview){pendingWaveRef.current=null;clearAiSkeleton()}else queuePixelWave(siteRef.current,nextSite)
    versionsRef.current = nextVersions
    currentRef.current = nextVersions.length - 1
    siteRef.current = nextSite
    setHoverPreviewSite(null)
    setVersions(nextVersions)
    setCurrent(nextVersions.length - 1)
    if(!keepLivePreview)setWavePulse(p => p + 1)
    if(!quiet)setNotice(label)
    if (editModeRef.current) setEditDirty(true)
    addLog('info', source, logMessage || `${label} (V${nextVersions.length}).`, depNodeId)
}
