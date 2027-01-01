import type {RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Site,Message,Version,SelectedElement,LogEntry,LogLevel} from './builderData'
import type {Set,ComparisonMutationScope} from './workspaceComparisonTypes'
import {auth} from './firebase'
import {buildDependencyMap} from './dependencyMap'
import {type ResponsiveEvidence} from './responsiveVerification'
import {saveProjectsState,loadProjectsState,type ProjectRecord} from './projectStorage'
import {elementGraphReference} from './elementGraph'

type Scope={guest:boolean;activeProjectIdRef:RefObject<string>;activeProjectId:string;siteRef:RefObject<Site>;setNotice:Set<string>;versionsRef:RefObject<Version[]>;currentRef:RefObject<number>;formatTime:()=>string;projects:ProjectRecord[];messages:Message[];commitSite:ComparisonMutationScope['commitSite'];setLogs:Set<LogEntry[]>}
export function workspaceVerifiedRepairActions({guest,activeProjectIdRef,activeProjectId,siteRef,setNotice,versionsRef,currentRef,formatTime,projects,messages,commitSite,setLogs}:Scope){
  function commitVerifiedLocalRepair(base:Site,next:Site,label:string,nodeIds:string[],layoutEvidence?:ResponsiveEvidence,quiet=false):boolean{
    if(!guest||auth.currentUser||activeProjectIdRef.current!==activeProjectId||JSON.stringify(siteRef.current)!==JSON.stringify(base)){setNotice('Private repair storage or revision is unavailable. No change applied.');return false}
    const after=buildDependencyMap(next,undefined,layoutEvidence)
    const before=buildDependencyMap(base)
    const resolved=(id:string)=>{const old=before.nodeMap[id],fresh=after.nodeMap[id];return Boolean(fresh&&(fresh.issues.length===0||(old?.issues.some(i=>i.code==='DOJO_PAGE_MISSING')&&fresh.issues.length===1&&fresh.issues[0].code==='DOJO_DECLARED')))}
    if(nodeIds.some(id=>!resolved(id))){setNotice('The exact leaf is still unresolved. No change applied.');return false}
    const previous=versionsRef.current[currentRef.current]?.capabilityBindings
    const nextVersions=[...versionsRef.current,{site:next,label,time:formatTime(),elementGraph:elementGraphReference(),...(previous?{capabilityBindings:previous}:{})}]
    const pending=projects.map(p=>p.id===activeProjectId?{...p,versions:nextVersions,current:nextVersions.length-1,messages,updatedAt:new Date().toISOString()}:p)
    if(!saveProjectsState(pending,activeProjectId)){setNotice('Private storage unavailable. No verified repair was committed.');return false}
    const saved=loadProjectsState().projects.find(p=>p.id===activeProjectId)
    if(saved?.current!==nextVersions.length-1||JSON.stringify(saved.versions[saved.current]?.site)!==JSON.stringify(next)){setNotice('Exact private repair readback unavailable. Review the saved project.');return false}
    commitSite(next,label,'Dojo local repair',layoutEvidence?'Exact rendered layout at all required widths and private revision readback passed; service evidence remains separate.':'Exact local leaf checks and private revision readback passed; browser and service evidence remain separate.',nodeIds[0],undefined,false,quiet)
    setLogs(prev=>prev.filter(l=>!(l.depNodeId&&nodeIds.includes(l.depNodeId)&&(l.level==='error'||l.level==='warning'))))
    return true
  }

  return {commitVerifiedLocalRepair}
}
