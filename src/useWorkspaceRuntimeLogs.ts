import {useEffect,useRef,useState,type RefObject} from 'react'
import {type Site,type LogEntry,type LogLevel} from './builderData'
import type {ProjectRecord} from './projectStorage'
import {readSavedTimeline} from './dependencyTimeline'
import {DOJO_RUNTIME_NODE_ID,DOJO_UNAVAILABLE,isDojoUnavailableMessage} from './dojoCapabilities'
import {isSystemGraphLocation} from './workspaceRoute'
import {buildDependencyMap} from './dependencyMap'
import {RESPONSIVE_LEAF_ID} from './responsiveVerification'
import type {Set} from './workspaceComparisonTypes'

export function useWorkspaceRuntimeLogs(activeProject:ProjectRecord,formatTime:()=>string){
  const [logs, setLogs] = useState<LogEntry[]>(() => {
    const latest = activeProject.messages.at(-1)
    const restoredRuntimeBlock = readSavedTimeline(latest?.dependencyTimeline)?.state === 'blocked' &&
      latest?.todo?.stepItems?.some(step => isDojoUnavailableMessage(step.error??''))
    return [
      ...(restoredRuntimeBlock ? [{ id: 2, level: 'error' as const, source: 'Dojo runtime', message: DOJO_UNAVAILABLE, time: formatTime(), depNodeId: DOJO_RUNTIME_NODE_ID }] : []),
      { id: 1, level: 'info', source: 'Preview', message: activeProject.versions[activeProject.current]?.site.buildPhase === 'awaiting-clarification' ? 'Planning workspace ready. No website built.' : `Rendered ${activeProject.name} draft (Version ${activeProject.current + 1}).`, time: formatTime() },
    ]
  })
  const nextLogId = useRef(3)
  function addLog(level: LogLevel, source: string, message: string, depNodeId?: string) {
    const id = nextLogId.current++
    // A missing AI runtime is an external dependency, never a site-content defect.
    const blocked = level === 'error' && isDojoUnavailableMessage(message)
    setLogs(prev => [{ id, level, source: blocked ? 'Dojo runtime' : source, message, time: formatTime(), depNodeId: blocked ? DOJO_RUNTIME_NODE_ID : depNodeId }, ...prev].slice(0, 100))
  }

  return {logs,setLogs,nextLogId,addLog}
}

export function useWorkspaceRuntimeErrors(addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void){
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      if(isSystemGraphLocation(window.location))return
      const msg = event.message || 'An unexpected runtime error occurred.'
      if (/websocket closed without opened|\[vite\] failed to connect/i.test(msg)) return
      addLog('error', 'Runtime', msg)
    }
    const onRejection = (event: PromiseRejectionEvent) => {
      if(isSystemGraphLocation(window.location))return
      const reason = event.reason instanceof Error ? event.reason.message : String(event.reason || 'Unhandled promise rejection.')
      if (/websocket closed without opened|\[vite\] failed to connect/i.test(reason)) return
      addLog('error', 'Runtime', reason)
    }
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)
    return () => {
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
    }
  }, [])

}

type StaticScope={hasDraft:boolean;site:Site;activeProjectId:string;current:number;setLogs:Set<LogEntry[]>;nextLogId:RefObject<number>;formatTime:()=>string}
export function useWorkspaceStaticDiagnostics({hasDraft,site,activeProjectId,current,setLogs,nextLogId,formatTime}:StaticScope){
  useEffect(()=>{
    if(!hasDraft){
      setLogs(prev=>prev.filter(l=>l.source!=='Dependency validation'))
      return
    }
    const currentGraph=buildDependencyMap(site)
    const staticRows=Object.values(currentGraph.nodeMap).filter(n=>n.id!==RESPONSIVE_LEAF_ID&&!n.accountRoute).flatMap(n=>n.issues.map(issue=>({level:issue.severity,depNodeId:n.id,message:issue.message})))
    setLogs(prev=>{
      const rest=prev.filter(l=>l.source!=='Dependency validation')
      const added=staticRows.filter(row=>!rest.some(l=>l.depNodeId===row.depNodeId&&l.level===row.level)).map(row=>({...row,source:'Dependency validation',id:nextLogId.current++,time:formatTime()}))
      return [...added,...rest].slice(0,100)
    })
  },[activeProjectId,current,hasDraft])
}
